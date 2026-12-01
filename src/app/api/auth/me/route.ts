import { NextRequest, NextResponse } from 'next/server';
import { readSession } from '@/lib/server-session';
import { getGitHubDestination } from '@/lib/github-credentials';

export async function GET(req: NextRequest) {
  const session = readSession(req);
  if (!session) {
    const response = NextResponse.json({ authenticated: false }, { status: 401 });
    if (req.cookies.has('syntra_session')) response.cookies.delete('syntra_session');
    return response;
  }

  const { githubAccountId, version, ...user } = session;
  try {
    const destination = githubAccountId ? await getGitHubDestination(githubAccountId) : null;
    return NextResponse.json({
      authenticated: true,
      user: {
        ...user,
        githubConnected: Boolean(destination),
        githubOwner: destination?.github_owner,
        githubRepo: destination?.github_repo,
        githubBranch: destination?.github_branch,
      },
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'GitHub connection storage is unavailable.' }, { status: 503 });
  }
}
