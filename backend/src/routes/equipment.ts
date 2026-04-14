import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, sql, and, desc, asc, inArray } from 'drizzle-orm';
import { db } from '../db';
import { equipment, rooms } from '../db/schema';
import {
  createEquipmentSchema,
  updateEquipmentSchema,
  equipmentQuerySchema,
  batchDeleteSchema,
} from '../shared/types';
import { authMiddleware } from '../middleware/auth';

export const equipmentRoutes = new Hono();

equipmentRoutes.use('/*', authMiddleware);

// GET /api/equipment - List with filtering, sorting, pagination
equipmentRoutes.get(
  '/',
  zValidator('query', equipmentQuerySchema),
  async (c) => {
    const { search, floor, status, sort, order, page, limit } = c.req.valid('query');
    const offset = (page - 1) * limit;

    const conditions = [];

    if (search) {
      conditions.push(sql`(
        ${equipment.equipmentType} ILIKE ${`%${search}%`} OR
        ${equipment.brand} ILIKE ${`%${search}%`} OR
        ${equipment.model} ILIKE ${`%${search}%`} OR
        ${equipment.serialNumber} ILIKE ${`%${search}%`} OR
        ${rooms.roomNumber} ILIKE ${`%${search}%`}
      )`);
    }
    if (floor) {
      conditions.push(eq(rooms.floor, floor));
    }
    if (status === 'expired') {
      conditions.push(sql`${equipment.warrantyExpiry} < CURRENT_DATE`);
    } else if (status === 'warning') {
      conditions.push(sql`${equipment.warrantyExpiry} >= CURRENT_DATE AND ${equipment.warrantyExpiry} <= CURRENT_DATE + INTERVAL '30 days'`);
    } else if (status === 'active') {
      conditions.push(sql`${equipment.warrantyExpiry} > CURRENT_DATE + INTERVAL '30 days'`);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    // Build ORDER BY
    let orderBy;
    const dir = order === 'desc' ? desc : asc;
    switch (sort) {
      case 'brand':
        orderBy = dir(equipment.brand);
        break;
      case 'expiryDate':
        orderBy = dir(equipment.warrantyExpiry);
        break;
      case 'installDate':
        orderBy = dir(equipment.installDate);
        break;
      case 'daysRemaining':
        orderBy = dir(sql`warranty_expiry - CURRENT_DATE`);
        break;
      default:
        orderBy = asc(equipment.id);
    }

    const results = await db
      .select({
        id: equipment.id,
        code: equipment.code,
        roomId: equipment.roomId,
        roomNumber: rooms.roomNumber,
        floor: rooms.floor,
        roomType: rooms.roomType,
        equipmentType: equipment.equipmentType,
        brand: equipment.brand,
        model: equipment.model,
        serialNumber: equipment.serialNumber,
        category: equipment.category,
        installDate: equipment.installDate,
        warrantyExpiry: equipment.warrantyExpiry,
        notes: equipment.notes,
        daysRemaining: sql<number>`(${equipment.warrantyExpiry} - CURRENT_DATE)::int`,
        status: sql<string>`CASE
          WHEN ${equipment.warrantyExpiry} < CURRENT_DATE THEN 'expired'
          WHEN ${equipment.warrantyExpiry} <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
          ELSE 'active'
        END`,
        createdAt: equipment.createdAt,
        updatedAt: equipment.updatedAt,
      })
      .from(equipment)
      .innerJoin(rooms, eq(equipment.roomId, rooms.id))
      .where(where)
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(equipment)
      .innerJoin(rooms, eq(equipment.roomId, rooms.id))
      .where(where);

    return c.json({ data: results, total: count, page, limit });
  }
);

// GET /api/equipment/:id
equipmentRoutes.get('/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [result] = await db
    .select({
      id: equipment.id,
      code: equipment.code,
      roomId: equipment.roomId,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      roomType: rooms.roomType,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      model: equipment.model,
      serialNumber: equipment.serialNumber,
      category: equipment.category,
      installDate: equipment.installDate,
      warrantyExpiry: equipment.warrantyExpiry,
      notes: equipment.notes,
      daysRemaining: sql<number>`(${equipment.warrantyExpiry} - CURRENT_DATE)::int`,
      status: sql<string>`CASE
        WHEN ${equipment.warrantyExpiry} < CURRENT_DATE THEN 'expired'
        WHEN ${equipment.warrantyExpiry} <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
        ELSE 'active'
      END`,
    })
    .from(equipment)
    .innerJoin(rooms, eq(equipment.roomId, rooms.id))
    .where(eq(equipment.id, id))
    .limit(1);

  if (!result) {
    return c.json({ error: 'Equipment not found' }, 404);
  }

  return c.json(result);
});

// POST /api/equipment
equipmentRoutes.post(
  '/',
  zValidator('json', createEquipmentSchema),
  async (c) => {
    const body = c.req.valid('json');

    const [lastEquipment] = await db
      .select({ code: equipment.code })
      .from(equipment)
      .orderBy(desc(equipment.id))
      .limit(1);

    const nextNum = lastEquipment
      ? parseInt(lastEquipment.code.replace('EQ', '')) + 1
      : 1;
    const code = `EQ${String(nextNum).padStart(3, '0')}`;

    const [created] = await db
      .insert(equipment)
      .values({ ...body, code })
      .returning();

    return c.json(created, 201);
  }
);

// PUT /api/equipment/:id
equipmentRoutes.put(
  '/:id',
  zValidator('json', updateEquipmentSchema),
  async (c) => {
    const id = Number(c.req.param('id'));
    const data = c.req.valid('json');

    const [updated] = await db
      .update(equipment)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(equipment.id, id))
      .returning();

    if (!updated) {
      return c.json({ error: 'Equipment not found' }, 404);
    }

    return c.json(updated);
  }
);

// DELETE /api/equipment/:id
equipmentRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [deleted] = await db
    .delete(equipment)
    .where(eq(equipment.id, id))
    .returning();

  if (!deleted) {
    return c.json({ error: 'Equipment not found' }, 404);
  }

  return c.json({ message: 'Equipment deleted' });
});

// DELETE /api/equipment/batch - Batch delete
equipmentRoutes.post(
  '/batch-delete',
  zValidator('json', batchDeleteSchema),
  async (c) => {
    const { ids } = c.req.valid('json');

    const deleted = await db
      .delete(equipment)
      .where(inArray(equipment.id, ids))
      .returning();

    return c.json({ message: `Deleted ${deleted.length} items`, count: deleted.length });
  }
);
