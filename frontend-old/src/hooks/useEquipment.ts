import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { Equipment, EquipmentQuery, CreateEquipment, PaginatedResponse } from '@/shared/types';

export const equipmentListQueryOptions = (params: Partial<EquipmentQuery>) =>
  queryOptions({
    queryKey: queryKeys.equipment.list(params),
    queryFn: () =>
      api.get<PaginatedResponse<Equipment & { roomNumber: string; floor: number; roomType: string }>>(
        '/api/equipment',
        params as Record<string, unknown>
      ),
  });

export const equipmentDetailQueryOptions = (id: number) =>
  queryOptions({
    queryKey: queryKeys.equipment.detail(id),
    queryFn: () => api.get<Equipment>(`/api/equipment/${id}`),
  });

export function useEquipmentList(params: Partial<EquipmentQuery>) {
  return useQuery(equipmentListQueryOptions(params));
}

export function useEquipmentDetail(id: number) {
  return useQuery(equipmentDetailQueryOptions(id));
}

export function useCreateEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateEquipment) =>
      api.post<Equipment>('/api/equipment', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useUpdateEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CreateEquipment> }) =>
      api.put<Equipment>(`/api/equipment/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
    },
  });
}

export function useDeleteEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/equipment/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useBatchDeleteEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) =>
      api.post('/api/equipment/batch-delete', { ids }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}
