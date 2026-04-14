import { Hono } from 'hono';
import { sql, eq, and, isNull } from 'drizzle-orm';
import { db } from '../db';
import { equipment, rooms, inspections, maintenanceSchedules } from '../db/schema';
import { authMiddleware } from '../middleware/auth';

export const notificationRoutes = new Hono();

notificationRoutes.use('/*', authMiddleware);

export interface Notification {
  id: string;
  type: 'expired' | 'warning' | 'maintenance' | 'inspection' | 'info';
  title: string;
  description: string;
  roomNumber?: string;
  floor?: number;
  building?: string;
  equipmentType?: string;
  daysRemaining?: number;
  createdAt: string;
  read: boolean;
}

// GET /api/notifications — aggregated from live DB data
notificationRoutes.get('/', async (c) => {
  const notifications: Notification[] = [];
  const now = new Date();

  // 1. Expired equipment
  const expiredItems = await db
    .select({
      id: equipment.id,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      warrantyExpiry: equipment.warrantyExpiry,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
    })
    .from(equipment)
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(sql`warranty_expiry < CURRENT_DATE`)
    .orderBy(sql`warranty_expiry ASC`)
    .limit(20);

  expiredItems.forEach((item) => {
    notifications.push({
      id: `expired-${item.id}`,
      type: 'expired',
      title: `Warranty Expired — ${item.equipmentType}`,
      description: `Room ${item.roomNumber} · ${item.building} Fl.${item.floor} · ${item.brand} · ${Math.abs(item.daysRemaining)} days overdue`,
      roomNumber: item.roomNumber,
      floor: item.floor,
      building: item.building,
      equipmentType: item.equipmentType,
      daysRemaining: item.daysRemaining,
      createdAt: now.toISOString(),
      read: false,
    });
  });

  // 2. Warning equipment (expiring within 30 days)
  const warningItems = await db
    .select({
      id: equipment.id,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      warrantyExpiry: equipment.warrantyExpiry,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
    })
    .from(equipment)
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(
      and(
        sql`warranty_expiry >= CURRENT_DATE`,
        sql`warranty_expiry <= CURRENT_DATE + INTERVAL '30 days'`
      )
    )
    .orderBy(sql`warranty_expiry ASC`)
    .limit(10);

  warningItems.forEach((item) => {
    notifications.push({
      id: `warning-${item.id}`,
      type: 'warning',
      title: `Warranty Expiring Soon — ${item.equipmentType}`,
      description: `Room ${item.roomNumber} · ${item.building} Fl.${item.floor} · ${item.brand} · ${item.daysRemaining} days remaining`,
      roomNumber: item.roomNumber,
      floor: item.floor,
      building: item.building,
      equipmentType: item.equipmentType,
      daysRemaining: item.daysRemaining,
      createdAt: now.toISOString(),
      read: false,
    });
  });

  // 3. Overdue maintenance (past due date, not completed)
  const overdueMaintenance = await db
    .select({
      id: maintenanceSchedules.id,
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

  overdueMaintenance.forEach((item) => {
    notifications.push({
      id: `maintenance-${item.id}`,
      type: 'maintenance',
      title: `Overdue Maintenance — ${item.equipmentType}`,
      description: `Room ${item.roomNumber} · ${item.building} Fl.${item.floor} · ${item.scheduleType} · Priority: ${item.priority} · Due: ${item.dueDate}`,
      roomNumber: item.roomNumber,
      floor: item.floor,
      building: item.building,
      equipmentType: item.equipmentType,
      createdAt: now.toISOString(),
      read: false,
    });
  });

  // 4. Recent major inspection issues (last 7 days)
  const recentIssues = await db
    .select({
      id: inspections.id,
      equipmentType: equipment.equipmentType,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      building: rooms.building,
      result: inspections.result,
      notes: inspections.notes,
      inspectorName: inspections.inspectorName,
      inspectedAt: inspections.inspectedAt,
    })
    .from(inspections)
    .innerJoin(equipment, eq(inspections.equipmentId, equipment.id))
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(
      and(
        eq(inspections.result, 'major'),
        sql`inspected_at >= NOW() - INTERVAL '7 days'`
      )
    )
    .orderBy(sql`inspected_at DESC`)
    .limit(5);

  recentIssues.forEach((item) => {
    notifications.push({
      id: `inspection-${item.id}`,
      type: 'inspection',
      title: `Major Issue Found — ${item.equipmentType}`,
      description: `Room ${item.roomNumber} · ${item.building} Fl.${item.floor} · Inspector: ${item.inspectorName}${item.notes ? ` · ${item.notes}` : ''}`,
      roomNumber: item.roomNumber,
      floor: item.floor,
      building: item.building,
      equipmentType: item.equipmentType,
      createdAt: item.inspectedAt?.toISOString() ?? now.toISOString(),
      read: false,
    });
  });

  // Sort: expired → maintenance → warning → inspection
  const priority: Record<string, number> = { expired: 0, maintenance: 1, warning: 2, inspection: 3, info: 4 };
  notifications.sort((a, b) => (priority[a.type] ?? 4) - (priority[b.type] ?? 4));

  return c.json({
    data: notifications,
    total: notifications.length,
    unread: notifications.filter((n) => !n.read).length,
  });
});
