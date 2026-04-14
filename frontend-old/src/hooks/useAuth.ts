import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/queryKeys';
import type { User, LoginInput } from '@/shared/types';

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => api.get<User>('/api/auth/me'),
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: LoginInput) =>
      api.post<{ token: string; user: User }>('/api/auth/login', data),
    onSuccess: (result) => {
      localStorage.setItem('token', result.token);
      queryClient.setQueryData(queryKeys.auth.me, result.user);
      navigate({ to: '/' });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => api.post('/api/auth/logout', {}),
    onSettled: () => {
      localStorage.removeItem('token');
      queryClient.clear();
      navigate({ to: '/login' });
    },
  });
}
