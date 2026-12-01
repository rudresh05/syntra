import type { Metadata } from 'next';
import { syntraRepository } from '@/config/public-site';

export const metadata: Metadata = {
  title: 'Contact | Syntra',
  description: 'Contact the Syntra maintainer, report bugs, or request help with your data.',
};

export default function ContactPage() {
  const supportEmail = process.env.SYNTRA_SUPPORT_EMAIL?.trim();

  return (
    <>
      <header className="space-y-3">
        <h1>Contact us</h1>
        <p className="max-w-xl text-base">Get help with GitHub sync, the extension, or your Syntra account.</p>
      </header>
      {supportEmail && (
        <section className="rounded-2xl border border-slate-700 bg-[#111925] p-5">
          <h2>Private support and privacy requests</h2>
          <p>Use email for account help, data requests, or security reports.</p>
          <a className="mt-3 inline-block break-all" href={'mailto:' + supportEmail + '?subject=Syntra%20support'}>{supportEmail}</a>
        </section>
      )}
      <section className="rounded-2xl border border-slate-700 bg-[#111925] p-5">
        <h2>Bugs and feature requests</h2>
        <p>Use the public issue tracker for feedback you are comfortable sharing publicly. Include the steps to reproduce a bug, your browser or extension version if relevant, and the error message with sensitive details removed.</p>
        <a className="mt-3 inline-block" href={syntraRepository + '/issues'}>View Syntra issues on GitHub</a>
      </section>
      <p>Keep passwords, tokens, OAuth codes, encryption keys, and private solution code out of support messages.</p>
    </>
  );
}
