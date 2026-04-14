import { Hono } from 'hono';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { rooms, equipment } from '../db/schema';

export const publicRoutes = new Hono();

// GET /api/public/rooms/:id - Public room scan (no auth required)
publicRoutes.get('/rooms/:id', async (c) => {
  const id = Number(c.req.param('id'));

  const [room] = await db
    .select({
      id: rooms.id,
      roomNumber: rooms.roomNumber,
      floor: rooms.floor,
      roomType: rooms.roomType,
    })
    .from(rooms)
    .where(eq(rooms.id, id))
    .limit(1);

  if (!room) {
    return c.json({ error: 'Room not found' }, 404);
  }

  const roomEquipment = await db
    .select({
      id: equipment.id,
      equipmentType: equipment.equipmentType,
      brand: equipment.brand,
      model: equipment.model,
      status: sql<string>`CASE
        WHEN warranty_expiry < CURRENT_DATE THEN 'expired'
        WHEN warranty_expiry <= CURRENT_DATE + INTERVAL '30 days' THEN 'warning'
        ELSE 'active'
      END`,
      daysRemaining: sql<number>`(warranty_expiry - CURRENT_DATE)::int`,
    })
    .from(equipment)
    .where(eq(equipment.roomId, id));

  return c.json({ ...room, equipment: roomEquipment });
});
