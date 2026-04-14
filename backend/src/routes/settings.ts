import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';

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
      const testMessage = `✅ ทดสอบแจ้งเตือน Asset Ledger\nแผนก: ${department}\nGrand Richmond Hotel`;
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
