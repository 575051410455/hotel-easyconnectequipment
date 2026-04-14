import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, sql, and } from 'drizzle-orm';
import { db } from '../db';
import { rooms, equipment } from '../db/schema';
import {
  updateRoomSchema,
  roomQuerySchema,
  createRoomWithEquipmentSchema,
} from '../shared/types';
import { authMiddleware } from '../middleware/auth';

export const roomRoutes = new Hono();

roomRoutes.use('/*', authMiddleware);

// GET /api/rooms - List rooms with equipment stats
roomRoutes.get(
  '/',
  zValidator('query', roomQuerySchema),
  async (c) => {
    const { search, building, floor, page, limit } = c.req.valid('query');
    const offset = (page - 1) * limit;

    const conditions = [];
    if (search) {
      conditions.push(sql`${rooms.roomNumber} ILIKE ${`%${search}%`}`);
    }
    if (building) {
      conditions.push(eq(rooms.building, building));
    }
    if (floor) {
      conditions.push(eq(rooms.floor, floor));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const roomList = await db
      .select()
      .from(rooms)
      .where(where)
      .limit(limit)
      .offset(offset)
      .orderBy(rooms.roomNumber);

    // Get equipment stats for each room
    const roomsWithStats = await Promise.all(
      roomList.map(async (room) => {
        const [stats] = await db
          .select({
            total: sql<number>`count(*)::int`,
            active: sql<number>`count(*) FILTER (WHERE warranty_expiry > CURRENT_DATE + INTERVAL '30 days')::int`,
            warning: sql<number>`count(*) FILTER (WHERE warranty_expiry >= CURRENT_DATE AND warranty_expiry <= CURRENT_DATE + INTERVAL '30 days')::int`,
            expired: sql<number>`count(*) FILTER (WHERE warranty_expiry < CURRENT_DATE)::int`,
          })
          .from(equipment)
          .where(eq(equipment.roomId, room.id));

        return {
          ...room,
          equipmentCount: stats.total,
          statusCounts: {
            active: stats.active,
            warning: stats.warning,
            expired: stats.expired,
          },
        };
      })
    );

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(rooms)
      .where(where);

    return c.json({ data: roomsWithStats, total: count, page, limit });
  }
);

// GET /api/rooms/:id - Get room detail with all equipment
roomRoutes.get('/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [room] = await db
    .select()
    .from(rooms)
    .where(eq(rooms.id, id))
    .limit(1);

  if (!room) {
    return c.json({ error: 'Room not found' }, 404);
  }

  const roomEquipment = await db
    .select({
      id: equipment.id,
      code: equipment.code,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      model: equipment.model,
      serialNumber: equipment.serialNumber,
      category: equipment.category,
      installDate: equipment.installDate,
      warrantyExpiry: equipment.warrantyExpiry,
      notes: equipment.notes,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
      status: sql<string>`CASE
        WHEN warranty_expiry < CURRENT_DATE THEN 'expired'
        WHEN warranty_expiry <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
        ELSE 'active'
      END`,
    })
    .from(equipment)
    .where(eq(equipment.roomId, id));

  return c.json({ ...room, equipment: roomEquipment });
});

// POST /api/rooms - Create room with equipment
roomRoutes.post(
  '/',
  zValidator('json', createRoomWithEquipmentSchema),
  async (c) => {
    const { room: roomData, equipment: equipmentList } = c.req.valid('json');

    // Create room
    const [newRoom] = await db.insert(rooms).values(roomData).returning();

    // Generate equipment codes and insert
    const [lastEquipment] = await db
      .select({ code: equipment.code })
      .from(equipment)
      .orderBy(sql`${equipment.id} DESC`)
      .limit(1);

    let nextNum = lastEquipment
      ? parseInt(lastEquipment.code.replace('EQ', '')) + 1
      : 1;

    const equipmentValues = equipmentList.map((eq) => ({
      code: `EQ${String(nextNum++).padStart(3, '0')}`,
      roomId: newRoom.id,
      ...eq,
    }));

    const newEquipment = await db.insert(equipment).values(equipmentValues).returning();

    return c.json({ ...newRoom, equipment: newEquipment }, 201);
  }
);

// PUT /api/rooms/:id - Update room info
roomRoutes.put(
  '/:id',
  zValidator('json', updateRoomSchema),
  async (c) => {
    const id = Number(c.req.param('id'));
    const data = c.req.valid('json');

    const [updated] = await db
      .update(rooms)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(rooms.id, id))
      .returning();

    if (!updated) {
      return c.json({ error: 'Room not found' }, 404);
    }

    return c.json(updated);
  }
);

// DELETE /api/rooms/:id
roomRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [deleted] = await db
    .delete(rooms)
    .where(eq(rooms.id, id))
    .returning();

  if (!deleted) {
    return c.json({ error: 'Room not found' }, 404);
  }

  return c.json({ message: 'Room deleted' });
});
