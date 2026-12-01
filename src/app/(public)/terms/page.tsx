import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms | Syntra',
  description: 'Terms for using Syntra, connecting a repository, and syncing solutions.',
};

export default function TermsPage() {
  return (
    <>
      <header className="space-y-3">
        <h1>Terms of use</h1>
        <p className="max-w-xl text-base">These terms cover your use of the Syntra website and Chrome extension.</p>
      </header>
      <section>
        <h2>Your account and repositories</h2>
        <p>Connect only GitHub accounts and repositories you are authorized to use. Check your selected owner, repository, branch, and visibility before syncing. Syntra may create a public repository when the configured repository is missing and GitHub grants permission to create it.</p>
      </section>
      <section>
        <h2>Your solutions</h2>
        <p>Only submit code and notes you have permission to share. By starting a sync or enabling automatic sync, you authorize Syntra to process the submission and write its files to the selected GitHub destination. GitHub and LeetCode apply their own terms when you use their services.</p>
      </section>
      <section>
        <h2>Availability and changes</h2>
        <p>GitHub permissions, LeetCode changes, or service outages can prevent a sync. Verify important submissions in your repository and keep copies of anything you need. Syntra may update its features and these terms as the service changes.</p>
      </section>
      <section>
        <h2>Questions</h2>
        <p>Read the <Link href="/privacy">Privacy Policy</Link> for information about how Syntra handles data, or <Link href="/contact">contact the maintainer</Link> for help.</p>
      </section>
    </>
  );
}
