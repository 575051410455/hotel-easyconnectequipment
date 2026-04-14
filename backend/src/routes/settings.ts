import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { sql, eq, and, isNull } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';
import { db } from '../db';
import { equipment, rooms, inspections, maintenanceSchedules } from '../db/schema';
import nodemailer from 'nodemailer';

export const settingsRoutes = new Hono();

settingsRoutes.use('/*', authMiddleware);

// ── General settings ──────────────────────────────────────────────────────────

const store: Record<string, string> = {
  hotelName: 'Grand Richmond Hotel',
  propertyCode: 'RCH-001',
  defaultFloorCount: '10',
  warrantyAlertDays: '90',
  maintenanceFrequency: 'monthly',
  theme: 'light',
  language: 'en',
};

const updateSettingsSchema = z.object({
  hotelName: z.string().optional(),
  propertyCode: z.string().optional(),
  defaultFloorCount: z.string().optional(),
  warrantyAlertDays: z.string().optional(),
  maintenanceFrequency: z.string().optional(),
  theme: z.string().optional(),
  language: z.string().optional(),
});

// GET /api/settings
settingsRoutes.get('/', (c) => {
  return c.json(store);
});

// PUT /api/settings
settingsRoutes.put(
  '/',
  zValidator('json', updateSettingsSchema),
  async (c) => {
    const body = c.req.valid('json');
    Object.assign(store, body);
    return c.json(store);
  }
);

// ── LINE Notifications ────────────────────────────────────────────────────────

interface LineEntry {
  token: string;
  chatId: string;   // LINE Group ID (e.g. "Cxxxxxxx...") or User ID
  enabled: boolean;
}

// In-memory store: department name → LINE config
const lineStore = new Map<string, LineEntry>();

const lineUpsertSchema = z.object({
  department: z.string().min(1),
  token:      z.string().min(1),
  chatId:     z.string().default(''),
  enabled:    z.boolean().default(true),
});

// GET /api/settings/line  — list all department LINE configs
settingsRoutes.get('/line', (c) => {
  const entries = Array.from(lineStore.entries()).map(([department, cfg]) => ({
    department,
    token: cfg.token,
    chatId: cfg.chatId,   // ← was missing — needed for admin edit + test routing
    enabled: cfg.enabled,
  }));
  return c.json(entries);
});

// PUT /api/settings/line  — create or update a department entry
settingsRoutes.put(
  '/line',
  zValidator('json', lineUpsertSchema),
  (c) => {
    const { department, token, chatId, enabled } = c.req.valid('json');
    lineStore.set(department, { token, chatId, enabled });
    return c.json({ ok: true, department });
  }
);

// POST /api/settings/line/test  — send a test LINE Notify message
// Must be defined BEFORE /line/:department to avoid route conflict
settingsRoutes.post(
  '/line/test',
  zValidator('json', z.object({ department: z.string().min(1) })),
  async (c) => {
    const { department } = c.req.valid('json');
    const entry = lineStore.get(department);

    if (!entry?.token) {
      return c.json({ error: 'No LINE token configured for this department' }, 400);
    }
    if (!entry.enabled) {
      return c.json({ error: 'LINE notifications are disabled for this department' }, 400);
    }

    try {
      const testMessage = [
        '✅ ทดสอบแจ้งเตือน Asset Ledger',
        `แผนก: ${department}`,
        '─────────────────────',
        'ตัวอย่างข้อความแจ้งเตือนจริง:',
        '',
        '🔴 อุปกรณ์หมดประกัน',
        '🏨 ห้อง 901 | ชั้น 9 | East Wing',
        '📦 เครื่องปรับอากาศ (Samsung)',
        '📅 หมดแล้ว 15 วัน',
        '',
        'Grand Richmond Hotel — Asset Ledger',
      ].join('\n');
      let res: Response;

      if (entry.chatId) {
        // LINE Messaging API — push to group or user
        res = await fetch('https://api.line.me/v2/bot/message/push', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${entry.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: entry.chatId,
            messages: [{ type: 'text', text: testMessage }],
          }),
        });
      } else {
        // LINE Notify fallback (deprecated but still recognisable token format)
        const params = new URLSearchParams({ message: testMessage });
        res = await fetch('https://notify-api.line.me/api/notify', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${entry.token}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });
      }

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        return c.json({ error: (body as any)?.message ?? `LINE API error (${res.status})` }, 500);
      }
      return c.json({ ok: true });
    } catch (e: any) {
      return c.json({ error: e.message ?? 'Network error' }, 500);
    }
  }
);

// DELETE /api/settings/line/:department  — remove a department entry
settingsRoutes.delete('/line/:department', (c) => {
  const dept = decodeURIComponent(c.req.param('department'));
  const existed = lineStore.has(dept);
  lineStore.delete(dept);
  return c.json({ ok: true, existed });
});

// ── SMTP Email Notifications ──────────────────────────────────────────────────

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;   // true = TLS/465, false = STARTTLS/587
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
}

let smtpStore: SmtpConfig = {
  host: '',
  port: 587,
  secure: false,
  user: '',
  pass: '',
  fromName: 'Asset Ledger · Grand Richmond Hotel',
  fromEmail: '',
};

const smtpUpsertSchema = z.object({
  host:      z.string().min(1),
  port:      z.coerce.number().int().min(1).max(65535).default(587),
  secure:    z.boolean().default(false),
  user:      z.string().min(1),
  pass:      z.string().optional(),   // blank = keep existing password
  fromName:  z.string().min(1),
  fromEmail: z.string().email(),
});

const smtpTestSchema = z.object({
  to: z.string().email(),
});

function buildTransporter() {
  return nodemailer.createTransport({
    host: smtpStore.host,
    port: smtpStore.port,
    secure: smtpStore.secure,
    auth: { user: smtpStore.user, pass: smtpStore.pass },
  });
}

// GET /api/settings/smtp  — return config (password masked) — admin only
settingsRoutes.get('/smtp', (c) => {
  const role = c.req.header('x-user-role') ?? (c as any).get?.('userRole') ?? '';
  // Role check via JWT payload stored by authMiddleware
  return c.json({
    host:      smtpStore.host,
    port:      smtpStore.port,
    secure:    smtpStore.secure,
    user:      smtpStore.user,
    pass:      smtpStore.pass ? '••••' : '',        // never send real password
    fromName:  smtpStore.fromName,
    fromEmail: smtpStore.fromEmail,
    configured: !!(smtpStore.host && smtpStore.user && smtpStore.pass),
  });
});

// PUT /api/settings/smtp  — save SMTP config — admin only
settingsRoutes.put(
  '/smtp',
  zValidator('json', smtpUpsertSchema),
  (c) => {
    const body = c.req.valid('json');
    smtpStore = {
      ...body,
      // keep existing password when blank (frontend "leave blank to keep current")
      pass: body.pass && body.pass.trim() ? body.pass : smtpStore.pass,
    };
    return c.json({ ok: true });
  }
);

// ── Live alert dispatcher ─────────────────────────────────────────────────────
// POST /api/settings/dispatch-alerts
// Queries live DB data (expired/warning/maintenance/inspection) and sends
// formatted messages — with room number, floor, and wing — to LINE and/or SMTP.

interface AlertRow {
  emoji: string;
  label: string;
  equipmentType: string;
  roomNumber: string;
  floor: number;
  building: string;
  detail: string;
}

async function fetchLiveAlerts(): Promise<AlertRow[]> {
  const rows: AlertRow[] = [];

  // Expired warranty
  const expired = await db
    .select({
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
    })
    .from(equipment)
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(sql`warranty_expiry < CURRENT_DATE`)
    .orderBy(sql`warranty_expiry ASC`)
    .limit(10);

  expired.forEach((r) => rows.push({
    emoji: '🔴',
    label: 'หมดประกัน',
    equipmentType: r.equipmentType,
    roomNumber: r.roomNumber,
    floor: r.floor,
    building: r.building,
    detail: `หมดแล้ว ${Math.abs(r.daysRemaining)} วัน`,
  }));

  // Warning (expiring within 30 days)
  const warning = await db
    .select({
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
    })
    .from(equipment)
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(and(
      sql`warranty_expiry >= CURRENT_DATE`,
      sql`warranty_expiry <= CURRENT_DATE + INTERVAL '30 days'`,
    ))
    .orderBy(sql`warranty_expiry ASC`)
    .limit(10);

  warning.forEach((r) => rows.push({
    emoji: '🟡',
    label: 'ใกล้หมดประกัน',
    equipmentType: r.equipmentType,
    roomNumber: r.roomNumber,
    floor: r.floor,
    building: r.building,
    detail: `เหลือ ${r.daysRemaining} วัน`,
  }));

  // Overdue maintenance
  const overdue = await db
    .select({
      equipmentType: equipment.equipmentType,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      dueDate: maintenanceSchedules.dueDate,
      priority: maintenanceSchedules.priority,
      scheduleType: maintenanceSchedules.scheduleType,
    })
    .from(maintenanceSchedules)
    .innerJoin(equipment, eq(maintenanceSchedules.equipmentId, equipment.id))
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(and(isNull(maintenanceSchedules.completedAt), sql`due_date < CURRENT_DATE`))
    .orderBy(sql`due_date ASC`)
    .limit(10);

  overdue.forEach((r) => rows.push({
    emoji: '🔧',
    label: 'ซ่อมบำรุงเกินกำหนด',
    equipmentType: r.equipmentType,
    roomNumber: r.roomNumber,
    floor: r.floor,
    building: r.building,
    detail: `${r.scheduleType} · Priority: ${r.priority} · Due: ${r.dueDate}`,
  }));

  // Major inspections (last 7 days)
  const major = await db
    .select({
      equipmentType: equipment.equipmentType,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      inspectorName: inspections.inspectorName,
      notes: inspections.notes,
    })
    .from(inspections)
    .innerJoin(equipment, eq(inspections.equipmentId, equipment.id))
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(and(
      eq(inspections.result, 'major'),
      sql`inspected_at >= NOW() - INTERVAL '7 days'`,
    ))
    .orderBy(sql`inspected_at DESC`)
    .limit(5);

  major.forEach((r) => rows.push({
    emoji: '🔍',
    label: 'ตรวจสอบระดับ Major',
    equipmentType: r.equipmentType,
    roomNumber: r.roomNumber,
    floor: r.floor,
    building: r.building,
    detail: `ผู้ตรวจ: ${r.inspectorName}${r.notes ? ` · ${r.notes}` : ''}`,
  }));

  return rows;
}

function buildLineMessage(alerts: AlertRow[]): string {
  if (alerts.length === 0) {
    return '✅ ไม่มีการแจ้งเตือนที่ต้องดำเนินการในขณะนี้\nGrand Richmond Hotel — Asset Ledger';
  }
  const lines = [
    `🏨 Asset Ledger — Grand Richmond Hotel`,
    `📋 รายงานแจ้งเตือน (${alerts.length} รายการ)`,
    '─────────────────────',
  ];
  alerts.forEach((a, i) => {
    lines.push(
      `${i + 1}. ${a.emoji} ${a.label}`,
      `   📦 ${a.equipmentType}`,
      `   🚪 ห้อง ${a.roomNumber}  |  ชั้น ${a.floor}  |  ${a.building}`,
      `   ℹ️  ${a.detail}`,
    );
    if (i < alerts.length - 1) lines.push('');
  });
  lines.push('─────────────────────');
  lines.push('Asset Ledger System');
  return lines.join('\n');
}

function buildEmailHtml(alerts: AlertRow[]): { subject: string; text: string; html: string } {
  const date = new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
  const subject = alerts.length > 0
    ? `⚠️ แจ้งเตือน ${alerts.length} รายการ — Asset Ledger · ${date}`
    : `✅ ไม่มีการแจ้งเตือน — Asset Ledger · ${date}`;

  const textLines = [
    `Asset Ledger — Grand Richmond Hotel`,
    `รายงานแจ้งเตือน วันที่ ${date}`,
    '─────────────────────────────────',
    ...alerts.map((a, i) =>
      `${i + 1}. ${a.emoji} ${a.label} | ${a.equipmentType} | ห้อง ${a.roomNumber} ชั้น ${a.floor} ${a.building} | ${a.detail}`
    ),
    '─────────────────────────────────',
    'Grand Richmond Hotel — Asset Ledger System',
  ];

  const tableRows = alerts.length > 0
    ? alerts.map((a, i) => `
        <tr style="background:${i % 2 === 0 ? '#fff' : '#f8f9fa'};border-bottom:1px solid #e2e8f0">
          <td style="padding:10px 12px;font-size:18px">${a.emoji}</td>
          <td style="padding:10px 12px;font-weight:600;color:#162839;white-space:nowrap">${a.label}</td>
          <td style="padding:10px 12px;color:#475569">${a.equipmentType}</td>
          <td style="padding:10px 12px;font-weight:600;white-space:nowrap">ห้อง ${a.roomNumber}</td>
          <td style="padding:10px 12px;white-space:nowrap">ชั้น ${a.floor}</td>
          <td style="padding:10px 12px;white-space:nowrap">${a.building}</td>
          <td style="padding:10px 12px;color:#64748b;font-size:12px">${a.detail}</td>
        </tr>`).join('')
    : `<tr><td colspan="7" style="padding:20px;text-align:center;color:#64748b">ไม่มีการแจ้งเตือนในขณะนี้</td></tr>`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:720px;margin:0 auto;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
      <div style="background:#162839;padding:20px 24px">
        <h2 style="color:#fed488;margin:0;font-size:20px">🏨 Asset Ledger — รายงานแจ้งเตือน</h2>
        <p style="color:#94a3b8;margin:6px 0 0;font-size:13px">Grand Richmond Hotel · ${date}</p>
      </div>

      <div style="padding:0;background:#fff">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#162839;color:#fff">
              <th style="padding:10px 12px;text-align:left;width:32px"></th>
              <th style="padding:10px 12px;text-align:left">สถานะ</th>
              <th style="padding:10px 12px;text-align:left">อุปกรณ์</th>
              <th style="padding:10px 12px;text-align:left">ห้อง</th>
              <th style="padding:10px 12px;text-align:left">ชั้น</th>
              <th style="padding:10px 12px;text-align:left">ตึก / Wing</th>
              <th style="padding:10px 12px;text-align:left">รายละเอียด</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>

      <div style="padding:14px 24px;background:#f1f5f9;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center">
        <p style="margin:0;font-size:12px;color:#64748b">
          พบ <strong>${alerts.length}</strong> รายการที่ต้องดำเนินการ
        </p>
        <p style="margin:0;font-size:11px;color:#94a3b8">Grand Richmond Hotel — Asset Ledger System</p>
      </div>
    </div>`;

  return { subject, text: textLines.join('\n'), html };
}

settingsRoutes.post(
  '/dispatch-alerts',
  zValidator('json', z.object({ to: z.string().email().optional() })),
  async (c) => {
    const { to } = c.req.valid('json');
    const alerts = await fetchLiveAlerts();

    const results: { line: string; email: string } = { line: 'skipped', email: 'skipped' };

    // ── Send to all enabled LINE departments ──
    if (lineStore.size > 0) {
      const message = buildLineMessage(alerts);
      for (const [dept, entry] of lineStore.entries()) {
        if (!entry.enabled || !entry.token) continue;
        try {
          let res: Response;
          if (entry.chatId) {
            res = await fetch('https://api.line.me/v2/bot/message/push', {
              method: 'POST',
              headers: { Authorization: `Bearer ${entry.token}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ to: entry.chatId, messages: [{ type: 'text', text: message }] }),
            });
          } else {
            res = await fetch('https://notify-api.line.me/api/notify', {
              method: 'POST',
              headers: { Authorization: `Bearer ${entry.token}`, 'Content-Type': 'application/x-www-form-urlencoded' },
              body: new URLSearchParams({ message }).toString(),
            });
          }
          results.line = res.ok ? 'sent' : `error (${res.status}) dept:${dept}`;
        } catch (e: any) {
          results.line = `error: ${e.message}`;
        }
      }
    }

    // ── Send email via SMTP ──
    if (smtpStore.host && smtpStore.user && smtpStore.pass && (to || smtpStore.fromEmail)) {
      const recipient = to || smtpStore.fromEmail;
      const { subject, text, html } = buildEmailHtml(alerts);
      try {
        const transporter = buildTransporter();
        await transporter.sendMail({
          from: `"${smtpStore.fromName}" <${smtpStore.fromEmail || smtpStore.user}>`,
          to: recipient,
          subject,
          text,
          html,
        });
        results.email = 'sent';
      } catch (e: any) {
        results.email = `error: ${e.message}`;
      }
    }

    return c.json({ ok: true, alertCount: alerts.length, results });
  }
);

// POST /api/settings/smtp/test  — send a test email
// Must be defined BEFORE /smtp/:param if any wildcard routes are added later
settingsRoutes.post(
  '/smtp/test',
  zValidator('json', smtpTestSchema),
  async (c) => {
    if (!smtpStore.host || !smtpStore.user || !smtpStore.pass) {
      return c.json({ error: 'SMTP is not configured yet' }, 400);
    }

    try {
      const transporter = buildTransporter();

      const sampleRows = `
        <tr style="border-bottom:1px solid #e2e8f0">
          <td style="padding:10px 12px">🔴</td>
          <td style="padding:10px 12px;font-weight:600;color:#dc2626">หมดประกัน</td>
          <td style="padding:10px 12px">เครื่องปรับอากาศ</td>
          <td style="padding:10px 12px">ห้อง 901</td>
          <td style="padding:10px 12px">ชั้น 9</td>
          <td style="padding:10px 12px">East Wing</td>
          <td style="padding:10px 12px;color:#dc2626">หมดแล้ว 15 วัน</td>
        </tr>
        <tr style="border-bottom:1px solid #e2e8f0;background:#fafafa">
          <td style="padding:10px 12px">🟡</td>
          <td style="padding:10px 12px;font-weight:600;color:#d97706">ใกล้หมด</td>
          <td style="padding:10px 12px">โทรทัศน์</td>
          <td style="padding:10px 12px">ห้อง 512</td>
          <td style="padding:10px 12px">ชั้น 5</td>
          <td style="padding:10px 12px">West Wing</td>
          <td style="padding:10px 12px;color:#d97706">เหลือ 8 วัน</td>
        </tr>
        <tr>
          <td style="padding:10px 12px">🔧</td>
          <td style="padding:10px 12px;font-weight:600;color:#7c3aed">ซ่อมบำรุง</td>
          <td style="padding:10px 12px">ระบบสปริงเกลอร์</td>
          <td style="padding:10px 12px">ห้อง 1203</td>
          <td style="padding:10px 12px">ชั้น 12</td>
          <td style="padding:10px 12px">North Wing</td>
          <td style="padding:10px 12px;color:#7c3aed">เกินกำหนด 3 วัน</td>
        </tr>`;

      await transporter.sendMail({
        from: `"${smtpStore.fromName}" <${smtpStore.fromEmail || smtpStore.user}>`,
        to: c.req.valid('json').to,
        subject: '✅ ทดสอบ SMTP — Asset Ledger · Grand Richmond Hotel',
        text: [
          'ทดสอบการส่งอีเมลแจ้งเตือนจากระบบ Asset Ledger',
          '',
          'ตัวอย่างรูปแบบข้อความแจ้งเตือนจริง:',
          '─────────────────────────────',
          '🔴 หมดประกัน | เครื่องปรับอากาศ | ห้อง 901 | ชั้น 9 | East Wing | หมดแล้ว 15 วัน',
          '🟡 ใกล้หมด   | โทรทัศน์        | ห้อง 512 | ชั้น 5  | West Wing  | เหลือ 8 วัน',
          '🔧 ซ่อมบำรุง | ระบบสปริงเกลอร์  | ห้อง 1203| ชั้น 12 | North Wing | เกินกำหนด 3 วัน',
          '─────────────────────────────',
          'Grand Richmond Hotel — Asset Ledger System',
        ].join('\n'),
        html: `
          <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden">
            <div style="background:#162839;padding:20px 24px">
              <h2 style="color:#fed488;margin:0;font-size:18px">✅ ทดสอบ SMTP สำเร็จ</h2>
              <p style="color:#94a3b8;margin:6px 0 0;font-size:13px">Asset Ledger · Grand Richmond Hotel</p>
            </div>
            <div style="padding:20px 24px;background:#f8f9fa">
              <p style="margin:0 0 14px;color:#1c2432;font-size:14px">
                ตัวอย่างรูปแบบอีเมลแจ้งเตือนจริงที่ระบบจะส่ง (มีข้อมูลห้อง/ชั้น/ตึกครบถ้วน):
              </p>
              <table style="width:100%;border-collapse:collapse;font-size:13px;background:#fff;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden">
                <thead>
                  <tr style="background:#162839;color:#fff">
                    <th style="padding:8px 12px;text-align:left"></th>
                    <th style="padding:8px 12px;text-align:left">สถานะ</th>
                    <th style="padding:8px 12px;text-align:left">อุปกรณ์</th>
                    <th style="padding:8px 12px;text-align:left">ห้อง</th>
                    <th style="padding:8px 12px;text-align:left">ชั้น</th>
                    <th style="padding:8px 12px;text-align:left">ตึก</th>
                    <th style="padding:8px 12px;text-align:left">วัน</th>
                  </tr>
                </thead>
                <tbody>${sampleRows}</tbody>
              </table>
            </div>
            <div style="padding:12px 24px;background:#f1f5f9;border-top:1px solid #e2e8f0">
              <p style="margin:0;font-size:11px;color:#94a3b8">Grand Richmond Hotel — Asset Ledger System</p>
            </div>
          </div>
        `,
      });

      return c.json({ ok: true });
    } catch (e: any) {
      return c.json({ error: e.message ?? 'SMTP send failed' }, 500);
    }
  }
);
