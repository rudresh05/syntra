'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowUpRight, GitBranch, Github, X } from 'lucide-react';
import { API_ENDPOINTS } from '@/config/api';
import type { GitHubConfig } from '@/types/dsa';

interface GitHubSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnect: () => void;
  config: GitHubConfig;
  onSaveConfig: (config: GitHubConfig) => void;
}

const inputClass = 'mt-2 w-full rounded-xl border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-400/60 disabled:opacity-60';

export function GitHubSettingsModal({ isOpen, onClose, onConnect, config, onSaveConfig }: GitHubSettingsModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [owner, setOwner] = useState('');
  const [repo, setRepo] = useState('');
  const [branch, setBranch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [needsReconnect, setNeedsReconnect] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!isOpen) {
      element.close();
      return;
    }

    if (!element.open) element.showModal();
    setOwner(config.username);
    setRepo(config.repo);
    setBranch(config.branch || 'main');
    setError('');
    setNeedsReconnect(false);
  }, [isOpen, config.username, config.repo, config.branch]);

  const connected = config.isConfigured && !needsReconnect;
  const destination = config.username + '/' + config.repo;
  const repoUrl = 'https://github.com/' + encodeURIComponent(config.username) + '/' + encodeURIComponent(config.repo);

  async function saveDestination(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const next = { username: owner.trim(), repo: repo.trim(), branch: branch.trim() || 'main', isConfigured: true };
    try {
      const response = await fetch(API_ENDPOINTS.GITHUB_SYNC, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner: next.username, repo: next.repo, branch: next.branch }),
      });
      if (response.status === 401) {
        setNeedsReconnect(true);
        return;
      }
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || 'Could not save the sync destination.');
      }
      onSaveConfig(next);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the sync destination.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="github-sync-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <header className="relative border-b border-white/[0.08] bg-gradient-to-br from-emerald-500/15 to-transparent p-6 pr-14 sm:p-7 sm:pr-16">
        <button type="button" aria-label="Close GitHub sync settings" onClick={onClose} disabled={saving} className="absolute right-4 top-4 rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-50">
          <X className="h-5 w-5" />
        </button>
        <Github aria-hidden="true" className="mb-4 h-7 w-7 text-emerald-300" />
        <h2 id="github-sync-title" className="text-2xl font-bold tracking-tight">GitHub sync</h2>
        <p className="mt-1 text-sm text-zinc-300">Send accepted LeetCode solutions to your GitHub repository.</p>
      </header>

      <div className="space-y-5 p-6 sm:p-7">
        <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
          <p className={connected ? 'text-sm font-semibold text-emerald-300' : 'text-sm font-semibold text-amber-200'}>
            <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-current" />
            {connected ? 'GitHub connected' : needsReconnect ? 'Reconnect required' : 'GitHub disconnected'}
          </p>
          {connected ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <a href={repoUrl} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-zinc-100 hover:text-emerald-300">
                <span className="break-all">{destination}</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </a>
              <span className="inline-flex items-center gap-1.5 break-all rounded-md bg-white/10 px-2 py-1 font-mono text-xs text-zinc-300">
                <GitBranch aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{config.branch}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">Authorize Syntra on GitHub to choose a sync destination.</p>
          )}
        </div>

        {connected ? (
          <form onSubmit={saveDestination} className="space-y-4">
            <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-zinc-300">
                Repository owner
                <input className={inputClass} value={owner} onChange={(event) => setOwner(event.target.value)} placeholder="User or organization" required />
              </label>
              <label className="text-sm font-medium text-zinc-300">
                Repository name
                <input className={inputClass} value={repo} onChange={(event) => setRepo(event.target.value)} placeholder="leetcode-dsa-solutions" required />
              </label>
              <label className="text-sm font-medium text-zinc-300 sm:col-span-2">
                Branch
                <input className={inputClass} value={branch} onChange={(event) => setBranch(event.target.value)} placeholder="main" />
              </label>
            </fieldset>
            {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-200"><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
            <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-300 disabled:opacity-60">
              {saving ? 'Checking repository...' : 'Save sync destination'}
            </button>
          </form>
        ) : (
          <button type="button" onClick={onConnect} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-300">
            <Github aria-hidden="true" className="h-4 w-4" />
            Continue with GitHub
          </button>
        )}
      </div>
    </dialog>
  );
}
