import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { sql, eq, isNull } from 'drizzle-orm';
import { db } from '../db';
import { maintenanceSchedules, equipment, rooms } from '../db/schema';
import { createMaintenanceSchema, paginationSchema, updateMaintenanceSchema } from '../shared/types';
import { authMiddleware } from '../middleware/auth';

export const maintenanceRoutes = new Hono();

maintenanceRoutes.use('/*', authMiddleware);

// GET /api/maintenance
maintenanceRoutes.get(
  '/',
  zValidator('query', paginationSchema),
  async (c) => {
    const { page, limit } = c.req.valid('query');
    const offset = (page - 1) * limit;

    const results = await db
      .select({
        id: maintenanceSchedules.id,
        equipmentId: maintenanceSchedules.equipmentId,
        equipmentCode: equipment.code,
        equipmentType: equipment.equipmentType,
        roomNumber: rooms.roomNumber,
        scheduleType: maintenanceSchedules.scheduleType,
        priority: maintenanceSchedules.priority,
        dueDate: maintenanceSchedules.dueDate,
        completedAt: maintenanceSchedules.completedAt,
        createdAt: maintenanceSchedules.createdAt,
      })
      .from(maintenanceSchedules)
      .innerJoin(equipment, eq(maintenanceSchedules.equipmentId, equipment.id))
      .innerJoin(rooms, eq(equipment.roomId, rooms.id))
      .where(isNull(maintenanceSchedules.completedAt))
      .orderBy(sql`${maintenanceSchedules.dueDate} ASC`)
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(maintenanceSchedules)
      .where(isNull(maintenanceSchedules.completedAt));

    return c.json({ data: results, total: count, page, limit });
  }
);

// POST /api/maintenance
maintenanceRoutes.post(
  '/',
  zValidator('json', createMaintenanceSchema),
  async (c) => {
    const body = c.req.valid('json');

    const [created] = await db
      .insert(maintenanceSchedules)
      .values(body)
      .returning();

    return c.json(created, 201);
  }
);

// PUT /api/maintenance/:id — full update (scheduleType, priority, dueDate)
maintenanceRoutes.put(
  '/:id',
  zValidator('json', updateMaintenanceSchema),
  async (c) => {
    const id = Number(c.req.param('id'));
    const body = c.req.valid('json');

    // Guard: if the only key is "complete" route this shouldn't be hit, but check anyway
    const [updated] = await db
      .update(maintenanceSchedules)
      .set(body)
      .where(eq(maintenanceSchedules.id, id))
      .returning();

    if (!updated) {
      return c.json({ error: 'Maintenance schedule not found' }, 404);
    }

    return c.json(updated);
  }
);

// PUT /api/maintenance/:id/complete
maintenanceRoutes.put('/:id/complete', async (c) => {
  const id = Number(c.req.param('id'));

  const [updated] = await db
    .update(maintenanceSchedules)
    .set({ completedAt: new Date() })
    .where(eq(maintenanceSchedules.id, id))
    .returning();

  if (!updated) {
    return c.json({ error: 'Maintenance schedule not found' }, 404);
  }

  return c.json(updated);
});

// DELETE /api/maintenance/:id
maintenanceRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [deleted] = await db
    .delete(maintenanceSchedules)
    .where(eq(maintenanceSchedules.id, id))
    .returning();

  if (!deleted) {
    return c.json({ error: 'Maintenance schedule not found' }, 404);
  }

  return c.json({ success: true });
});
