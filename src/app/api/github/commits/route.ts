import { NextRequest, NextResponse } from 'next/server';
import { readSession } from '@/lib/server-session';
import { getGitHubConnection } from '@/lib/github-credentials';
import { EXTERNAL_SERVICES } from '@/config/api';

const GITHUB_API_URL = EXTERNAL_SERVICES.GITHUB_API_URL;

export async function GET(req: NextRequest) {
  try {
    const session = readSession(req);
    const connection = session?.githubAccountId ? await getGitHubConnection(session.githubAccountId) : null;
    if (!connection) {
      return NextResponse.json(
        {
          success: false,
          reason: 'not_authenticated',
          commitsByDate: {},
          totalCommits: 0,
        },
        { status: 200 }
      );
    }

    const query = new URLSearchParams({ per_page: '100', sha: connection.github_branch });
    const response = await fetch(
      `${GITHUB_API_URL}/repos/${connection.github_owner}/${connection.github_repo}/commits?${query}`,
      {
        headers: {
          Authorization: `Bearer ${connection.token}`,
          Accept: 'application/vnd.github.v3+json',
          'User-Agent': 'Syntra-App',
        },
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        reason: response.status === 404 ? 'repo_not_found' : 'github_api_error',
        commitsByDate: {},
        totalCommits: 0,
      });
    }

    const commitsData = await response.json();
    if (!Array.isArray(commitsData)) {
      return NextResponse.json({
        success: false,
        reason: 'invalid_response',
        commitsByDate: {},
        totalCommits: 0,
      });
    }

    const commitsByDate: Record<string, number> = {};
    const recentCommits: Array<{
      sha: string;
      message: string;
      date: string;
      url: string;
    }> = [];

    commitsData.forEach((c: any) => {
      const dateStr = c.commit?.author?.date || c.commit?.committer?.date;
      if (dateStr) {
        const dayKey = dateStr.split('T')[0]; // YYYY-MM-DD
        commitsByDate[dayKey] = (commitsByDate[dayKey] || 0) + 1;
      }
      if (recentCommits.length < 5) {
        recentCommits.push({
          sha: c.sha ? c.sha.substring(0, 7) : '',
          message: c.commit?.message?.split('\n')[0] || 'Solution commit',
          date: dateStr || '',
          url: c.html_url || '',
        });
      }
    });

    return NextResponse.json({
      success: true,
      commitsByDate,
      totalCommits: commitsData.length,
      recentCommits,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Could not load GitHub commits.',
        commitsByDate: {},
        totalCommits: 0,
      },
      { status: 500 }
    );
  }
}
