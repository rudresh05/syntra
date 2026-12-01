'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Circle, ExternalLink, Layers, Search } from 'lucide-react';
import { INITIAL_PROBLEMS, ROADMAP_SHEETS } from '@/data/sheetsData';
import { getLeetCodeProblemUrl } from '@/config/api';
import type { Problem } from '@/types/dsa';

interface RoadmapSheetViewProps {
  problems: Problem[];
  onToggleSolved: (id: string) => void;
  onOpenDetail: (problem: Problem) => void;
}

const savedTopics = new Map(INITIAL_PROBLEMS.map(problem => [problem.titleSlug, problem.roadmapTopic]));
const difficultyClass = {
  Easy: 'bg-emerald-400/10 text-emerald-300',
  Medium: 'bg-amber-400/10 text-amber-200',
  Hard: 'bg-rose-400/10 text-rose-300',
};

function Progress({ label, solved, total }: { label: string; solved: number; total: number }) {
  const percent = total ? Math.round(solved / total * 100) : 0;
  return (
    <div>
      <p className="mb-2 text-sm text-slate-300">{label} <span className="font-semibold text-white">{solved} / {total}</span></p>
      <div role="progressbar" aria-label={label} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-slate-700">
        <div className="h-full rounded-full bg-emerald-300 transition-[width]" style={{ width: percent + '%' }} />
      </div>
    </div>
  );
}

export function RoadmapSheetView({ problems, onToggleSolved, onOpenDetail }: RoadmapSheetViewProps) {
  const [sheet, setSheet] = useState('Blind 75');
  const [query, setQuery] = useState('');
  const [remainingOnly, setRemainingOnly] = useState(false);
  const [openTopic, setOpenTopic] = useState<string | null>(null);

  const sheetProblems = problems.filter(problem => sheet === 'all' || problem.sheetName === sheet);
  const solved = sheetProblems.filter(problem => problem.solved).length;
  const next = sheetProblems.find(problem => !problem.solved);
  const search = query.trim().toLowerCase();
  const groups = new Map<string, { all: Problem[]; visible: Problem[] }>();
  for (const problem of sheetProblems) {
    const topic = problem.roadmapTopic || savedTopics.get(problem.titleSlug) || problem.topics[0] || 'Other problems';
    const group = groups.get(topic) || { all: [], visible: [] };
    group.all.push(problem);
    if ((!remainingOnly || !problem.solved) &&
        (!search || [problem.title, topic, ...problem.topics].some(value => value.toLowerCase().includes(search)) ||
          problem.number.toString() === search.replace(/^#0*/, ''))) {
      group.visible.push(problem);
    }
    groups.set(topic, group);
  }

  const visibleGroups = [...groups].filter(([, group]) => group.visible.length > 0);
  const title = ROADMAP_SHEETS.find(option => option.id === sheet)?.name || 'All problems';

  return (
    <section aria-labelledby="roadmaps-title" className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0c1420]">
        <div className="grid items-end gap-6 bg-gradient-to-br from-emerald-400/15 to-transparent p-5 sm:p-7 lg:grid-cols-[1fr_260px]">
          <div>
            <p id="roadmaps-title" className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-300"><Layers className="h-4 w-4" aria-hidden="true" /> DSA roadmaps</p>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
            {next && <button type="button" onClick={() => onOpenDetail(next)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-300 px-3 py-2 text-left text-sm font-semibold text-emerald-950 hover:bg-emerald-200">Next problem <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button>}
          </div>
          {sheetProblems.length > 0 && <Progress label="Roadmap progress" solved={solved} total={sheetProblems.length} />}
        </div>
        <div role="group" aria-label="Roadmap" className="flex flex-wrap gap-2 border-t border-white/10 p-4 sm:px-7">
          {ROADMAP_SHEETS.map(option => (
            <button key={option.id} type="button" aria-pressed={sheet === option.id} onClick={() => { setSheet(option.id); setOpenTopic(null); setQuery(''); setRemainingOnly(false); }} className={sheet === option.id ? 'rounded-lg bg-emerald-400/15 px-3 py-2 text-sm font-semibold text-emerald-200' : 'rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/10'}>{option.name}</button>
          ))}
        </div>
      </div>

      {sheetProblems.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#0c1420] p-4">
          <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-slate-950 px-3 focus-within:border-emerald-300">
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <input type="search" aria-label="Search this roadmap" placeholder="Search by title, number, or topic" value={query} onChange={event => { setQuery(event.target.value); setOpenTopic(null); }} className="w-full bg-transparent py-2.5 text-sm text-white outline-none" />
          </label>
          <label className="flex items-center gap-2 px-2 text-sm text-slate-200">
            <input type="checkbox" checked={remainingOnly} onChange={event => { setRemainingOnly(event.target.checked); setOpenTopic(null); }} className="h-4 w-4 accent-emerald-400" />
            Unsolved only
          </label>
        </div>
      )}

      {visibleGroups.length === 0 && (
        <p role="status" className="rounded-2xl border border-white/10 bg-[#0c1420] p-5 text-sm text-slate-300">
          {sheetProblems.length === 0 ? 'This roadmap has no problems in the tracker yet. Select All Problems to keep practicing.' : 'No problems match your filters.'}
        </p>
      )}

      <div className="space-y-2">
        {visibleGroups.map(([topic, group], index) => {
          const expanded = openTopic === topic || (openTopic === null && index === 0);
          const id = 'roadmap-topic-' + index;
          const topicSolved = group.all.filter(problem => problem.solved).length;
          return (
            <div key={topic} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0c1420]">
              <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setOpenTopic(expanded ? '' : topic)} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left hover:bg-white/5 sm:px-6">
                <span className="font-semibold text-white">{topic}</span>
                <span className="flex shrink-0 items-center gap-3 text-xs tabular-nums text-slate-300">
                  {topicSolved} / {group.all.length} solved
                  <ChevronDown className={expanded ? 'h-4 w-4 rotate-180 text-emerald-300' : 'h-4 w-4'} aria-hidden="true" />
                </span>
              </button>

              <ul id={id} hidden={!expanded} className="divide-y divide-white/10 border-t border-white/10">
                {group.visible.map(problem => (
                  <li key={problem.id} className="flex items-center gap-2 px-3 py-2.5 hover:bg-white/5 sm:gap-3 sm:px-6">
                    <button type="button" aria-pressed={problem.solved} aria-label={problem.solved ? 'Mark ' + problem.title + ' unsolved' : 'Mark ' + problem.title + ' solved'} onClick={() => onToggleSolved(problem.id)} className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-emerald-300">
                      {problem.solved ? <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden="true" /> : <Circle className="h-5 w-5" aria-hidden="true" />}
                    </button>
                    <button type="button" onClick={() => onOpenDetail(problem)} className="min-w-0 flex-1 text-left text-sm font-medium text-white hover:text-emerald-300">
                      <span className="mr-2 text-xs text-slate-400">#{problem.number}</span>{problem.title}
                    </button>
                    <span className={'shrink-0 rounded-md px-2 py-1 text-xs ' + difficultyClass[problem.difficulty]}>{problem.difficulty}</span>
                    <a href={getLeetCodeProblemUrl(problem.titleSlug)} target="_blank" rel="noreferrer" aria-label={'Open ' + problem.title + ' on LeetCode'} className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"><ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
