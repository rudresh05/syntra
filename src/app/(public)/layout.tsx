import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { projectPages } from '@/config/public-site';
import type { ReactNode } from 'react';

export default function PublicInfoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#080b11] text-slate-100">
      <header className="border-b border-slate-800 bg-[#0c121c]">
        <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-md font-semibold tracking-tight text-white hover:text-emerald-200">
            <img src="/logo.png" width={32} height={32} alt="" className="h-8 w-8 rounded-lg" />
            Syntra
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-emerald-200">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to Syntra
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <article className="space-y-8 text-sm leading-relaxed text-slate-300 [&_a]:font-medium [&_a]:text-emerald-200 [&_a]:underline [&_a]:underline-offset-4 [&_h1]:text-4xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-white [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white [&_li]:mb-2 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </article>
      </main>

      <footer className="border-t border-slate-800 bg-[#0c121c]">
        <nav aria-label="Project information" className="mx-auto flex max-w-5xl flex-wrap gap-x-7 gap-y-3 px-5 py-6 text-sm sm:px-8">
          {projectPages.map(({ href, label }) => <Link key={href} href={href} className="text-slate-300 hover:text-emerald-200">{label}</Link>)}
        </nav>
      </footer>
    </div>
  );
}
