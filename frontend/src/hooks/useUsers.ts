import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';

export type UserRole = 'admin' | 'manager' | 'staff';

export interface UserRow {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  department: string | null;
  phone: string | null;
  createdAt: string;
}

export interface RoleCounts {
  admin: number;
  manager: number;
  staff: number;
  total: number;
}

interface UserQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  department?: string;
}

export interface CreateUser {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  department?: string;
  phone?: string;
}

export interface UpdateUser {
  email?: string;
  name?: string;
  role?: UserRole;
  password?: string;
  department?: string;
  phone?: string;
}

export const userListQueryOptions = (params: UserQuery = {}) =>
  queryOptions({
    queryKey: queryKeys.users.list(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await api.users.$get({
        query: {
          page:       params.page?.toString(),
          limit:      params.limit?.toString(),
          search:     params.search,
          role:       params.role,
          department: params.department,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json() as Promise<{ data: UserRow[]; total: number; page: number; limit: number; roleCounts: RoleCounts }>;
    },
  });

export function useUserList(params: UserQuery = {}) {
  return useQuery(userListQueryOptions(params));
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateUser) => {
      const res = await api.users.$post({ json: data });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed' }));
        throw new Error((err as any).error || 'Failed to create user');
      }
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: UpdateUser }) => {
      const res = await api.users[':id'].$put({ param: { id: id.toString() }, json: data });
      if (!res.ok) throw new Error('Failed to update user');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await api.users[':id'].$delete({ param: { id: id.toString() } });
      if (!res.ok) throw new Error('Failed to delete user');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
  });
}
