document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('configForm');
  const language = document.getElementById('preferredLanguage');
  const badge = document.getElementById('statusBadge');
  const status = document.getElementById('statusMsg');
  const destination = document.getElementById('destination');
  const repository = document.getElementById('repository');
  const branch = document.getElementById('branch');
  const retry = document.getElementById('retryConnection');
  const languageStatus = document.getElementById('languageStatus');
  const save = document.getElementById('saveBtn');
  const recent = document.getElementById('recentProblems');

  document.getElementById('openTrackerBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: SYNTRA_CONFIG.APP_URL });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      await chrome.storage.sync.set({ preferredLanguage: language.value });
      languageStatus.textContent = 'Default language saved.';
    } catch {
      languageStatus.textContent = 'Could not save the language. Try again.';
    } finally {
      save.disabled = false;
    }
  });

  retry.addEventListener('click', checkConnection);
  void checkConnection();

  await chrome.storage.sync.remove('githubToken');
  const { preferredLanguage } = await chrome.storage.sync.get('preferredLanguage');
  if (preferredLanguage) language.value = preferredLanguage;

  const { solvedProblems = [] } = await chrome.storage.local.get('solvedProblems');
  if (solvedProblems.length) recent.replaceChildren();
  for (const problem of solvedProblems.slice(0, 5)) {
    const row = document.createElement('div');
    row.className = 'recent-item';
    const title = document.createElement('span');
    title.textContent = '#' + problem.problemNumber + ' ' + problem.problemTitle;
    row.append(title);
    if (typeof problem.githubUrl === 'string' && problem.githubUrl.startsWith('https://github.com/')) {
      const link = document.createElement('a');
      link.href = problem.githubUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'GitHub';
      row.append(link);
    }
    recent.append(row);
  }


  async function checkConnection() {
    badge.textContent = 'Checking';
    badge.dataset.state = 'checking';
    destination.hidden = true;
    status.hidden = true;
    retry.hidden = true;

    try {
      const response = await fetch(SYNTRA_CONFIG.APP_URL + SYNTRA_CONFIG.ENDPOINTS.AUTH_ME, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!response.ok && response.status !== 401) throw new Error('Connection unavailable');
      const session = response.ok ? await response.json() : null;
      if (session?.user?.githubConnected) {
        badge.textContent = 'Connected';
        badge.dataset.state = 'connected';
        repository.textContent = session.user.githubOwner + '/' + session.user.githubRepo;
        branch.textContent = 'Branch: ' + session.user.githubBranch;
        destination.hidden = false;
        return;
      }

      badge.textContent = 'Disconnected';
      badge.dataset.state = 'disconnected';
      status.textContent = 'Sign in with GitHub in Syntra to enable sync.';
    } catch {
      badge.textContent = 'Unavailable';
      badge.dataset.state = 'unavailable';
      status.textContent = 'Could not check your connection.';
      retry.hidden = false;
    }
    status.hidden = false;
  }
});
