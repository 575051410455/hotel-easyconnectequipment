import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { sql, and, eq } from 'drizzle-orm';
import { db } from '../db';
import { inspections, equipment, rooms } from '../db/schema';
import { createInspectionSchema, inspectionQuerySchema, updateInspectionSchema } from '../shared/types';
import { authMiddleware } from '../middleware/auth';

export const inspectionRoutes = new Hono();

inspectionRoutes.use('/*', authMiddleware);

// GET /api/inspections
inspectionRoutes.get(
  '/',
  zValidator('query', inspectionQuerySchema),
  async (c) => {
    const { search, inspector, result, department, page, limit } = c.req.valid('query');
    const offset = (page - 1) * limit;

    const conditions = [];

    if (search) {
      conditions.push(sql`(
        ${equipment.equipmentType} ILIKE ${`%${search}%`} OR
        ${equipment.code} ILIKE ${`%${search}%`} OR
        ${inspections.inspectorName} ILIKE ${`%${search}%`}
      )`);
    }
    if (inspector) {
      conditions.push(eq(inspections.inspectorName, inspector));
    }
    if (result) {
      conditions.push(eq(inspections.result, result));
    }
    if (department) {
      conditions.push(eq(inspections.department, department));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const results = await db
      .select({
        id: inspections.id,
        equipmentId: inspections.equipmentId,
        equipmentCode: equipment.code,
        equipmentType: equipment.equipmentType,
        roomNumber: rooms.roomNumber,
        inspectorName: inspections.inspectorName,
        department: inspections.department,
        result: inspections.result,
        notes: inspections.notes,
        inspectedAt: inspections.inspectedAt,
        createdAt: inspections.createdAt,
      })
      .from(inspections)
      .innerJoin(equipment, eq(inspections.equipmentId, equipment.id))
      .innerJoin(rooms, eq(equipment.roomId, rooms.id))
      .where(where)
      .orderBy(sql`${inspections.inspectedAt} DESC`)
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(inspections)
      .innerJoin(equipment, eq(inspections.equipmentId, equipment.id))
      .innerJoin(rooms, eq(equipment.roomId, rooms.id))
      .where(where);

    return c.json({ data: results, total: count, page, limit });
  }
);

// POST /api/inspections
inspectionRoutes.post(
  '/',
  zValidator('json', createInspectionSchema),
  async (c) => {
    const body = c.req.valid('json');

    const [created] = await db
      .insert(inspections)
      .values({
        ...body,
        inspectedAt: new Date(body.inspectedAt),
      })
      .returning();

    return c.json(created, 201);
  }
);

// PUT /api/inspections/:id
inspectionRoutes.put(
  '/:id',
  zValidator('json', updateInspectionSchema),
  async (c) => {
    const id = Number(c.req.param('id'));
    const body = c.req.valid('json');

    const updateData: Record<string, unknown> = { ...body };
    if (body.inspectedAt) {
      updateData.inspectedAt = new Date(body.inspectedAt);
    }

    const [updated] = await db
      .update(inspections)
      .set(updateData)
      .where(eq(inspections.id, id))
      .returning();

    if (!updated) {
      return c.json({ error: 'Inspection not found' }, 404);
    }

    return c.json(updated);
  }
);

// DELETE /api/inspections/:id
inspectionRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [deleted] = await db
    .delete(inspections)
    .where(eq(inspections.id, id))
    .returning();

  if (!deleted) {
    return c.json({ error: 'Inspection not found' }, 404);
  }

  return c.json({ success: true });
});
