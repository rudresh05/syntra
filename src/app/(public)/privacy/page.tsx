import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | Syntra',
  description: 'Read what Syntra processes when you use the dashboard, GitHub sync, and Chrome extension.',
};

export default function PrivacyPage() {
  return (
    <>
      <header className="space-y-3">
        <h1>Privacy Policy</h1>
        <p className="max-w-xl text-base">This policy covers the Syntra website and Chrome extension. It explains which information the app uses to track practice and sync solutions.</p>
      </header>
      <section>
        <h2>Information Syntra uses</h2>
        <ul>
          <li><strong>Account and connection details.</strong> Syntra receives GitHub account information such as your username, account ID, email when available, and avatar. The manual sign-in and registration forms ask for account details such as a username, email address, and password. Syntra stores your selected GitHub repository and branch. If you enter a LeetCode username, Syntra uses it to request your available submission history.</li>
          <li><strong>Practice and submissions.</strong> Your dashboard stores problem progress, solutions, notes, revision bookmarks, and your linked LeetCode username in browser storage. The extension captures accepted submission details from supported LeetCode pages, which can include code, language, problem information, runtime, and memory. It keeps recent and pending submissions in extension storage and stores your default language in Chrome sync storage.</li>
          <li><strong>Server records.</strong> Syntra can save GitHub profile and repository details and submission records in Supabase. Submission records can include code, notes, problem details, performance information, dates, and GitHub links.</li>
        </ul>
      </section>
      <section>
        <h2>Sign-in and cookies</h2>
        <p>Syntra uses a short-lived OAuth state cookie during sign-in and a separate HttpOnly session cookie for signed-in requests. GitHub OAuth credentials are encrypted on the server before they are written to Supabase. Syntra uses those credentials to perform GitHub requests for the connected account.</p>
      </section>
      <section>
        <h2>Where information goes</h2>
        <p>GitHub handles authorization and receives your solution and generated README when you sync. The repository's visibility controls who can see those files. The README can include problem and performance details and text supplied with your solution. LeetCode receives requests for problem information and history. Vercel hosts the web app and Supabase stores server records.</p>
        <p className="mt-3">The database schema supplied with Syntra permits public access to some profile and submission records. Treat submitted code and notes as potentially visible to others.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <ul>
          <li>Sign out to end the browser session. Clear Syntra site data to remove tracker information saved in that browser. You can remove the extension to stop automatic capture.</li>
          <li>Revoke Syntra's authorization in GitHub to stop it from using that connection. Remove synced files or commits through GitHub if you want to change what is available in your repository.</li>
          <li>See the <Link href="/contact">Contact page</Link> for available support channels. Keep account details and personal data out of public GitHub issues.</li>
        </ul>
      </section>
    </>
  );
}
