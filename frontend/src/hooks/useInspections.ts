import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { CreateInspection, InspectionQuery, UpdateInspection } from '@/shared/types';

export const inspectionListQueryOptions = (params: Partial<InspectionQuery>) =>
  queryOptions({
    queryKey: queryKeys.inspections.list(params),
    queryFn: async () => {
      const res = await api.inspections.$get({
        query: {
          page: params.page?.toString(),
          limit: params.limit?.toString(),
          search: params.search,
          inspector: params.inspector,
          result: params.result,
          department: params.department,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch inspections');
      return res.json();
    },
  });

export function useInspectionList(params: Partial<InspectionQuery>) {
  return useQuery(inspectionListQueryOptions(params));
}

export function useCreateInspection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateInspection) => {
      const res = await api.inspections.$post({ json: data });
      if (!res.ok) throw new Error('Failed to create inspection');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.inspections.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.inspectionResults });
    },
  });
}

export function useUpdateInspection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateInspection }) => {
      const res = await api.inspections[':id'].$put({ param: { id: id.toString() }, json: data });
      if (!res.ok) throw new Error('Failed to update inspection');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.inspections.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.inspectionResults });
    },
  });
}

export function useDeleteInspection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.inspections[':id'].$delete({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to delete inspection');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.inspections.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.inspectionResults });
    },
  });
}
