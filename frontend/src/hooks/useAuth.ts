import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { LoginInput } from '@/shared/types';

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      const res = await api.auth.me.$get();
      if (!res.ok) throw new Error('Not authenticated');
      return res.json();
    },
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({ redirectTo: _redirectTo, ...data }: LoginInput & { redirectTo?: string }) => {
      const res = await api.auth.login.$post({ json: data });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: 'Invalid email or password' }));
        throw new Error((body as { error?: string }).error ?? 'Invalid email or password');
      }
      return res.json() as Promise<{ token: string; user: { id: number; email: string; name: string; role: string } }>;
    },
    onSuccess: (result, variables) => {
      localStorage.setItem('token', result.token);
      queryClient.setQueryData(queryKeys.auth.me, result.user);
      const to = variables.redirectTo && variables.redirectTo !== '/login'
        ? variables.redirectTo
        : '/';
      navigate({ to });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () => {
      await api.auth.logout.$post();
    },
    onSettled: () => {
      localStorage.removeItem('token');
      queryClient.clear();
      navigate({ to: '/login' });
    },
  });
}
