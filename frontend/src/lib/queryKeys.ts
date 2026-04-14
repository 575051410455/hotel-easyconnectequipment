export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  dashboard: {
    stats: ['dashboard', 'stats'] as const,
    expiring: ['dashboard', 'expiring'] as const,
    statusDistribution: ['dashboard', 'statusDistribution'] as const,
  },
  equipment: {
    all: ['equipment'] as const,
    list: (params: Record<string, unknown>) =>
      ['equipment', 'list', params] as const,
    detail: (id: number) => ['equipment', 'detail', id] as const,
  },
  rooms: {
    all: ['rooms'] as const,
    list: (params: Record<string, unknown>) =>
      ['rooms', 'list', params] as const,
    detail: (id: number) => ['rooms', 'detail', id] as const,
  },
  inspections: {
    all: ['inspections'] as const,
    list: (params: Record<string, unknown>) =>
      ['inspections', 'list', params] as const,
  },
  maintenance: {
    all: ['maintenance'] as const,
    list: (params: Record<string, unknown>) =>
      ['maintenance', 'list', params] as const,
  },
  admin: {
    floorIssues: ['admin', 'floorIssues'] as const,
    inspectionResults: ['admin', 'inspectionResults'] as const,
    warrantyAlerts: (days: number) =>
      ['admin', 'warrantyAlerts', days] as const,
  },
  users: {
    all: ['users'] as const,
    list: (params: Record<string, unknown>) =>
      ['users', 'list', params] as const,
  },
  notifications: {
    all: ['notifications'] as const,
  },
  settings: {
    all: ['settings'] as const,
  },
};
