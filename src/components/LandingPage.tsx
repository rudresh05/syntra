'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Bookmark, Check, ChevronDown, Circle, Code2, Copy, FileText, GitBranch, Github, Layers, Pause, Play, RotateCcw, ShieldCheck, StepForward } from 'lucide-react';
import { projectPages, syntraRepository } from '@/config/public-site';

interface LandingPageProps {
  onOpenAuthModal: () => void;
  onOpenGitHubAuth: () => void;
}

const DEMO_PROBLEMS = [
  {
    id: 1,
    title: 'Two Sum',
    slug: 'two-sum',
    difficulty: 'Easy',
    runtime: '1 ms',
    memory: '44.8 MB',
    codeSnippet: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[] {};
    }
}`,
  },
  {
    id: 9,
    title: 'Palindrome Number',
    slug: 'palindrome-number',
    difficulty: 'Easy',
    runtime: '4 ms',
    memory: '42.6 MB',
    codeSnippet: `class Solution {
    public boolean isPalindrome(int x) {
        if (x < 0 || (x % 10 == 0 && x != 0)) return false;
        int reverted = 0;
        while (x > reverted) {
            reverted = reverted * 10 + x % 10;
            x /= 10;
        }
        return x == reverted || x == reverted / 10;
    }
}`,
  },
  {
    id: 15,
    title: '3Sum',
    slug: '3sum',
    difficulty: 'Medium',
    runtime: '28 ms',
    memory: '51.2 MB',
    codeSnippet: `class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> res = new ArrayList<>();
        for (int i = 0; i < nums.length - 2; i++) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;
            int l = i + 1, r = nums.length - 1;
            while (l < r) {
                int sum = nums[i] + nums[l] + nums[r];
                if (sum == 0) {
                    res.add(Arrays.asList(nums[i], nums[l++], nums[r--]));
                    while (l < r && nums[l] == nums[l - 1]) l++;
                } else if (sum < 0) l++;
                else r--;
            }
        }
        return res;
    }
}`,
  },
  {
    id: 42,
    title: 'Trapping Rain Water',
    slug: 'trapping-rain-water',
    difficulty: 'Hard',
    runtime: '1 ms',
    memory: '46.1 MB',
    codeSnippet: `class Solution {
    public int trap(int[] height) {
        int left = 0, right = height.length - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (left < right) {
            if (height[left] < height[right]) {
                if (height[left] >= leftMax) leftMax = height[left];
                else water += leftMax - height[left];
                left++;
            } else {
                if (height[right] >= rightMax) rightMax = height[right];
                else water += rightMax - height[right];
                right--;
            }
        }
        return water;
    }
}`,
  },
];


const repoUrl = syntraRepository;
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300';

const steps = [
  { title: 'Choose a destination', detail: 'Sign in with GitHub and choose the repository and branch for your solutions.', icon: Github },
  { title: 'Solve on LeetCode', detail: 'Install the Chrome extension. When LeetCode accepts a submission, the extension sends it to Syntra.', icon: Code2 },
  { title: 'Review your progress', detail: 'Find the solution and README on GitHub. Track solved problems and plan your next practice session in Syntra.', icon: Layers },
];

const questions = [
  { title: 'Do I need a GitHub personal access token?', answer: 'Sign in through GitHub OAuth. Syntra encrypts the GitHub credential on the server and uses a separate browser session.' },
  { title: 'Do I need the Chrome extension?', answer: 'Automatic capture on LeetCode uses the Chrome extension. You can also save a solution in the Syntra dashboard and push it manually.' },
  { title: 'What does Syntra write to my repository?', answer: 'Syntra writes a language-specific solution file and a README for the problem on the repository branch you select.' },
  { title: 'Where are my practice stats?', answer: 'The dashboard shows solved problems, streaks, and revision bookmarks. Roadmaps group your practice by topic, and GitHub Sync shows recent branch commits.' },
];

const syncStages = [
  { label: 'Submission', message: 'Reading the simulated verdict' },
  { label: 'Files', message: 'Preparing the solution and README' },
  { label: 'GitHub', message: 'Writing files to the example branch' },
];

function SyncDemo() {
  const [problemIndex, setProblemIndex] = useState(0);
  const [draft, setDraft] = useState(DEMO_PROBLEMS[0].codeSnippet);
  const [verdict, setVerdict] = useState<'accepted' | 'wrong-answer'>('accepted');
  const [submission, setSubmission] = useState<{ code: string; verdict: typeof verdict } | null>(null);
  const [stage, setStage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [file, setFile] = useState<'solution' | 'readme'>('solution');
  const [copyStatus, setCopyStatus] = useState('');
  const copyAttempt = useRef(0);
  const activeStage = syncStages[stage - 1];
  const running = Boolean(activeStage);
  const finished = stage > syncStages.length;
  const rejected = finished && submission?.verdict === 'wrong-answer';
  const synced = finished && !rejected;
  const nextStage = stage === 1 && submission?.verdict === 'wrong-answer' ? syncStages.length + 1 : stage + 1;
  const problem = DEMO_PROBLEMS[problemIndex];
  const folder = String(problem.id).padStart(4, '0') + '-' + problem.slug;
  const readme = '# ' + problem.id + '. ' + problem.title + '\n\nDifficulty: ' + problem.difficulty +
    '\nLanguage: Java\nRuntime: ' + problem.runtime + '\nMemory: ' + problem.memory +
    '\n\nhttps://leetcode.com/problems/' + problem.slug + '/';
  const preview = file === 'solution' ? submission?.code || '' : readme;

  useEffect(() => {
    if (!running || paused) return;
    const timer = window.setTimeout(() => setStage(nextStage), 650);
    return () => window.clearTimeout(timer);
  }, [running, paused, nextStage]);

  function selectFile(nextFile: typeof file) {
    copyAttempt.current++;
    setCopyStatus('');
    setFile(nextFile);
  }

  function reset() {
    setStage(0);
    setPaused(false);
    setSubmission(null);
    selectFile('solution');
  }

  function run() {
    if (running || !draft.trim()) return;
    setSubmission({ code: draft, verdict });
    setPaused(false);
    selectFile('solution');
    setStage(1);
  }

  async function copyPreview() {
    const attempt = ++copyAttempt.current;
    try {
      await navigator.clipboard.writeText(preview);
      if (attempt === copyAttempt.current) setCopyStatus('File copied.');
    } catch {
      if (attempt === copyAttempt.current) setCopyStatus('Clipboard unavailable. Select the text to copy it.');
    }
  }

  return (
    <section aria-label="Interactive GitHub sync demo" className="overflow-hidden rounded-2xl border border-[#303f53] bg-[#111925] text-white shadow-[0_26px_70px_rgba(0,0,0,0.40)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5 text-sm font-semibold"><GitBranch className="h-[18px] w-[18px] text-emerald-300" aria-hidden="true" /> Interactive demo</div>
        <label className="flex min-w-0 items-center gap-2 text-xs text-[#acbacb]">
          Problem
          <select value={problemIndex} onChange={event => {
            const index = Number(event.target.value);
            setProblemIndex(index);
            setDraft(DEMO_PROBLEMS[index].codeSnippet);
            reset();
          }} className="min-w-0 rounded-lg border border-white/15 bg-[#202c3d] px-2.5 py-1.5 text-sm text-white">
            {DEMO_PROBLEMS.map((example, index) => <option value={index} key={example.id}>{example.title}</option>)}
          </select>
        </label>
      </div>

      <ol aria-label="Sync steps" className="grid grid-cols-3 gap-px border-b border-white/10 bg-white/10">
        {syncStages.map(({ label }, index) => {
          const current = stage === index + 1;
          const complete = !rejected && stage > index + 1;
          const stopped = rejected && index === 0;
          return (
            <li key={label} aria-current={current ? 'step' : undefined} className={'flex min-w-0 items-center gap-1.5 bg-[#111925] px-2 py-3 text-xs sm:gap-2 sm:px-4 ' + (current || complete ? 'text-emerald-200' : 'text-slate-400')}>
              <span aria-hidden="true" className={'grid h-5 w-5 shrink-0 place-items-center rounded-full border ' + (current || complete ? 'border-emerald-300/40 bg-emerald-300/10' : 'border-white/15')}>
                {complete ? <Check className="h-3 w-3" /> : index + 1}
              </span>
              {label}
              {complete && <span className="sr-only">complete</span>}
              {rejected && <span className="sr-only text-[10px] text-slate-400 sm:not-sr-only">{stopped ? 'Rejected' : 'Skipped'}</span>}
            </li>
          );
        })}
      </ol>

      <div className="grid divide-y divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="min-w-0 p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="demo-solution" className="flex items-center gap-2 text-sm font-semibold"><Code2 className="h-4 w-4 text-emerald-300" aria-hidden="true" /> Java solution</label>
            <button type="button" disabled={running || draft === problem.codeSnippet} onClick={() => setDraft(problem.codeSnippet)} className={'rounded px-1.5 py-1 text-xs text-slate-300 hover:text-white disabled:opacity-50 ' + focus}>Restore sample</button>
          </div>
          <textarea id="demo-solution" value={draft} onChange={event => setDraft(event.target.value)} readOnly={running} spellCheck={false} aria-keyshortcuts="Control+Enter Meta+Enter" onKeyDown={event => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              run();
            }
          }} className={'block h-44 w-full resize-none overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] rounded-xl border border-white/10 bg-[#0a1019] p-3 font-mono text-xs leading-5 text-[#c9e5f6] sm:h-56 sm:p-4 ' + focus} />
        </div>
        <div className="min-w-0 p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Github className="h-4 w-4 text-emerald-300" aria-hidden="true" /> GitHub</div>
          {synced ? (
            <div className="flex h-44 min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a1019] sm:h-56">
              <div role="group" aria-label="Preview file" className="flex flex-wrap gap-1 border-b border-white/10 p-1.5">
                {([{ id: 'solution', label: 'solution.java' }, { id: 'readme', label: 'README.md' }] as const).map(option => (
                  <button key={option.id} type="button" aria-pressed={file === option.id} onClick={() => selectFile(option.id)} className={'rounded-md px-2 py-1 font-mono text-[11px] ' + focus + ' ' + (file === option.id ? 'bg-emerald-300/15 text-emerald-200' : 'text-[#acbacb] hover:bg-white/10')}>{option.label}</button>
                ))}
                <button type="button" onClick={copyPreview} aria-label={'Copy ' + (file === 'solution' ? 'solution.java' : 'README.md')} className={'ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/10 hover:text-white ' + focus}><Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy</button>
              </div>
              <pre tabIndex={0} aria-label={file === 'solution' ? 'Synced Java solution' : 'Generated README'} className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] p-3 font-mono text-xs leading-5 text-[#c9e5f6] sm:p-4">{preview}</pre>
              {copyStatus && <p role="status" className="border-t border-white/10 px-3 py-1.5 text-xs text-emerald-200">{copyStatus}</p>}
            </div>
          ) : rejected ? (
            <div className="grid h-44 place-content-center rounded-xl border border-rose-300/15 bg-[#0a1019] p-4 text-center sm:h-56">
              <p className="text-sm font-semibold text-rose-200">Wrong answer</p>
              <p className="mt-1 text-xs text-slate-300">Syntra skips rejected submissions. No files were created in this run.</p>
            </div>
          ) : (
            <div className="flex h-44 flex-col rounded-xl border border-white/10 bg-[#0a1019] p-3 sm:h-56">
              <p className="mb-3 break-all font-mono text-xs text-slate-300">{folder}/</p>
              <ul className="space-y-1.5">
                {['solution.java', 'README.md'].map(name => (
                  <li key={name} className="flex items-center gap-2 rounded-md border border-white/10 px-2 py-1.5 font-mono text-xs text-[#acbacb]">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-[#77e8c3]" aria-hidden="true" />{name}
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-2 text-xs text-[#acbacb]">{running ? 'Waiting for the sample files...' : 'Run the demo to open these files.'}</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#101824] px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <p role="status" className="text-xs font-medium text-slate-200">{synced ? 'Sample files ready' : rejected ? 'Submission rejected. Sync skipped.' : activeStage ? paused ? 'Paused at ' + activeStage.label : activeStage.message + '...' : !draft.trim() ? 'Enter solution code to run the demo.' : 'Ready to simulate'}</p>
          <p className="mt-1 text-xs text-slate-400">The demo uses your chosen verdict without running code or writing to GitHub.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            Verdict
            <select value={verdict} onChange={event => setVerdict(event.target.value === 'wrong-answer' ? 'wrong-answer' : 'accepted')} disabled={running} className="rounded-lg border border-white/15 bg-[#202c3d] px-2.5 py-2 text-white disabled:opacity-60">
              <option value="accepted">Accepted</option>
              <option value="wrong-answer">Wrong answer</option>
            </select>
          </label>
          {(running || finished) && (
            <button type="button" onClick={() => reset()} className={'inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 ' + focus}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {running ? 'Cancel' : 'Reset'}
            </button>
          )}
          {running && paused && (
            <button type="button" onClick={() => setStage(nextStage)} className={'inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 ' + focus}>
              <StepForward className="h-3.5 w-3.5" aria-hidden="true" /> Next step
            </button>
          )}
          <button type="button" onClick={running ? () => setPaused(value => !value) : run} disabled={!running && !draft.trim()} className={'inline-flex items-center gap-2 rounded-lg bg-[#82e9c9] px-4 py-2 text-sm font-bold text-[#0e2723] hover:bg-[#b6f6e2] disabled:opacity-60 ' + focus}>
            {running && !paused ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {running ? paused ? 'Resume' : 'Pause' : finished ? 'Run again' : 'Run demo'}
          </button>
        </div>
      </div>
    </section>
  );
}

const practiceFilters = ['All', 'Unsolved', 'For review'] as const;
type PracticeFilter = (typeof practiceFilters)[number];

function PracticePreview() {
  const [filter, setFilter] = useState<PracticeFilter>('All');
  const [solved, setSolved] = useState<number[]>([]);
  const [review, setReview] = useState<number[]>([]);

  const visible = DEMO_PROBLEMS.filter(problem => {
    if (filter === 'Unsolved') return !solved.includes(problem.id);
    if (filter === 'For review') return review.includes(problem.id);
    return true;
  });

  function toggle(ids: number[], id: number) {
    return ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id];
  }

  function reset() {
    setFilter('All');
    setSolved([]);
    setReview([]);
  }

  return (
    <section id="practice" aria-labelledby="practice-preview-title" className="scroll-mt-24 border-y border-[#253042] bg-[#0c121c]">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] lg:px-10 lg:py-16">
        <div>
          <h2 id="practice-preview-title" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Try the practice tracker</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">Mark a sample problem solved or bookmark it for revision. These changes stay in the preview.</p>
          <p role="status" className="mt-5 text-sm font-medium text-emerald-200">{solved.length} of {DEMO_PROBLEMS.length} solved · {review.length} for review</p>
          <div role="progressbar" aria-label="Sample practice progress" aria-valuenow={solved.length} aria-valuemax={DEMO_PROBLEMS.length} className="mt-2 h-1.5 max-w-sm overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-emerald-300 motion-safe:transition-[width]" style={{ width: solved.length / DEMO_PROBLEMS.length * 100 + '%' }} />
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#303f53] bg-[#111925]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-3">
            <div role="group" aria-label="Filter sample problems" className="flex flex-wrap gap-1">
              {practiceFilters.map(option => (
                <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)} className={'rounded-lg px-3 py-2 text-xs font-semibold ' + focus + ' ' + (filter === option ? 'bg-emerald-300/15 text-emerald-200' : 'text-slate-300 hover:bg-white/10')}>{option}</button>
              ))}
            </div>
            <button type="button" onClick={reset} disabled={filter === 'All' && solved.length === 0 && review.length === 0} className={'inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-slate-300 hover:bg-white/10 disabled:opacity-40 ' + focus}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
            </button>
          </div>

          {visible.length === 0 ? (
            <p className="p-4 text-sm text-slate-300">{filter === 'For review' ? 'Bookmark a problem to see it here.' : 'You solved every sample problem.'}</p>
          ) : (
            <ul aria-label="Sample problems" className="divide-y divide-white/10">
              {visible.map(problem => {
                const isSolved = solved.includes(problem.id);
                const isBookmarked = review.includes(problem.id);
                return (
                  <li key={problem.id} className="flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
                    <button type="button" aria-label={'Solved: ' + problem.title} aria-pressed={isSolved} onClick={() => setSolved(ids => toggle(ids, problem.id))} className={'grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10 ' + focus + ' ' + (isSolved ? 'text-emerald-200' : 'text-slate-400')}>
                      {isSolved ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                    </button>
                    <span className="mr-auto text-sm font-medium text-white">{problem.title}</span>
                    <span className="text-xs text-slate-400">{problem.difficulty}</span>
                    <button type="button" aria-label={'Bookmark for review: ' + problem.title} aria-pressed={isBookmarked} onClick={() => setReview(ids => toggle(ids, problem.id))} className={'grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10 ' + focus + ' ' + (isBookmarked ? 'text-amber-200' : 'text-slate-400')}>
                      <Bookmark className={'h-4 w-4 ' + (isBookmarked ? 'fill-current' : '')} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

const footerLink = 'w-fit rounded-sm text-sm text-slate-300 transition-colors hover:text-emerald-200 ' + focus;

function LandingFooter() {
  return (
    <footer className="border-t border-[#253042] bg-[#0c121c]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 py-9 sm:grid-cols-3 sm:gap-x-8 sm:py-12 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <a href="#top" className={'inline-flex items-center gap-2.5 rounded-md text-lg font-bold tracking-tight text-white ' + focus}>
              <img src="/logo.png" width={34} height={34} alt="" className="h-[34px] w-[34px] rounded-[9px]" />
              Syntra
            </a>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">Track your DSA practice and sync accepted LeetCode solutions to GitHub.</p>
          </div>

          <nav aria-label="Explore Syntra">
            <h2 className="mb-3 text-sm font-semibold text-white">Explore</h2>
            <ul className="space-y-2.5">
              <li><a href="#demo" className={footerLink}>Sync demo</a></li>
              <li><a href="#practice" className={footerLink}>Practice preview</a></li>
            </ul>
          </nav>

          <nav aria-label="Syntra resources">
            <h2 className="mb-3 text-sm font-semibold text-white">Resources</h2>
            <ul className="space-y-2.5">
              <li><a href="#workflow" className={footerLink}>How it works</a></li>
              <li><a href="#faq" className={footerLink}>FAQ</a></li>
              <li><a href={repoUrl} target="_blank" rel="noreferrer" className={'inline-flex items-center gap-1.5 ' + footerLink}>Source on GitHub <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a></li>
            </ul>
          </nav>
          <nav aria-label="Project information">
            <h2 className="mb-3 text-sm font-semibold text-white">Project</h2>
            <ul className="space-y-2.5">
              {projectPages.map(({ href, label }) => <li key={href}><Link href={href} className={footerLink}>{label}</Link></li>)}
            </ul>
          </nav>
        </div>
        <div className="flex justify-end border-t border-white/10 py-4">
          <a href="#top" className={'inline-flex items-center gap-1.5 ' + footerLink}>Back to top <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /></a>
        </div>
      </div>
    </footer>
  );
}

function LandingNav({ onSignIn }: { onSignIn: () => void }) {
  return (
    <header className="border-b border-white/[0.06] bg-[#080b11]">
      <nav aria-label="Main navigation" className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" className={'inline-flex items-center gap-2.5 rounded-md text-base font-semibold tracking-tight text-white ' + focus}>
          <img src="/logo.png" width={30} height={30} alt="" className="h-[30px] w-[30px] rounded-md" />
          Syntra
        </a>
        <div className="flex items-center gap-3 sm:gap-5">
          <a href={repoUrl} target="_blank" rel="noreferrer" aria-label="Syntra source on GitHub" title="Source on GitHub" className={'grid h-9 w-9 place-items-center rounded-md text-slate-300 hover:text-white ' + focus}>
            <Github className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
          <button type="button" onClick={onSignIn} className={'h-9 whitespace-nowrap rounded-md border border-white/15 px-3.5 text-sm font-medium text-white transition-colors hover:border-emerald-200/50 hover:text-emerald-200 ' + focus}>
            Sign in
          </button>
        </div>
      </nav>
    </header>
  );
}

export function LandingPage({ onOpenAuthModal, onOpenGitHubAuth }: LandingPageProps) {
  return (
    <div id="top" className="min-h-screen bg-[#080b11] text-[#f3f7fb] selection:bg-[#82e9c9] selection:text-[#0e2723]">
      <LandingNav onSignIn={onOpenAuthModal} />

      <main>
        <section aria-labelledby="landing-title" className="border-b border-[#253042] bg-[radial-gradient(ellipse_at_top,#142a2d_0%,#0d151f_42%,#080b11_75%)]">
          <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 sm:px-8 sm:pb-14 sm:pt-16">
            <div className="mx-auto max-w-3xl text-center">
              <h1 id="landing-title" className="text-balance text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.03] tracking-[-.05em] text-[#f3f7fb]">
                LeetCode solutions,<br className="hidden sm:block" /> <span className="text-[#77e8c3]">synced to GitHub.</span>
              </h1>
              <p className="mx-auto mt-4 max-w-[55ch] text-pretty text-base leading-relaxed text-[#aebaca] sm:text-lg">Save accepted solutions to the branch you choose, then track solved problems and plan what to practice next.</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={onOpenGitHubAuth} className={'inline-flex items-center gap-2 rounded-lg bg-[#82e9c9] px-5 py-3 text-sm font-semibold text-[#0e2723] hover:bg-[#b6f6e2] ' + focus}><Github className="h-4 w-4" aria-hidden="true" /> Connect GitHub <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
                <a href="#demo" className={'inline-flex items-center gap-2 rounded-lg border border-[#334256] px-4 py-3 text-sm font-semibold hover:bg-[#151d2a] ' + focus}>Try the demo <ArrowDown className="h-4 w-4" aria-hidden="true" /></a>
              </div>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[#a1b2c1]"><ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" /> GitHub OAuth with server-side credential encryption</p>
            </div>
            <div id="demo" className="mx-auto mt-9 min-w-0 max-w-5xl scroll-mt-24 sm:mt-11"><SyncDemo /></div>
          </div>
        </section>

        <section id="workflow" aria-labelledby="workflow-title" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
          <h2 id="workflow-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">From accepted to saved</h2>
          <ol className="mt-7 grid overflow-hidden rounded-xl border border-[#273447] bg-[#111925] sm:grid-cols-3 sm:divide-x sm:divide-[#273447]">
            {steps.map(({ title, detail, icon: Icon }) => (
              <li key={title} className="border-b border-[#273447] p-5 last:border-b-0 sm:border-b-0 sm:p-6">
                <Icon className="mb-4 h-5 w-5 text-[#77e8c3]" aria-hidden="true" />
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#aebaca]">{detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <PracticePreview />

        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-24 bg-[#080b11]">
          <div className="mx-auto grid max-w-7xl gap-6 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_2fr] lg:px-10 lg:py-20">
            <h2 id="faq-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Common questions</h2>
            <div className="divide-y divide-[#2a3648] border-y border-[#2a3648]">
              {questions.map(({ title, answer }) => (
                <details key={title} className="group">
                  <summary className={'flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden ' + focus}>
                    {title}<ChevronDown className="h-4 w-4 shrink-0 text-[#77e8c3] group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="max-w-2xl pb-4 pr-5 text-sm leading-relaxed text-[#aebaca]">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
