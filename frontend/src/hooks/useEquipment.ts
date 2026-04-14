import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { CreateEquipment, EquipmentQuery } from '@/shared/types';

export const equipmentListQueryOptions = (params: Partial<EquipmentQuery>) =>
  queryOptions({
    queryKey: queryKeys.equipment.list(params),
    queryFn: async () => {
      const res = await api.equipment.$get({
        query: {
          page: params.page?.toString(),
          limit: params.limit?.toString(),
          search: params.search,
          floor: params.floor?.toString(),
          status: params.status,
          sort: params.sort,
          order: params.order,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch equipment');
      return res.json();
    },
  });

export const equipmentDetailQueryOptions = (id: number) =>
  queryOptions({
    queryKey: queryKeys.equipment.detail(id),
    queryFn: async () => {
      const res = await api.equipment[':id'].$get({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to fetch equipment detail');
      return res.json();
    },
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
    mutationFn: async (data: CreateEquipment) => {
      const res = await api.equipment.$post({ json: data });
      if (!res.ok) throw new Error('Failed to create equipment');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useUpdateEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<CreateEquipment> }) => {
      const res = await api.equipment[':id'].$put({
        param: { id: id.toString() },
        json: data,
      });
      if (!res.ok) throw new Error('Failed to update equipment');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
    },
  });
}

export function useDeleteEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.equipment[':id'].$delete({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to delete equipment');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useBatchDeleteEquipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      const res = await api.equipment['batch-delete'].$post({ json: { ids } });
      if (!res.ok) throw new Error('Failed to batch delete');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.equipment.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}
