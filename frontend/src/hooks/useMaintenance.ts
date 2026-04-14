import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { CreateMaintenance, UpdateMaintenance } from '@/shared/types';

export const maintenanceListQueryOptions = (params: { page?: number; limit?: number } = {}) =>
  queryOptions({
    queryKey: queryKeys.maintenance.list(params),
    queryFn: async () => {
      const res = await api.maintenance.$get({
        query: {
          page: params.page?.toString(),
          limit: params.limit?.toString(),
        },
      });
      if (!res.ok) throw new Error('Failed to fetch maintenance');
      return res.json();
    },
  });

export function useMaintenanceList(params: { page?: number; limit?: number } = {}) {
  return useQuery(maintenanceListQueryOptions(params));
}

export function useCreateMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateMaintenance) => {
      const res = await api.maintenance.$post({ json: data });
      if (!res.ok) throw new Error('Failed to create maintenance');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
    },
  });
}

export function useUpdateMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateMaintenance }) => {
      const res = await api.maintenance[':id'].$put({ param: { id: id.toString() }, json: data });
      if (!res.ok) throw new Error('Failed to update maintenance');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
    },
  });
}

export function useDeleteMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.maintenance[':id'].$delete({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to delete maintenance');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
    },
  });
}

export function useCompleteMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.maintenance[':id'].complete.$put({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to complete maintenance');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.all });
    },
  });
}
