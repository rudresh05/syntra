'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown, Code2, ExternalLink, Flame, Github, Layers, LogOut,
  Plus, Puzzle, Search, Settings, Sparkles, User,
} from 'lucide-react';
import type { UserSession } from '@/lib/auth-cookies';
import type { GitHubConfig } from '@/types/dsa';

const sections = [
  { id: 'problems', label: 'Problems', icon: Code2 },
  { id: 'sheets', label: 'Roadmaps', icon: Layers },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'extension', label: 'GitHub Sync', icon: Github },
] as const;

type Section = (typeof sections)[number]['id'];

interface NavbarProps {
  activeTab: Section;
  setActiveTab: (tab: Section) => void;
  githubConfig: GitHubConfig;
  user: UserSession | null;
  leetcodeUsername?: string;
  onOpenGitHubModal: () => void;
  onOpenExtensionModal: () => void;
  onOpenAddModal: () => void;
  onOpenAuthModal: () => void;
  onOpenLeetCodeModal: () => void;
  onOpenCommandPalette?: () => void;
  onLogout: () => void;
  currentStreak: number;
}

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300';
const menuItem = 'flex w-full min-w-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-slate-200 hover:bg-white/10 ' + focus;

function Avatar({ user }: { user: UserSession }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const initials = (user.name || user.username).trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  return (
    <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-emerald-300/20 bg-emerald-300/10 text-xs font-semibold text-emerald-200">
      {user.avatarUrl && failedUrl !== user.avatarUrl ? (
        <img src={user.avatarUrl} alt="" onError={() => setFailedUrl(user.avatarUrl)} className="h-full w-full object-cover" />
      ) : initials || <User className="h-4 w-4" />}
    </span>
  );
}

export function Navbar({
  activeTab, setActiveTab, githubConfig, user, leetcodeUsername, onOpenGitHubModal,
  onOpenExtensionModal, onOpenAddModal, onOpenAuthModal, onOpenLeetCodeModal,
  onOpenCommandPalette, onLogout, currentStreak,
}: NavbarProps) {
  const [open, setOpen] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const connected = githubConfig.isConfigured;

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !account.current?.contains(event.target)) setOpen(false);
    }
    function dismissWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      accountButton.current?.focus();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissWithEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissWithEscape);
    };
  }, [open]);

  function navigate(tab: Section) {
    setOpen(false);
    setActiveTab(tab);
  }

  function accountAction(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080e18]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:gap-5 lg:px-8">
          <button type="button" aria-label="Syntra home" onClick={() => navigate('problems')} className={'inline-flex shrink-0 items-center gap-2.5 rounded-lg ' + focus}>
            <img src="/logo.png" alt="" width={34} height={34} className="h-[34px] w-[34px] rounded-[10px] border border-emerald-300/20 object-cover" />
            <span className="text-lg font-semibold tracking-tight text-white">Syntra</span>
          </button>

          <nav aria-label="Main navigation" className="hidden h-full items-stretch gap-1 lg:flex">
            {sections.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-current={activeTab === id ? 'page' : undefined} onClick={() => navigate(id)} className={'inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-2.5 text-sm font-medium transition-colors xl:px-3.5 ' + focus + ' ' + (activeTab === id ? 'border-emerald-300 text-emerald-200' : 'border-transparent text-slate-300 hover:border-slate-500 hover:text-white')}>
                <Icon className="h-4 w-4" aria-hidden="true" /> {label}
              </button>
            ))}
          </nav>

          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
            <button type="button" onClick={onOpenGitHubModal} aria-label={connected ? 'GitHub connected. Open sync settings' : 'Connect GitHub'} title={connected ? githubConfig.username + '/' + githubConfig.repo : 'Connect GitHub'} className={'hidden items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold hover:bg-white/10 sm:inline-flex ' + focus + ' ' + (connected ? 'text-emerald-200' : 'text-amber-200')}>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              {connected ? 'Connected' : 'Connect GitHub'}
            </button>
            {currentStreak > 0 && (
              <span title="Current practice streak" aria-label={currentStreak + '-day practice streak'} className="hidden items-center gap-1 whitespace-nowrap text-xs tabular-nums text-amber-200 xl:inline-flex">
                <Flame className="h-4 w-4" aria-hidden="true" />{currentStreak}d
              </span>
            )}
            {onOpenCommandPalette && (
              <button type="button" onClick={onOpenCommandPalette} aria-label="Search, Control or Command K" title="Search (Ctrl or Command + K)" className={'grid h-9 w-9 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white ' + focus}>
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={onOpenAddModal} aria-label="Add problem" className={'inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-300 px-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-200 sm:px-3 ' + focus}>
              <Plus className="h-4 w-4" aria-hidden="true" /> <span className="hidden xl:inline">Add problem</span>
            </button>

            {user ? (
              <div className="relative" ref={account}>
                <button type="button" ref={accountButton} aria-label="Account options" aria-expanded={open} aria-controls="syntra-account-panel" onClick={() => setOpen(value => !value)} className={'flex h-10 items-center gap-1.5 rounded-lg px-1 hover:bg-white/10 sm:px-2 ' + focus}>
                  <Avatar user={user} />
                  <ChevronDown aria-hidden="true" className={'h-3.5 w-3.5 text-slate-400 transition-transform ' + (open ? 'rotate-180' : '')} />
                </button>
                <div id="syntra-account-panel" hidden={!open} className="absolute right-0 top-full mt-2 w-[calc(100vw-1.5rem)] max-w-72 rounded-2xl border border-white/15 bg-[#101826] p-2 shadow-2xl">
                  <div className="mb-1 flex items-center gap-3 border-b border-white/10 px-3 py-3">
                    <Avatar user={user} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{user.name || user.username}</p>
                      {user.name && <p className="truncate text-xs text-slate-400">@{user.username}</p>}
                    </div>
                  </div>
                  <button type="button" onClick={() => navigate('profile')} className={menuItem}><User className="h-4 w-4 shrink-0" aria-hidden="true" /> Profile</button>
                  {user.authProvider === 'github' && (
                    <a href={'https://github.com/' + encodeURIComponent(user.username)} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className={menuItem}><ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" /> GitHub profile</a>
                  )}
                  <button type="button" onClick={() => accountAction(onOpenLeetCodeModal)} className={menuItem}>
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" /> LeetCode account
                    {leetcodeUsername && <span className="ml-auto truncate text-xs text-slate-400">@{leetcodeUsername}</span>}
                  </button>
                  <button type="button" onClick={() => accountAction(onOpenGitHubModal)} className={menuItem}><Settings className="h-4 w-4 shrink-0" aria-hidden="true" /> {connected ? 'GitHub settings' : 'Connect GitHub'}</button>
                  <button type="button" onClick={() => accountAction(onOpenExtensionModal)} className={menuItem}><Puzzle className="h-4 w-4 shrink-0" aria-hidden="true" /> Extension guide</button>
                  <div className="mt-1 border-t border-white/10 pt-1">
                    <button type="button" onClick={() => accountAction(onLogout)} className={menuItem + ' text-rose-300'}><LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> Sign out</button>
                  </div>
                </div>
              </div>
            ) : <button type="button" onClick={onOpenAuthModal} className={'rounded-lg px-2 py-2 text-sm font-semibold text-white hover:bg-white/10 ' + focus}>Sign in</button>}
          </div>
        </div>
      </header>

      <nav aria-label="Mobile navigation" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#080e18]/95 px-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {sections.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-current={activeTab === id ? 'page' : undefined} onClick={() => navigate(id)} className={'flex min-w-0 flex-col items-center justify-center gap-0.5 border-t-2 py-2 text-[11px] font-medium ' + focus + ' ' + (activeTab === id ? 'border-emerald-300 text-emerald-200' : 'border-transparent text-slate-300 hover:text-white')}>
              <Icon className="h-[19px] w-[19px]" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
