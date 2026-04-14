import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { RoomQuery, CreateRoomWithEquipment } from '@/shared/types';

export const roomListQueryOptions = (params: Partial<RoomQuery>) =>
  queryOptions({
    queryKey: queryKeys.rooms.list(params),
    queryFn: async () => {
      const res = await api.rooms.$get({
        query: {
          page: params.page?.toString(),
          limit: params.limit?.toString(),
          search: params.search,
          building: params.building,
          floor: params.floor?.toString(),
        },
      });
      if (!res.ok) throw new Error('Failed to fetch rooms');
      return res.json();
    },
  });

export const roomDetailQueryOptions = (id: number) =>
  queryOptions({
    queryKey: queryKeys.rooms.detail(id),
    queryFn: async () => {
      const res = await api.rooms[':id'].$get({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to fetch room detail');
      return res.json();
    },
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
    mutationFn: async (data: CreateRoomWithEquipment) => {
      const res = await api.rooms.$post({ json: data });
      if (!res.ok) throw new Error('Failed to create room');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useDeleteRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.rooms[':id'].$delete({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to delete room');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}
