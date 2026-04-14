import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { CreateInspection, InspectionQuery, PaginatedResponse } from '@/shared/types';

interface InspectionRow {
  id: number;
  equipmentId: number;
  equipmentCode: string;
  equipmentType: string;
  roomNumber: string;
  inspectorName: string;
  department: string;
  result: string;
  notes: string | null;
  inspectedAt: string;
  createdAt: string;
}

export const inspectionListQueryOptions = (params: Partial<InspectionQuery>) =>
  queryOptions({
    queryKey: queryKeys.inspections.list(params),
    queryFn: () =>
      api.get<PaginatedResponse<InspectionRow>>('/api/inspections', params as Record<string, unknown>),
  });

export function useInspectionList(params: Partial<InspectionQuery>) {
  return useQuery(inspectionListQueryOptions(params));
}

export function useCreateInspection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInspection) =>
      api.post('/api/inspections', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.inspections.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.inspectionResults });
    },
  });
}
