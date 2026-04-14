import { z } from 'zod';

// ── Enums ──────────────────────────────────────────────────────────────────────

export const roomTypeEnum = z.enum(['Standard', 'Deluxe', 'Suite']);
export const buildingEnum = z.enum(['East Wing', 'West Wing', 'North Wing']);
export const equipmentStatusEnum = z.enum(['active', 'warning', 'expired']);
export const equipmentCategoryEnum = z.enum([
  'appliances',
  'hvac',
  'electrical',
  'security',
  'network-it',
]);
export const inspectionResultEnum = z.enum(['pass', 'minor', 'major']);
export const maintenanceTypeEnum = z.enum(['weekly', 'monthly', 'quarterly']);
export const priorityEnum = z.enum(['high', 'medium', 'low']);
export const userRoleEnum = z.enum(['admin', 'manager', 'staff']);

// ── Room Schemas ───────────────────────────────────────────────────────────────

export const createRoomSchema = z.object({
  roomNumber: z.string().min(1).max(10),
  building: buildingEnum,
  floor: z.number().int().min(1).max(99),
  roomType: roomTypeEnum,
});

export const updateRoomSchema = createRoomSchema.partial();

export const roomSchema = createRoomSchema.extend({
  id: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const roomWithEquipmentSchema = roomSchema.extend({
  equipmentCount: z.number(),
  statusCounts: z.object({
    active: z.number(),
    warning: z.number(),
    expired: z.number(),
  }),
});

// ── Equipment Schemas ──────────────────────────────────────────────────────────

export const createEquipmentSchema = z.object({
  roomId: z.number().int().positive(),
  equipmentType: z.string().min(1).max(100),
  brand: z.string().min(1).max(100),
  model: z.string().min(1).max(100),
  serialNumber: z.string().min(1).max(100),
  category: equipmentCategoryEnum,
  installDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD format'),
  warrantyExpiry: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD format'),
  notes: z.string().optional(),
});

export const updateEquipmentSchema = createEquipmentSchema.partial();

export const equipmentSchema = createEquipmentSchema.extend({
  id: z.number(),
  code: z.string(),
  status: equipmentStatusEnum,
  daysRemaining: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// ── Room Registration (room + equipment in one request) ────────────────────────

export const createRoomWithEquipmentSchema = z.object({
  room: createRoomSchema,
  equipment: z.array(
    z.object({
      equipmentType: z.string().min(1).max(100),
      brand: z.string().min(1).max(100),
      model: z.string().min(1).max(100),
      serialNumber: z.string().min(1).max(100),
      category: equipmentCategoryEnum,
      installDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      warrantyExpiry: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      notes: z.string().optional(),
    })
  ).min(1, 'At least one equipment item is required'),
});

// ── Inspection Schemas ─────────────────────────────────────────────────────────

export const createInspectionSchema = z.object({
  equipmentId: z.number().int().positive(),
  inspectorName: z.string().min(1).max(100),
  department: z.string().min(1).max(100),
  result: inspectionResultEnum,
  notes: z.string().optional(),
  inspectedAt: z.string(),
});

export const updateInspectionSchema = createInspectionSchema.partial();

export const inspectionSchema = createInspectionSchema.extend({
  id: z.number(),
  createdAt: z.string(),
});

// ── Maintenance Schemas ────────────────────────────────────────────────────────

export const createMaintenanceSchema = z.object({
  equipmentId: z.number().int().positive(),
  scheduleType: maintenanceTypeEnum,
  priority: priorityEnum,
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const updateMaintenanceSchema = createMaintenanceSchema.partial();

export const maintenanceSchema = createMaintenanceSchema.extend({
  id: z.number(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
});

// ── Auth Schemas ───────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  name: z.string(),
  role: userRoleEnum,
  createdAt: z.string(),
});

// ── Query Parameter Schemas ────────────────────────────────────────────────────

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(15),
});

export const equipmentQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  floor: z.coerce.number().int().optional(),
  status: equipmentStatusEnum.optional(),
  sort: z.enum(['brand', 'expiryDate', 'installDate', 'daysRemaining']).optional(),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export const roomQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  building: buildingEnum.optional(),
  floor: z.coerce.number().int().optional(),
});

export const inspectionQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
  inspector: z.string().optional(),
  result: inspectionResultEnum.optional(),
  department: z.string().optional(),
});

export const warrantyQuerySchema = z.object({
  days: z.coerce.number().int().positive().default(30),
});

export const batchDeleteSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1),
});

// ── Inferred TypeScript Types ──────────────────────────────────────────────────

export type RoomType = z.infer<typeof roomTypeEnum>;
export type Building = z.infer<typeof buildingEnum>;
export type EquipmentStatus = z.infer<typeof equipmentStatusEnum>;
export type EquipmentCategory = z.infer<typeof equipmentCategoryEnum>;
export type InspectionResult = z.infer<typeof inspectionResultEnum>;
export type MaintenanceType = z.infer<typeof maintenanceTypeEnum>;
export type Priority = z.infer<typeof priorityEnum>;
export type UserRole = z.infer<typeof userRoleEnum>;

export type CreateRoom = z.infer<typeof createRoomSchema>;
export type UpdateRoom = z.infer<typeof updateRoomSchema>;
export type Room = z.infer<typeof roomSchema>;
export type RoomWithEquipment = z.infer<typeof roomWithEquipmentSchema>;
export type CreateRoomWithEquipment = z.infer<typeof createRoomWithEquipmentSchema>;

export type CreateEquipment = z.infer<typeof createEquipmentSchema>;
export type UpdateEquipment = z.infer<typeof updateEquipmentSchema>;
export type Equipment = z.infer<typeof equipmentSchema>;

export type CreateInspection = z.infer<typeof createInspectionSchema>;
export type Inspection = z.infer<typeof inspectionSchema>;

export type CreateMaintenance = z.infer<typeof createMaintenanceSchema>;
export type Maintenance = z.infer<typeof maintenanceSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type User = z.infer<typeof userSchema>;

export type EquipmentQuery = z.infer<typeof equipmentQuerySchema>;
export type RoomQuery = z.infer<typeof roomQuerySchema>;
export type InspectionQuery = z.infer<typeof inspectionQuerySchema>;

// ── API Response Types ─────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface DashboardStats {
  totalRooms: number;
  totalEquipment: number;
  active: number;
  warning: number;
  expired: number;
}

export interface FloorIssues {
  name: string;
  issues: number;
  total: number;
}

export interface InspectionResultDistribution {
  name: string;
  value: number;
  color: string;
}
