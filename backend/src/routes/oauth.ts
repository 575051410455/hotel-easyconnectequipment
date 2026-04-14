import { Hono } from 'hono';
import { SignJWT } from 'jose';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';

const GOOGLE_CLIENT_ID     = process.env.GOOGLE_CLIENT_ID ?? '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? '';
const FRONTEND_URL         = process.env.FRONTEND_URL ?? 'http://localhost:5173';
const BACKEND_URL          = process.env.BACKEND_URL  ?? 'http://localhost:3000';

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret');

export const googleAuthRoutes = new Hono();

// GET /api/auth/google
// Redirects the browser to Google's OAuth consent screen.
googleAuthRoutes.get('/', (c) => {
  if (!GOOGLE_CLIENT_ID) {
    return c.json({ error: 'Google OAuth is not configured on this server.' }, 503);
  }

  const params = new URLSearchParams({
    client_id:     GOOGLE_CLIENT_ID,
    redirect_uri:  `${BACKEND_URL}/api/auth/google/callback`,
    response_type: 'code',
    scope:         'openid email profile',
    access_type:   'offline',
    prompt:        'select_account',
  });

  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

// GET /api/auth/google/callback
// Google redirects here after consent. Exchanges code → access_token → user info,
// then looks up the matching account in the DB and issues a JWT.
googleAuthRoutes.get('/callback', async (c) => {
  const code  = c.req.query('code');
  const error = c.req.query('error');

  if (error || !code) {
    return c.redirect(`${FRONTEND_URL}/login?error=oauth_cancelled`);
  }

  try {
    // ── 1. Exchange authorization code for tokens ─────────────────────────────
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri:  `${BACKEND_URL}/api/auth/google/callback`,
        grant_type:    'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      console.error('Google token exchange failed:', await tokenRes.text());
      return c.redirect(`${FRONTEND_URL}/login?error=oauth_token`);
    }

    const { access_token } = await tokenRes.json() as { access_token: string };

    // ── 2. Fetch Google profile ───────────────────────────────────────────────
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!profileRes.ok) {
      return c.redirect(`${FRONTEND_URL}/login?error=oauth_userinfo`);
    }

    const profile = await profileRes.json() as {
      sub: string;
      email: string;
      name: string;
      email_verified: boolean;
    };

    if (!profile.email_verified) {
      return c.redirect(`${FRONTEND_URL}/login?error=email_not_verified`);
    }

    // ── 3. Look up existing user by email ────────────────────────────────────
    // All hotel staff accounts are pre-created by administrators.
    // Google sign-in only works if the Google account email matches an existing account.
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, profile.email))
      .limit(1);

    if (!user) {
      return c.redirect(`${FRONTEND_URL}/login?error=account_not_found&email=${encodeURIComponent(profile.email)}`);
    }

    // ── 4. Issue JWT (same format as email/password login) ────────────────────
    const token = await new SignJWT({ sub: String(user.id), role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('24h')
      .sign(secret);

    return c.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`);
  } catch (e) {
    console.error('Google OAuth error:', e);
    return c.redirect(`${FRONTEND_URL}/login?error=oauth_error`);
  }
});
