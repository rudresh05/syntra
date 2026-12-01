import { NextRequest, NextResponse } from 'next/server';
import { getGitHubDestination, saveGitHubConnection } from '@/lib/github-credentials';
import { setSession, signSession } from '@/lib/server-session';
import { EXTERNAL_SERVICES } from '@/config/api';

const CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const DEFAULT_REPO = EXTERNAL_SERVICES.DEFAULT_GITHUB_REPO;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const origin = req.nextUrl.origin;

  const state = searchParams.get('state');
  const errorRedirect = (message: string) => {
    const url = new URL('/', origin);
    url.searchParams.set('auth_error', message);
    const response = NextResponse.redirect(url);
    response.cookies.delete('syntra_oauth_state');
    return response;
  };

  if (!code || !state || state !== req.cookies.get('syntra_oauth_state')?.value) {
    return errorRedirect('GitHub authorization expired. Start again in Syntra.');
  }

  try {
    const tokenRes = await fetch(EXTERNAL_SERVICES.GITHUB_OAUTH_TOKEN_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: new URL('/api/auth/github-callback', origin).href,
      }),
    });

    const tokenData = await tokenRes.json();

    if (tokenData.error || !tokenData.access_token) {
      return errorRedirect('GitHub declined authorization.');
    }

    const accessToken = tokenData.access_token;

    const userRes = await fetch(EXTERNAL_SERVICES.GITHUB_USER_API_URL, {
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'Syntra-App',
      },
    });

    const ghUser = await userRes.json();
    if (!userRes.ok || !Number.isSafeInteger(ghUser.id) || typeof ghUser.login !== 'string') {
      return errorRedirect('Could not verify the GitHub account.');
    }

    const accountId = String(ghUser.id);
    const destination = await getGitHubDestination(accountId) || {
      github_owner: ghUser.login,
      github_repo: DEFAULT_REPO,
      github_branch: 'main',
    };

    const userSession = {
      id: 'gh_' + ghUser.id,
      username: ghUser.login,
      email: ghUser.email || `${ghUser.login}@users.noreply.github.com`,
      avatarUrl: ghUser.avatar_url,
      authProvider: 'github' as const,
      createdAt: new Date().toISOString(),
    };

    const jwtToken = signSession(userSession, accountId);
    await saveGitHubConnection(accountId, accessToken, destination);

    // Auto-save/upsert user profile into Supabase Database using server role
    try {
      const { supabaseServer } = await import('@/lib/supabase');
      await supabaseServer.from('profiles').upsert(
        {
          github_username: ghUser.login,
          github_repo: destination.github_repo,
          github_branch: destination.github_branch,
          avatar_url: ghUser.avatar_url,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'github_username' }
      );
    } catch (dbErr) {
      console.error('Supabase profile sync note:', dbErr);
    }

    // Clean server-side redirect with HttpOnly cookie (zero token leakage to frontend HTML/JS)
    const redirectUrl = new URL('/?auth_success=true', origin);
    const response = NextResponse.redirect(redirectUrl);

    setSession(response, jwtToken, req.nextUrl.protocol === 'https:');
    response.cookies.delete('syntra_oauth_state');

    return response;
  } catch {
    return errorRedirect('Could not save the GitHub connection. Check the Syntra server setup.');
  }
}
