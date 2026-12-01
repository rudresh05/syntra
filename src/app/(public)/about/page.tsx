import type { Metadata } from 'next';
import Link from 'next/link';
import { syntraRepository } from '@/config/public-site';

export const metadata: Metadata = {
  title: 'About | Syntra',
  description: 'Learn why Syntra pairs LeetCode practice tracking with GitHub sync.',
};

export default function AboutPage() {
  return (
    <>
      <header className="space-y-3">
        <h1>About Syntra</h1>
        <p className="max-w-xl text-base">Syntra brings DSA practice and GitHub sync into one workspace. It was built by Rudresh Patel for people who want an organized record of what they solve.</p>
      </header>
      <section>
        <h2>How it works</h2>
        <p>Connect GitHub, select a repository and branch, and install the Chrome extension. When a LeetCode submission is accepted, Syntra can write the solution and a problem README to that destination. You can also push a solution from the dashboard.</p>
      </section>
      <section>
        <h2>Keep practicing</h2>
        <p>Use the problem library to track solves, bookmark questions for revision, and work through the roadmaps available in Syntra. The <Link href="/#practice">practice preview</Link> and the <Link href="/#demo">sync demo</Link> are available before you sign in.</p>
      </section>
      <section>
        <h2>Project and feedback</h2>
        <p>Explore the <a href={syntraRepository}>Syntra repository</a> or <Link href="/contact">get in touch</Link> with questions and suggestions.</p>
      </section>
    </>
  );
}
