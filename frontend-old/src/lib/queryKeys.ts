// Centralized query key factory for React Query cache management

export const queryKeys = {
  // Auth
  auth: {
    me: ['auth', 'me'] as const,
  },

  // Dashboard
  dashboard: {
    stats: ['dashboard', 'stats'] as const,
    expiring: ['dashboard', 'expiring'] as const,
    statusDistribution: ['dashboard', 'status-distribution'] as const,
  },

  // Rooms
  rooms: {
    all: ['rooms'] as const,
    list: (params: Record<string, unknown>) => ['rooms', 'list', params] as const,
    detail: (id: number) => ['rooms', 'detail', id] as const,
  },

  // Equipment
  equipment: {
    all: ['equipment'] as const,
    list: (params: Record<string, unknown>) => ['equipment', 'list', params] as const,
    detail: (id: number) => ['equipment', 'detail', id] as const,
  },

  // Inspections
  inspections: {
    all: ['inspections'] as const,
    list: (params: Record<string, unknown>) => ['inspections', 'list', params] as const,
  },

  // Maintenance
  maintenance: {
    all: ['maintenance'] as const,
    list: (params: Record<string, unknown>) => ['maintenance', 'list', params] as const,
  },

  // Admin
  admin: {
    floorIssues: ['admin', 'floor-issues'] as const,
    inspectionResults: ['admin', 'inspection-results'] as const,
    warrantyAlerts: (days: number) => ['admin', 'warranty-alerts', days] as const,
  },
};
