import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { sql, eq } from 'drizzle-orm';
import { db } from '../db';
import { equipment, rooms, inspections } from '../db/schema';
import { warrantyQuerySchema } from '../shared/types';
import { authMiddleware } from '../middleware/auth';

export const adminRoutes = new Hono();

adminRoutes.use('/*', authMiddleware);

// GET /api/admin/floor-issues - Issues count by floor (for bar chart)
adminRoutes.get('/floor-issues', async (c) => {
  const results = await db
    .select({
      floor: rooms.floor,
      issues: sql<number>`count(*) FILTER (WHERE ${equipment.warrantyExpiry} <= CURRENT_DATE + INTERVAL '30 days')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(equipment)
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .groupBy(rooms.floor)
    .orderBy(rooms.floor);

  return c.json(
    results.map((r) => ({
      name: `Floor ${r.floor}`,
      issues: r.issues,
      total: r.total,
    }))
  );
});

// GET /api/admin/inspection-results - Distribution for pie chart
adminRoutes.get('/inspection-results', async (c) => {
  const [stats] = await db
    .select({
      pass: sql<number>`count(*) FILTER (WHERE result = 'pass')::int`,
      minor: sql<number>`count(*) FILTER (WHERE result = 'minor')::int`,
      major: sql<number>`count(*) FILTER (WHERE result = 'major')::int`,
    })
    .from(inspections);

  return c.json([
    { name: 'Pass', value: stats.pass, color: '#00C49F' },
    { name: 'Minor Issues', value: stats.minor, color: '#FFBB28' },
    { name: 'Major Issues', value: stats.major, color: '#FF8042' },
  ]);
});

// GET /api/admin/warranty-alerts - Filtered by days range
adminRoutes.get(
  '/warranty-alerts',
  zValidator('query', warrantyQuerySchema),
  async (c) => {
    const { days } = c.req.valid('query');

    const results = await db
      .select({
        id: equipment.id,
        code: equipment.code,
        equipmentType: equipment.equipmentType,
        roomNumber: rooms.roomNumber,
        brand: equipment.brand,
        warrantyExpiry: equipment.warrantyExpiry,
        daysRemaining: sql<number>`(${equipment.warrantyExpiry} - CURRENT_DATE)::int`,
      })
      .from(equipment)
      .innerJoin(rooms, eq(equipment.roomId, rooms.id))
      .where(
        sql`${equipment.warrantyExpiry} > CURRENT_DATE AND ${equipment.warrantyExpiry} <= CURRENT_DATE + ${days} * INTERVAL '1 day'`
      )
      .orderBy(sql`${equipment.warrantyExpiry} ASC`);

    return c.json(results);
  }
);
