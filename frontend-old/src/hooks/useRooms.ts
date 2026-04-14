import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type {
  RoomWithEquipment,
  RoomQuery,
  CreateRoomWithEquipment,
  PaginatedResponse,
} from '@/shared/types';

export const roomListQueryOptions = (params: Partial<RoomQuery>) =>
  queryOptions({
    queryKey: queryKeys.rooms.list(params),
    queryFn: () =>
      api.get<PaginatedResponse<RoomWithEquipment>>('/api/rooms', params as Record<string, unknown>),
  });

export const roomDetailQueryOptions = (id: number) =>
  queryOptions({
    queryKey: queryKeys.rooms.detail(id),
    queryFn: () => api.get<RoomWithEquipment & { equipment: unknown[] }>(`/api/rooms/${id}`),
  });

export function useRoomList(params: Partial<RoomQuery>) {
  return useQuery(roomListQueryOptions(params));
}

export function useRoomDetail(id: number) {
  return useQuery(roomDetailQueryOptions(id));
}

export function useCreateRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateRoomWithEquipment) =>
      api.post('/api/rooms', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useDeleteRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/api/rooms/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}
