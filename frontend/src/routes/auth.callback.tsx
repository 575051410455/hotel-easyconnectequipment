import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';

export const Route = createFileRoute('/auth/callback')({
  validateSearch: z.object({
    token: z.string().optional(),
  }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) {
      navigate({ to: '/login', search: { error: 'oauth_error' } as any });
      return;
    }

    // Store JWT — same as email/password login
    localStorage.setItem('token', token);

    // Decode the JWT payload (base64url) to prefetch user data into React Query cache
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      // Invalidate so useCurrentUser re-fetches fresh profile from /api/auth/me
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      void payload; // used above
    } catch {
      // Decoding failed — still fine, cache will be populated on first query
    }

    navigate({ to: '/' });
  }, [token, navigate, queryClient]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div
          className="w-10 h-10 rounded-md flex items-center justify-center font-bold text-sm"
          style={{ background: '#162839', color: '#fed488', fontFamily: 'Manrope, sans-serif' }}
        >
          AL
        </div>
        <p className="text-sm text-muted-foreground">Signing you in…</p>
      </div>
    </div>
  );
}
