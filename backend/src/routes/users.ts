import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { eq, sql, ilike, or } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';
import { authMiddleware } from '../middleware/auth';

export const userRoutes = new Hono();

userRoutes.use('/*', authMiddleware);

const userQuerySchema = z.object({
  page:       z.coerce.number().int().positive().default(1),
  limit:      z.coerce.number().int().min(1).max(100).default(15),
  search:     z.string().optional(),
  role:       z.enum(['admin', 'manager', 'staff']).optional(),
  department: z.string().optional(),
});

const createUserSchema = z.object({
  email:      z.string().email(),
  password:   z.string().min(6),
  name:       z.string().min(1).max(100),
  role:       z.enum(['admin', 'manager', 'staff']).default('staff'),
  department: z.string().max(100).optional(),
  phone:      z.string().max(20).optional(),
});

const updateUserSchema = z.object({
  email:      z.string().email().optional(),
  name:       z.string().min(1).max(100).optional(),
  role:       z.enum(['admin', 'manager', 'staff']).optional(),
  password:   z.string().min(6).optional(),
  department: z.string().max(100).optional(),
  phone:      z.string().max(20).optional(),
});

const userSelect = {
  id:         users.id,
  email:      users.email,
  name:       users.name,
  role:       users.role,
  department: users.department,
  phone:      users.phone,
  createdAt:  users.createdAt,
};

// GET /api/users
userRoutes.get('/', zValidator('query', userQuerySchema), async (c) => {
  const { page, limit, search, role, department } = c.req.valid('query');
  const offset = (page - 1) * limit;

  const conditions = [];
  if (search) {
    conditions.push(or(ilike(users.email, `%${search}%`), ilike(users.name, `%${search}%`)));
  }
  if (role)       conditions.push(eq(users.role, role));
  if (department) conditions.push(ilike(users.department, `%${department}%`));

  const where = conditions.length > 0
    ? sql`${conditions.reduce((a, b) => sql`${a} AND ${b}`)}`
    : undefined;

  const data = await db.select(userSelect).from(users).where(where).orderBy(users.id).limit(limit).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(users).where(where);

  // Role breakdown counts (unfiltered total)
  const [roleCounts] = await db.select({
    admin:   sql<number>`count(*) FILTER (WHERE role = 'admin')::int`,
    manager: sql<number>`count(*) FILTER (WHERE role = 'manager')::int`,
    staff:   sql<number>`count(*) FILTER (WHERE role = 'staff')::int`,
    total:   sql<number>`count(*)::int`,
  }).from(users);

  return c.json({ data, total: count, page, limit, roleCounts });
});

// GET /api/users/:id
userRoutes.get('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const [user] = await db.select(userSelect).from(users).where(eq(users.id, id)).limit(1);
  if (!user) return c.json({ error: 'User not found' }, 404);
  return c.json(user);
});

// POST /api/users
userRoutes.post('/', zValidator('json', createUserSchema), async (c) => {
  const { email, password, name, role, department, phone } = c.req.valid('json');

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) return c.json({ error: 'Email already exists' }, 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const [newUser] = await db
    .insert(users)
    .values({ email, passwordHash, name, role, department: department ?? null, phone: phone ?? null })
    .returning(userSelect);

  return c.json(newUser, 201);
});

// PUT /api/users/:id
userRoutes.put('/:id', zValidator('json', updateUserSchema), async (c) => {
  const id = Number(c.req.param('id'));
  const data = c.req.valid('json');

  const updateData: Record<string, unknown> = {};
  if (data.email)      updateData.email      = data.email;
  if (data.name)       updateData.name       = data.name;
  if (data.role)       updateData.role       = data.role;
  if (data.department !== undefined) updateData.department = data.department || null;
  if (data.phone !== undefined)      updateData.phone      = data.phone || null;
  if (data.password)   updateData.passwordHash = await bcrypt.hash(data.password, 10);

  const [updated] = await db.update(users).set(updateData).where(eq(users.id, id)).returning(userSelect);
  if (!updated) return c.json({ error: 'User not found' }, 404);
  return c.json(updated);
});

// DELETE /api/users/:id
userRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const [deleted] = await db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
  if (!deleted) return c.json({ error: 'User not found' }, 404);
  return c.json({ message: 'User deleted' });
});
