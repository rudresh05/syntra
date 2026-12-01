'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, GitBranch, GitCommitHorizontal, Github, Puzzle, RefreshCw } from 'lucide-react';
import { API_ENDPOINTS } from '@/config/api';
import type { GitHubConfig } from '@/types/dsa';

interface Commit {
  sha: string;
  message: string;
  date: string;
  url: string;
}

type Activity = { status: 'loading' } | { status: 'error' } | { status: 'ready'; commits: Commit[] };

interface Props {
  config: GitHubConfig;
  onConfigure: () => void;
  onShowGuide: () => void;
}

const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-60';
const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export function GitHubSyncPanel({ config, onConfigure, onShowGuide }: Props) {
  const [activity, setActivity] = useState<Activity>({ status: 'loading' });
  const [refresh, setRefresh] = useState(0);
  const repoUrl = 'https://github.com/' + encodeURIComponent(config.username) + '/' + encodeURIComponent(config.repo);

  useEffect(() => {
    if (!config.isConfigured) return;
    const controller = new AbortController();
    setActivity({ status: 'loading' });

    async function loadActivity() {
      try {
        const response = await fetch(API_ENDPOINTS.GITHUB_COMMITS, { cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !data.success || !Array.isArray(data.recentCommits)) {
          throw new Error('Could not load repository activity.');
        }
        if (!controller.signal.aborted) setActivity({ status: 'ready', commits: data.recentCommits });
      } catch {
        if (!controller.signal.aborted) setActivity({ status: 'error' });
      }
    }

    void loadActivity();
    return () => controller.abort();
  }, [config.isConfigured, config.username, config.repo, config.branch, refresh]);

  return (
    <section aria-labelledby="sync-center-title" className="mx-auto max-w-5xl space-y-5">
      <div className="overflow-hidden rounded-3xl border border-emerald-400/20 bg-slate-950">
        <div className="bg-gradient-to-br from-emerald-500/20 via-slate-950 to-slate-950 p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-2.5 text-emerald-300">
              <Github className="h-6 w-6" aria-hidden="true" />
            </div>
            <span className={config.isConfigured ? 'rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300' : 'rounded-full bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200'}>
              {config.isConfigured ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <h1 id="sync-center-title" className="text-3xl font-semibold tracking-tight text-white">GitHub sync</h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">Choose where Syntra sends accepted LeetCode submissions and see recent commits from that branch.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={onConfigure} className="rounded-xl bg-emerald-300 px-4 py-2.5 text-sm font-bold text-emerald-950 transition hover:bg-emerald-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              {config.isConfigured ? 'Edit destination' : 'Connect GitHub'}
            </button>
            <button type="button" onClick={onShowGuide} className={buttonClass}>
              <Puzzle className="h-4 w-4" aria-hidden="true" /> Extension setup
            </button>
          </div>
        </div>

        {config.isConfigured && (
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-6 py-4 sm:px-8">
            <a href={repoUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1.5 break-all text-sm font-semibold text-white hover:text-emerald-300">
              {config.username}/{config.repo}<ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
            <span className="inline-flex min-w-0 items-center gap-1.5 break-all rounded-md bg-white/5 px-2 py-1 font-mono text-xs text-slate-300">
              <GitBranch className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{config.branch}
            </span>
          </div>
        )}
      </div>

      <section aria-labelledby="repository-activity-title" className="rounded-2xl border border-white/10 bg-slate-950/80 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="repository-activity-title" className="text-lg font-semibold text-white">Repository activity</h2>
          {config.isConfigured && (
            <button type="button" onClick={() => setRefresh(value => value + 1)} disabled={activity.status === 'loading'} className={buttonClass}>
              <RefreshCw className={activity.status === 'loading' ? 'h-4 w-4 motion-safe:animate-spin' : 'h-4 w-4'} aria-hidden="true" /> Refresh
            </button>
          )}
        </div>
        <div aria-live="polite" aria-busy={config.isConfigured && activity.status === 'loading'}>
          {!config.isConfigured ? (
            <p className="text-sm text-slate-300">Connect GitHub to see commits from your sync branch.</p>
          ) : activity.status === 'loading' ? (
            <p className="text-sm text-slate-300">Loading recent commits...</p>
          ) : activity.status === 'error' ? (
            <p className="text-sm text-amber-200">Could not load commits. Refresh or check the repository and branch in settings.</p>
          ) : activity.commits.length === 0 ? (
            <p className="text-sm text-slate-300">This branch has no recent commits.</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {activity.commits.map((commit) => {
                const date = new Date(commit.date);
                return (
                  <li key={commit.url || commit.sha} className="flex items-start gap-3 py-3">
                    <GitCommitHorizontal className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      {commit.url.startsWith('https://github.com/') ? (
                        <a href={commit.url} target="_blank" rel="noreferrer" className="break-words text-sm font-medium text-white hover:text-emerald-300">{commit.message}</a>
                      ) : <p className="break-words text-sm font-medium text-white">{commit.message}</p>}
                      <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-slate-400">
                        <code>{commit.sha}</code>
                        {Number.isFinite(date.getTime()) && <time dateTime={commit.date}>{dateFormat.format(date)}</time>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </section>
  );
}
