/* eslint-disable react-refresh/only-export-components */
import { createFileRoute, redirect, useSearch } from '@tanstack/react-router';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLogin } from '@/hooks/useAuth';
import { loginSchema } from '@/shared/types';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export const Route = createFileRoute('/login')({
  validateSearch: z.object({
    redirect: z.string().optional(),
    // OAuth error codes redirected back from /api/auth/google/callback
    error: z.string().optional(),
    email: z.string().optional(),
  }),
  beforeLoad: () => {
    if (localStorage.getItem('token')) {
      throw redirect({ to: '/' });
    }
  },
  component: LoginPage,
});

const features = [
  'Real-time equipment warranty tracking',
  'QR code room scanning for mobile staff',
  'Maintenance schedule & alert system',
  'Role-based access control for teams',
];

const OAUTH_ERRORS: Record<string, string> = {
  account_not_found: 'No account found for that Google address. Contact your administrator to be added.',
  oauth_cancelled:   'Google sign-in was cancelled.',
  oauth_token:       'Could not complete Google sign-in. Please try again.',
  oauth_userinfo:    'Could not retrieve your Google profile. Please try again.',
  email_not_verified:'Your Google account email is not verified.',
  oauth_error:       'Google sign-in failed. Please try again.',
};

function LoginPage() {
  const login = useLogin();
  const search = useSearch({ from: '/login' });
  const redirectTo = search.redirect ?? '/';

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError]       = useState('');

  // Derive OAuth error directly from URL params — no effect needed
  const oauthError = search.error
    ? (OAUTH_ERRORS[search.error] ?? 'Sign-in failed. Please try again.') +
      (search.error === 'account_not_found' && search.email ? ` (${search.email})` : '')
    : '';

  const errorMsg = formError || oauthError;

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: loginSchema },
    onSubmit: async ({ value }) => {
      setFormError('');
      try {
        await login.mutateAsync({ ...value, redirectTo });
      } catch (e: unknown) {
        setFormError(e instanceof Error ? e.message : 'Invalid email or password. Please try again.');
      }
    },
  });

  const handleGoogleLogin = () => {
    // Navigate to backend which redirects to Google OAuth consent screen.
    // The backend callback will return to /auth/callback?token=…
    window.location.href = '/api/auth/google';
  };

  return (
    <div className="min-h-screen flex">
      {/* Left branding panel */}
      <div
        className="hidden lg:flex lg:w-[45%] flex-col justify-between p-12"
        style={{ background: 'linear-gradient(160deg, #162839 0%, #1e3a52 60%, #293e53 100%)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-md flex items-center justify-center overflow-hidden"
            style={{ background: '#fed488' }}
          >
            <img
              src="/icons.svg"
              alt="EasyConnect"
              className="w-full h-full object-contain p-1"
            />
          </div>
          <div>
            <div className="text-white font-bold text-base leading-none" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Asset Ledger
            </div>
            <div className="text-white/50 text-xs mt-0.5">Grand Richmond Hotel</div>
          </div>
        </div>

        <div>
          <h1
            className="text-4xl font-extrabold text-white leading-tight mb-4"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Precision Asset<br />Management
          </h1>
          <p className="text-white/60 text-base mb-10 leading-relaxed">
            Track every piece of equipment across your property — warranty, maintenance, and status in one place.
          </p>
          <ul className="space-y-4">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-3 text-white/80 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: '#fed488' }} />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-white/40 text-[10px] uppercase tracking-widest">Powered by</span>
            <img
              src="/logoeasy.png"
              alt="EasyConnect Equipment"
              className="h-6 w-auto object-contain opacity-90"
            />
          </div>
          <p className="text-white/30 text-xs">
            © {new Date().getFullYear()} Asset Ledger · Grand Richmond Hotel
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-sm">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div
              className="w-9 h-9 rounded-md flex items-center justify-center overflow-hidden"
              style={{ background: '#162839' }}
            >
              <img
                src="/icons.svg"
                alt="EasyConnect"
                className="w-full h-full object-contain p-1 invert"
              />
            </div>
            <div>
              <div className="font-bold text-foreground" style={{ fontFamily: 'Manrope, sans-serif' }}>Asset Ledger</div>
              <div className="text-xs text-muted-foreground">Grand Richmond Hotel</div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Sign in
            </h2>
            <p className="text-muted-foreground text-sm mt-1">Access the equipment management system</p>
          </div>

          <div className="space-y-4">
            {/* Google sign-in */}
            <Button
              variant="outline"
              size="lg"
              className="w-full gap-3 h-11"
              onClick={handleGoogleLogin}
              disabled={login.isPending}
            >
              {/* Google "G" logo — inlined SVG, no extra dependency */}
              <svg width="18" height="18" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.15 0 5.64 1.09 7.55 2.87l5.6-5.6C33.73 3.52 29.2 1.5 24 1.5 14.82 1.5 7.07 7.16 3.9 15.1l6.56 5.1C12.07 14 17.57 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.14-3.13-.4-4.6H24v8.7h12.42c-.54 2.9-2.18 5.36-4.64 7.03l7.1 5.53C43.1 37.17 46.1 31.3 46.1 24.5z"/>
                <path fill="#FBBC05" d="M10.46 28.42A14.58 14.58 0 0 1 9.5 24c0-1.54.27-3.03.75-4.42L3.69 14.5A22.5 22.5 0 0 0 1.5 24c0 3.57.83 6.95 2.3 9.95l6.66-5.53z"/>
                <path fill="#34A853" d="M24 46.5c5.28 0 9.72-1.75 12.96-4.76l-7.1-5.53c-1.8 1.2-4.1 1.9-5.86 1.9-6.43 0-11.93-4.5-13.54-10.7l-6.56 5.1C7.07 40.84 14.82 46.5 24 46.5z"/>
              </svg>
              <span className="font-medium text-sm">Continue with Google</span>
            </Button>

            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-muted-foreground text-xs">or sign in with email</span>
              <Separator className="flex-1" />
            </div>

            {/* Error banner — covers both form errors and OAuth redirect errors */}
            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{errorMsg}</p>
              </div>
            )}

            <form
              onSubmit={(e) => { e.preventDefault(); form.handleSubmit(); }}
              className="space-y-4"
            >
              <form.Field
                name="email"
                children={(field) => (
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => { field.handleChange(e.target.value); setFormError(''); }}
                      placeholder="admin@hotelguard.com"
                      className="h-10"
                    />
                    {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                      <p className="text-destructive text-xs">{typeof field.state.meta.errors[0] === 'string' ? field.state.meta.errors[0] : (field.state.meta.errors[0] as { message?: string })?.message ?? 'Invalid value'}</p>
                    )}
                  </div>
                )}
              />

              <form.Field
                name="password"
                children={(field) => (
                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => { field.handleChange(e.target.value); setFormError(''); }}
                        placeholder="••••••••"
                        className="h-10 pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-10 w-10 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                    {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                      <p className="text-destructive text-xs">{typeof field.state.meta.errors[0] === 'string' ? field.state.meta.errors[0] : (field.state.meta.errors[0] as { message?: string })?.message ?? 'Invalid value'}</p>
                    )}
                  </div>
                )}
              />

              <Button
                type="submit"
                className="w-full h-10 font-semibold"
                style={{ background: '#162839' }}
                disabled={login.isPending}
              >
                {login.isPending ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>

            <p className="text-center text-xs text-muted-foreground pt-1">
              Default credentials: <span className="font-mono">admin@hotelguard.com</span> / <span className="font-mono">admin123</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
