import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { equipment, rooms } from '../db/schema';
import { authMiddleware } from '../middleware/auth';

export const dashboardRoutes = new Hono();

dashboardRoutes.use('/*', authMiddleware);

// GET /api/dashboard/stats
dashboardRoutes.get('/stats', async (c) => {
  const [roomCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(rooms);

  const [equipmentStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`count(*) FILTER (WHERE warranty_expiry > CURRENT_DATE + INTERVAL '30 days')::int`,
      warning: sql<number>`count(*) FILTER (WHERE warranty_expiry >= CURRENT_DATE AND warranty_expiry <= CURRENT_DATE + INTERVAL '30 days')::int`,
      expired: sql<number>`count(*) FILTER (WHERE warranty_expiry < CURRENT_DATE)::int`,
    })
    .from(equipment);

  return c.json({
    totalRooms: roomCount.count,
    totalEquipment: equipmentStats.total,
    active: equipmentStats.active,
    warning: equipmentStats.warning,
    expired: equipmentStats.expired,
  });
});

// GET /api/dashboard/expiring
dashboardRoutes.get('/expiring', async (c) => {
  const results = await db
    .select({
      id: equipment.id,
      code: equipment.code,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      model: equipment.model,
      warrantyExpiry: equipment.warrantyExpiry,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
      status: sql<string>`CASE
        WHEN warranty_expiry < CURRENT_DATE THEN 'expired'
        WHEN warranty_expiry <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
        ELSE 'active'
      END`,
    })
    .from(equipment)
    .innerJoin(rooms, sql`${equipment.roomId} = ${rooms.id}`)
    .where(sql`warranty_expiry <= CURRENT_DATE + INTERVAL '30 days'`)
    .orderBy(sql`warranty_expiry - CURRENT_DATE`)
    .limit(10);

  return c.json(results);
});

// GET /api/dashboard/status-distribution
dashboardRoutes.get('/status-distribution', async (c) => {
  const [stats] = await db
    .select({
      active: sql<number>`count(*) FILTER (WHERE warranty_expiry > CURRENT_DATE + INTERVAL '30 days')::int`,
      warning: sql<number>`count(*) FILTER (WHERE warranty_expiry >= CURRENT_DATE AND warranty_expiry <= CURRENT_DATE + INTERVAL '30 days')::int`,
      expired: sql<number>`count(*) FILTER (WHERE warranty_expiry < CURRENT_DATE)::int`,
    })
    .from(equipment);

  return c.json([
    { name: 'Active', value: stats.active, color: '#10b981' },
    { name: 'Warning', value: stats.warning, color: '#f59e0b' },
    { name: 'Expired', value: stats.expired, color: '#ef4444' },
  ]);
});
