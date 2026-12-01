import { NextRequest, NextResponse } from 'next/server';
import { readSession } from '@/lib/server-session';
import { getGitHubConnection, updateGitHubDestination } from '@/lib/github-credentials';
import { pushProblemToGitHub } from '@/lib/github';
import { supabaseServer } from '@/lib/supabase';
import { EXTERNAL_SERVICES } from '@/config/api';

export async function PATCH(req: NextRequest) {
  const session = readSession(req);
  if (!session?.githubAccountId) {
    return NextResponse.json({ error: 'Sign in with GitHub to set a sync destination.' }, { status: 401 });
  }

  try {
    const { owner, repo, branch } = await req.json();
    if (typeof owner !== 'string' || !/^[a-zA-Z0-9-]+$/.test(owner) ||
        typeof repo !== 'string' || !/^[a-zA-Z0-9_.-]+$/.test(repo) || /^\.{1,2}$/.test(repo) ||
        typeof branch !== 'string' || !branch.trim()) {
      return NextResponse.json({ error: 'Enter a valid GitHub owner, repository, and branch.' }, { status: 400 });
    }

    const connection = await getGitHubConnection(session.githubAccountId);
    if (!connection) return NextResponse.json({ error: 'Reconnect GitHub to continue.' }, { status: 401 });

    const reference = new URLSearchParams({ sha: branch, per_page: '1' });
    const check = await fetch(EXTERNAL_SERVICES.GITHUB_API_URL + '/repos/' + owner + '/' + repo + '/commits?' + reference, {
      headers: { Authorization: 'Bearer ' + connection.token },
      cache: 'no-store',
      redirect: 'error',
    });
    if (!check.ok) {
      return NextResponse.json({ error: 'Could not access that repository and branch through GitHub.' }, { status: 422 });
    }

    await updateGitHubDestination(session.githubAccountId, { github_owner: owner, github_repo: repo, github_branch: branch });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Could not save the GitHub destination.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = readSession(req);
    if (!session?.githubAccountId) {
      return NextResponse.json({ error: 'Sign in to Syntra with GitHub to sync solutions.' }, { status: 401 });
    }
    if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      return NextResponse.json({ error: 'Expected application/json.' }, { status: 415 });
    }
    const body = await req.json();

    const {
      problemNumber,
      problemTitle,
      problemSlug,
      difficulty,
      topics,
      code,
      language,
      runtime,
      memory,
      description,
    } = body;

    if (typeof problemTitle !== 'string' || !problemTitle.trim() || typeof code !== 'string' || !code.trim() || !language) {
      return NextResponse.json(
        { error: 'Problem title, code, and language are required' },
        { status: 400 }
      );
    }

    const connection = await getGitHubConnection(session.githubAccountId);
    if (!connection) {
      return NextResponse.json({ error: 'Reconnect GitHub to sync solutions.' }, { status: 401 });
    }

    const resolvedSlug = problemSlug || problemTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (typeof resolvedSlug !== 'string' || !/^[a-z0-9-]+$/.test(resolvedSlug)) {
      return NextResponse.json({ error: 'Invalid problem slug.' }, { status: 400 });
    }

    const result = await pushProblemToGitHub({
      token: connection.token,
      owner: connection.github_owner,
      repo: connection.github_repo,
      branch: connection.github_branch,
      problemNumber: Number(problemNumber) || 0,
      problemTitle,
      problemSlug: resolvedSlug,
      difficulty: difficulty || 'Medium',
      topics: topics || [],
      code,
      language,
      runtime,
      memory,
      description,
    });

    // Auto-record problem submission into Supabase Database via server role
    try {
      const { data: profile } = await supabaseServer
        .from('profiles')
        .select('id')
        .eq('github_username', session.username)
        .single();

      if (profile?.id) {
        await supabaseServer.from('problem_submissions').upsert(
          {
            user_id: profile.id,
            problem_number: Number(problemNumber) || 0,
            title: problemTitle,
            title_slug: resolvedSlug,
            difficulty: difficulty || 'Medium',
            topics: topics || [],
            code,
            language,
            runtime,
            memory,
            notes: description,
            github_url: result.githubUrl,
            solved_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,title_slug' }
        );
      }
    } catch (subErr) {
      console.error('Supabase submission save error:', subErr);
    }

    return NextResponse.json({
      success: true,
      alreadyPushed: result.alreadyPushed,
      githubUrl: result.githubUrl,
    });
  } catch {
    console.error('GitHub solution sync failed.');
    return NextResponse.json(
      { error: 'Failed to push to GitHub. Check your connection and repository permissions.' },
      { status: 500 }
    );
  }
}
