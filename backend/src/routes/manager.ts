import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { eq, and, ne, sql } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';
import { authMiddleware } from '../middleware/auth';

export const managerRoutes = new Hono<{ Variables: { userId: string; userRole: string } }>();

managerRoutes.use('/*', authMiddleware);

// Only manager or admin may call these routes
managerRoutes.use('/*', async (c, next) => {
  const role = c.get('userRole');
  if (role !== 'manager' && role !== 'admin') {
    return c.json({ error: 'Forbidden — manager or admin only' }, 403);
  }
  await next();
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

// ── GET /api/manager/team ──────────────────────────────────────────────────────
// Manager → returns their own department's users
// Admin   → if ?department= provided, filter by it; else returns all users
managerRoutes.get('/team', async (c) => {
  const userId   = Number(c.get('userId'));
  const userRole = c.get('userRole');
  const deptParam = c.req.query('department');

  const [me] = await db.select(userSelect).from(users).where(eq(users.id, userId));
  if (!me) return c.json({ error: 'Not found' }, 404);

  let department: string | null = null;

  if (userRole === 'manager') {
    // Manager is always scoped to their own department
    department = me.department;
    if (!department) {
      return c.json({ me, data: [], total: 0, counts: { manager: 0, staff: 0 }, department: null });
    }
  } else {
    // Admin: use query param if provided
    department = deptParam ?? null;
  }

  const conditions = department
    ? [eq(users.department, department), ne(users.id, userId)]
    : [ne(users.id, userId)];

  const where = conditions.length === 1
    ? conditions[0]
    : and(...(conditions as [typeof conditions[0], typeof conditions[0]]));

  const data = await db.select(userSelect).from(users).where(where).orderBy(users.name);

  const [roleCounts] = await db.select({
    manager: sql<number>`count(*) FILTER (WHERE role = 'manager' AND id != ${userId})::int`,
    staff:   sql<number>`count(*) FILTER (WHERE role = 'staff'   AND id != ${userId})::int`,
    admin:   sql<number>`count(*) FILTER (WHERE role = 'admin'   AND id != ${userId})::int`,
  }).from(users).where(department ? eq(users.department, department) : undefined);

  // Distinct departments (for admin dept picker)
  const deptRows = await db.selectDistinct({ department: users.department }).from(users).orderBy(users.department);
  const departments = deptRows.map((r) => r.department).filter(Boolean) as string[];

  return c.json({ me, data, total: data.length, roleCounts, department, departments });
});

// ── POST /api/manager/team ─────────────────────────────────────────────────────
const addMemberSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(6),
  name:     z.string().min(1).max(100),
  role:     z.enum(['manager', 'staff']).default('staff'),
  phone:    z.string().max(20).optional(),
});

managerRoutes.post('/team', zValidator('json', addMemberSchema), async (c) => {
  const userId   = Number(c.get('userId'));
  const userRole = c.get('userRole');
  const body     = c.req.valid('json');

  const [me] = await db.select().from(users).where(eq(users.id, userId));
  if (!me) return c.json({ error: 'Not found' }, 404);

  // Manager must have a department
  if (userRole === 'manager' && !me.department) {
    return c.json({ error: 'Your account has no department set. Ask an admin to assign one.' }, 400);
  }

  const existing = await db.select().from(users).where(eq(users.email, body.email)).limit(1);
  if (existing.length > 0) return c.json({ error: 'Email already in use' }, 409);

  const passwordHash = await bcrypt.hash(body.password, 10);
  const [newUser] = await db.insert(users).values({
    email:        body.email,
    passwordHash,
    name:         body.name,
    role:         body.role,
    department:   me.department ?? null,
    phone:        body.phone ?? null,
  }).returning(userSelect);

  return c.json(newUser, 201);
});

// ── PUT /api/manager/team/:id ──────────────────────────────────────────────────
const updateMemberSchema = z.object({
  name:     z.string().min(1).max(100).optional(),
  role:     z.enum(['manager', 'staff']).optional(), // cannot promote to admin
  phone:    z.string().max(20).optional(),
  password: z.string().min(6).optional(),
});

managerRoutes.put('/team/:id', zValidator('json', updateMemberSchema), async (c) => {
  const userId   = Number(c.get('userId'));
  const userRole = c.get('userRole');
  const targetId = Number(c.req.param('id'));
  const body     = c.req.valid('json');

  const [me]     = await db.select().from(users).where(eq(users.id, userId));
  const [target] = await db.select().from(users).where(eq(users.id, targetId)).limit(1);

  if (!target) return c.json({ error: 'User not found' }, 404);
  if (target.role === 'admin') return c.json({ error: 'Cannot modify admin accounts' }, 403);

  // Manager can only edit users in their department
  if (userRole === 'manager' && target.department !== me?.department) {
    return c.json({ error: 'User is not in your department' }, 403);
  }

  const update: Record<string, unknown> = {};
  if (body.name  !== undefined) update.name  = body.name;
  if (body.role  !== undefined) update.role  = body.role;
  if (body.phone !== undefined) update.phone = body.phone || null;
  if (body.password)            update.passwordHash = await bcrypt.hash(body.password, 10);

  const [updated] = await db.update(users).set(update).where(eq(users.id, targetId)).returning(userSelect);
  return c.json(updated);
});

// ── DELETE /api/manager/team/:id ───────────────────────────────────────────────
managerRoutes.delete('/team/:id', async (c) => {
  const userId   = Number(c.get('userId'));
  const userRole = c.get('userRole');
  const targetId = Number(c.req.param('id'));

  const [me]     = await db.select().from(users).where(eq(users.id, userId));
  const [target] = await db.select().from(users).where(eq(users.id, targetId)).limit(1);

  if (!target) return c.json({ error: 'User not found' }, 404);
  if (target.role === 'admin') return c.json({ error: 'Cannot delete admin accounts' }, 403);
  if (targetId === userId)     return c.json({ error: 'Cannot delete your own account' }, 400);

  if (userRole === 'manager' && target.department !== me?.department) {
    return c.json({ error: 'User is not in your department' }, 403);
  }

  await db.delete(users).where(eq(users.id, targetId));
  return c.json({ message: 'Member removed' });
});
