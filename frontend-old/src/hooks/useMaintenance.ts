import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { CreateMaintenance, PaginatedResponse } from '@/shared/types';

interface MaintenanceRow {
  id: number;
  equipmentId: number;
  equipmentCode: string;
  equipmentType: string;
  roomNumber: string;
  scheduleType: string;
  priority: string;
  dueDate: string;
  completedAt: string | null;
  createdAt: string;
}

export const maintenanceListQueryOptions = (params: { page?: number; limit?: number }) =>
  queryOptions({
    queryKey: queryKeys.maintenance.list(params),
    queryFn: () =>
      api.get<PaginatedResponse<MaintenanceRow>>('/api/maintenance', params as Record<string, unknown>),
  });

export function useMaintenanceList(params: { page?: number; limit?: number } = {}) {
  return useQuery(maintenanceListQueryOptions(params));
}

export function useCreateMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMaintenance) =>
      api.post('/api/maintenance', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
    },
  });
}

export function useCompleteMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      api.put(`/api/maintenance/${id}/complete`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
    },
  });
}
