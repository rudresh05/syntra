import { NextRequest, NextResponse } from 'next/server';
import { getGitHubDestination, GitHubConnectionWriteError, GitHubEncryptionKeyError, saveGitHubConnection } from '@/lib/github-credentials';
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

  if (!state || state !== req.cookies.get('syntra_oauth_state')?.value) {
    return errorRedirect('GitHub authorization expired. Start again in Syntra.');
  }

  if (searchParams.get('error') === 'access_denied') {
    return errorRedirect('GitHub access was canceled. Select Continue with GitHub to try again.');
  }
  if (!code) return errorRedirect('GitHub did not return an authorization code. Start again in Syntra.');
  if (!CLIENT_ID || !CLIENT_SECRET) {
    return errorRedirect('The Syntra deployment is missing its GitHub OAuth configuration.');
  }

  let step: 'exchange' | 'identity' | 'database' | 'session' | 'credential' = 'exchange';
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

    if (tokenData.error === 'incorrect_client_credentials') {
      return errorRedirect('GitHub rejected the deployed Client ID or Client Secret.');
    }
    if (tokenData.error === 'redirect_uri_mismatch') {
      return errorRedirect('The GitHub OAuth callback URL does not match this Syntra deployment.');
    }
    if (!tokenRes.ok || tokenData.error || typeof tokenData.access_token !== 'string' || !tokenData.access_token) {
      return errorRedirect('GitHub rejected the authorization code. Start again in Syntra.');
    }

    const accessToken = tokenData.access_token;

    step = 'identity';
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
    step = 'database';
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

    step = 'session';
    const jwtToken = signSession(userSession, accountId);
    step = 'credential';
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
  } catch (error) {
    if (error instanceof GitHubEncryptionKeyError) {
      console.error('GitHub OAuth callback failed: invalid server encryption key.');
      return errorRedirect('GitHub authorized Syntra, but Syntra could not encrypt the credential. Set GITHUB_TOKEN_ENCRYPTION_KEY in the Production environment and redeploy.');
    }
    if (error instanceof GitHubConnectionWriteError) {
      console.error('GitHub OAuth credential write failed. Supabase code:', error.databaseCode);
      return errorRedirect('GitHub authorized Syntra, but Supabase rejected the credential write (code ' + error.databaseCode + ').');
    }

    const failures = {
      exchange: 'Could not complete the GitHub token exchange. Try signing in again.',
      identity: 'Could not verify the GitHub account. Try signing in again.',
      database: 'GitHub authorized Syntra, but the deployment cannot read the Supabase connection table.',
      session: 'GitHub authorized Syntra, but the deployment could not create a session. Check JWT_SECRET.',
      credential: 'GitHub authorized Syntra, but the deployment could not save the encrypted connection. Check the encryption key and Supabase permissions.',
    };
    console.error('GitHub OAuth callback failed at step:', step);
    return errorRedirect(failures[step]);
  }
}
