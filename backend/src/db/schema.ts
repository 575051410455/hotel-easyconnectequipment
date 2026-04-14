import {
  pgTable,
  serial,
  varchar,
  integer,
  text,
  timestamp,
  date,
  pgEnum,
} from 'drizzle-orm/pg-core';

// ── PostgreSQL Enums ───────────────────────────────────────────────────────────

export const roomTypeEnum = pgEnum('room_type', ['Standard', 'Deluxe', 'Suite']);
export const equipmentCategoryEnum = pgEnum('equipment_category', [
  'appliances',
  'hvac',
  'electrical',
  'security',
  'network-it',
]);
export const inspectionResultEnum = pgEnum('inspection_result', ['pass', 'minor', 'major']);
export const maintenanceTypeEnum = pgEnum('maintenance_type', ['weekly', 'monthly', 'quarterly']);
export const priorityEnum = pgEnum('priority', ['high', 'medium', 'low']);
export const userRoleEnum = pgEnum('user_role', ['admin', 'manager', 'staff']);

// ── Tables ─────────────────────────────────────────────────────────────────────

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  roomNumber: varchar('room_number', { length: 10 }).unique().notNull(),
  building: varchar('building', { length: 50 }).notNull().default('East Wing'),
  floor: integer('floor').notNull(),
  roomType: roomTypeEnum('room_type').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const equipment = pgTable('equipment', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 20 }).unique().notNull(),
  roomId: integer('room_id')
    .references(() => rooms.id, { onDelete: 'cascade' })
    .notNull(),
  equipmentType: varchar('equipment_type', { length: 100 }).notNull(),
  brand: varchar('brand', { length: 100 }).notNull(),
  model: varchar('model', { length: 100 }).notNull(),
  serialNumber: varchar('serial_number', { length: 100 }).unique().notNull(),
  category: equipmentCategoryEnum('category').notNull(),
  installDate: date('install_date').notNull(),
  warrantyExpiry: date('warranty_expiry').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const inspections = pgTable('inspections', {
  id: serial('id').primaryKey(),
  equipmentId: integer('equipment_id')
    .references(() => equipment.id, { onDelete: 'cascade' })
    .notNull(),
  inspectorName: varchar('inspector_name', { length: 100 }).notNull(),
  department: varchar('department', { length: 100 }).notNull(),
  result: inspectionResultEnum('result').notNull(),
  notes: text('notes'),
  inspectedAt: timestamp('inspected_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const maintenanceSchedules = pgTable('maintenance_schedules', {
  id: serial('id').primaryKey(),
  equipmentId: integer('equipment_id')
    .references(() => equipment.id, { onDelete: 'cascade' })
    .notNull(),
  scheduleType: maintenanceTypeEnum('schedule_type').notNull(),
  priority: priorityEnum('priority').notNull(),
  dueDate: date('due_date').notNull(),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  role: userRoleEnum('role').default('staff'),
  department: varchar('department', { length: 100 }),
  phone: varchar('phone', { length: 20 }),
  createdAt: timestamp('created_at').defaultNow(),
});
