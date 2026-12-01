import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { API_ENDPOINTS, EXTERNAL_SERVICES } from '@/config/api';

export async function GET(req: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID || '';
  const state = randomBytes(32).toString('base64url');
  const origin = req.nextUrl.origin;
  const redirectUri = `${origin}${API_ENDPOINTS.AUTH_GITHUB_CALLBACK}`;

  const authBaseUrl = EXTERNAL_SERVICES.GITHUB_OAUTH_AUTHORIZE_URL;
  const githubAuthUrl = `${authBaseUrl}?client_id=${clientId}&scope=user:email,repo&state=${state}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}`;

  const response = NextResponse.json({ url: githubAuthUrl, clientIdConfigured: Boolean(clientId) }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set('syntra_oauth_state', state, {
    httpOnly: true, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:', maxAge: 600, path: '/',
  });
  return response;
}
