'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, ChevronDown, Command, Github } from 'lucide-react';
import { API_ENDPOINTS } from '@/config/api';
import { practiceDay } from '@/lib/practice-activity';
import type { GitHubConfig, Problem } from '@/types/dsa';

interface Props {
  problems: Problem[];
  days: Record<string, number>;
  currentStreak: number;
  name: string;
  username: string;
  avatarUrl?: string;
  config: GitHubConfig;
  pushingId: string | null;
  onOpenSync: () => void;
  onOpenCommandPalette: () => void;
}

type CommitActivity = { status: 'loading' | 'error' } | { status: 'ready'; days: Record<string, number> };

const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

export function DashboardStats({ problems, days, currentStreak, name, username, avatarUrl, config, pushingId, onOpenSync, onOpenCommandPalette }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [source, setSource] = useState<'practice' | 'github'>('practice');
  const [period, setPeriod] = useState(28);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const [request, setRequest] = useState(0);
  const [commits, setCommits] = useState<CommitActivity>({ status: 'loading' });
  const { isConfigured, username: owner, repo, branch } = config;

  useEffect(() => {
    if (!expanded || source !== 'github' || !isConfigured || pushingId !== null) return;
    const controller = new AbortController();
    setCommits({ status: 'loading' });
    (async () => {
      try {
        const response = await fetch(API_ENDPOINTS.GITHUB_COMMITS, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error('GitHub activity unavailable.');
        if (!controller.signal.aborted) setCommits({ status: 'ready', days: data.commitsByDate });
      } catch {
        if (!controller.signal.aborted) setCommits({ status: 'error' });
      }
    })();
    return () => controller.abort();
  }, [expanded, source, isConfigured, owner, repo, branch, request, pushingId]);

  const solved = problems.filter(problem => problem.solved).length;
  const revision = problems.filter(problem => problem.needsRevision).length;
  const progress = problems.length ? Math.round(solved / problems.length * 100) : 0;
  const today = new Date();
  const activeDays = source === 'practice' ? days : commits.status === 'ready' ? commits.days : {};
  const units = source === 'practice' ? 'solved' : 'commits';
  const calendar = Array.from({ length: period }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - period + index + 1);
    const key = practiceDay(date);
    return { key, date, count: activeDays[key] || 0 };
  });
  const selected = calendar.find(day => day.key === activeDay) || calendar[calendar.length - 1];
  const stats = [
    { label: 'Problems solved', value: solved, detail: solved + ' of ' + problems.length + ' tracked' },
    { label: 'Solved today', value: days[practiceDay(today)] || 0, detail: 'Practice activity' },
    { label: 'Current streak', value: currentStreak, detail: currentStreak === 1 ? 'consecutive day' : 'consecutive days' },
    { label: 'To review', value: revision, detail: 'Bookmarked problems' },
  ];

  return (
    <section aria-labelledby="practice-title" className="overflow-hidden rounded-3xl border border-white/10 bg-[#0c1420]">
      <div className="flex flex-wrap items-end justify-between gap-5 bg-gradient-to-br from-emerald-400/15 via-slate-900/40 to-transparent p-5 sm:p-7">
        <div className="flex min-w-0 items-center gap-3">
          {avatarUrl && <img src={avatarUrl} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl border border-white/15 object-cover" />}
          <div>
            <h1 id="practice-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Practice dashboard</h1>
            <p className="mt-1 break-all text-sm text-slate-300">{name || username}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onOpenCommandPalette} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/10"><Command className="h-4 w-4" /> Search</button>
          <button type="button" onClick={onOpenSync} className="inline-flex items-center gap-2 rounded-xl bg-emerald-300 px-3 py-2 text-sm font-semibold text-emerald-950 hover:bg-emerald-200"><Github className="h-4 w-4" /> {isConfigured ? 'GitHub sync' : 'Connect GitHub'} <ArrowUpRight className="h-4 w-4" /></button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px border-y border-white/10 bg-white/10 sm:grid-cols-4">
        {stats.map(stat => (
          <div key={stat.label} className="bg-[#0c1420] px-5 py-4 sm:px-7">
            <dt className="text-xs font-medium text-slate-300">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-white">{stat.value}</dd>
            <dd className="mt-1 text-xs text-slate-400">{stat.detail}</dd>
            {stat.label === 'Problems solved' && <progress aria-label="Share of tracked problems solved" className="mt-2 h-1.5 w-full accent-emerald-400" value={progress} max={100} />}
          </div>
        ))}
      </dl>

      <button type="button" aria-expanded={expanded} aria-controls="dashboard-activity" onClick={() => setExpanded(value => !value)} className="flex w-full items-center gap-2 px-5 py-4 text-left text-sm font-semibold text-slate-100 hover:bg-white/5 sm:px-7">
        <CalendarDays className="h-4 w-4 text-emerald-300" /> Activity
        <ChevronDown className={expanded ? 'ml-auto h-4 w-4 rotate-180' : 'ml-auto h-4 w-4'} />
      </button>

      <div id="dashboard-activity" hidden={!expanded} className="border-t border-white/10 px-5 py-4 sm:px-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Activity source" className="flex gap-1 rounded-lg bg-slate-950 p-1">
            {(['practice', 'github'] as const).map(mode => (
              <button key={mode} type="button" aria-pressed={source === mode} onClick={() => { setSource(mode); setActiveDay(null); }} className={source === mode ? 'rounded-md bg-slate-700 px-3 py-1.5 text-sm text-white' : 'rounded-md px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10'}>{mode === 'practice' ? 'Practice' : 'GitHub commits'}</button>
            ))}
          </div>
          <select aria-label="Activity date range" value={period} onChange={event => { setPeriod(Number(event.target.value)); setActiveDay(null); }} className="rounded-lg border border-white/15 bg-slate-950 px-2 py-1.5 text-sm text-slate-200">
            <option value={28}>4 weeks</option>
            <option value={84}>12 weeks</option>
          </select>
        </div>

        {source === 'github' && (!isConfigured || commits.status !== 'ready') ? (
          <div role="status" className="text-sm text-slate-300">
            {!isConfigured ? 'Connect GitHub to view branch activity.' : commits.status === 'loading' ? 'Loading recent GitHub commits...' : (
              <button type="button" className="text-amber-200 underline" onClick={() => setRequest(value => value + 1)}>Could not load commits. Retry</button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {calendar.slice(0, 7).map(day => <span key={day.key} className="text-center text-xs text-slate-400">{dayLabel.format(day.date)}</span>)}
              {calendar.map(({ key, date, count }) => (
                <button key={key} type="button" aria-pressed={selected.key === key} aria-label={dateLabel.format(date) + ', ' + count + ' ' + units} onClick={() => setActiveDay(key)} className={'h-5 rounded border border-white/10 hover:border-white sm:h-6 ' + (selected.key === key ? 'ring-1 ring-emerald-200 ' : '') + (count >= 3 ? 'bg-emerald-300' : count === 2 ? 'bg-emerald-500' : count === 1 ? 'bg-emerald-700' : 'bg-slate-800')} />
              ))}
            </div>
            <p role="status" className="mt-3 text-xs text-slate-300">{dateLabel.format(selected.date)} · {selected.count} {units}</p>
            {source === 'github' && <p className="mt-1 text-xs text-slate-400">Based on up to 100 recent commits on {branch}.</p>}
          </>
        )}
      </div>
    </section>
  );
}
