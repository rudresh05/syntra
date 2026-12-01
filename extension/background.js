// Background service worker for LeetCode to GitHub Chrome Extension
try {
  importScripts('config.js');
} catch (e) {
  console.log('Could not import config.js:', e);
}

const CONFIG = typeof SYNTRA_CONFIG !== 'undefined' ? SYNTRA_CONFIG : {
  APP_URL: 'https://syntra.rudreshp.me',
  GITHUB_API_URL: 'https://api.github.com',
  LEETCODE_BASE_URL: 'https://leetcode.com',
  DEFAULT_REPO: 'leetcode-dsa-solutions',
  DEFAULT_BRANCH: 'main',
  DEFAULT_LANGUAGE: 'java',
  ENDPOINTS: {
    AUTH_ME: '/api/auth/me',
    GITHUB_SYNC: '/api/github',
  },
};

chrome.storage.sync.remove('githubToken').catch(() => {});

let submissionQueue = Promise.resolve();

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'LEETCODE_SUBMISSION_ACCEPTED') {
    const submission = submissionQueue.then(() => handleAcceptedSubmission(request.data));
    submissionQueue = submission.catch(() => {});
    submission
      .then((res) => sendResponse({ success: true, data: res }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // Keep message channel open for async response
  }
});

async function handleAcceptedSubmission(data) {
  data.problemSlug ||= (data.problemTitle || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  if (!data.problemSlug || !data.code?.trim()) {
    throw new Error('Could not extract the problem and its solution code.');
  }

  const { preferredLanguage: preferredLang = 'java' } = await chrome.storage.sync.get('preferredLanguage');

  // Ensure language is set, defaulting to user's preferred language (java)
  if (!data.language || data.language === 'unknown') {
    data.language = preferredLang;
  }

  try {
    const response = await fetch(CONFIG.APP_URL + CONFIG.ENDPOINTS.GITHUB_SYNC, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const res = await response.json();
    if (!response.ok) throw new Error(res.error || 'Failed to sync through Syntra.');

    // Save to local solved list in extension storage
    await saveSolvedProblem({
      ...data,
      githubUrl: res.githubUrl,
      pushedToGithub: true,
    });

    const { pendingSubmissions = [] } = await chrome.storage.local.get('pendingSubmissions');
    const remaining = pendingSubmissions.filter((problem) => problem.problemSlug !== data.problemSlug);
    if (remaining.length !== pendingSubmissions.length) {
      await chrome.storage.local.set({ pendingSubmissions: remaining });
    }

    if (res.alreadyPushed) return res;

    showNotification(
      'Solution Pushed to GitHub',
      `Successfully pushed #${data.problemNumber} ${data.problemTitle} [${data.difficulty}] (${data.language})`
    );

    return res;
  } catch (error) {
    console.error('Failed to push to GitHub:', error);
    await savePendingSubmission(data);
    showNotification('GitHub Sync Error', error.message || 'Failed to push solution to GitHub.');
    throw error;
  }
}

async function saveSolvedProblem(problem) {
  const { solvedProblems = [] } = await chrome.storage.local.get(['solvedProblems']);
  const updated = [problem, ...solvedProblems.filter((p) => p.problemSlug !== problem.problemSlug)];
  await chrome.storage.local.set({ solvedProblems: updated });
}

async function savePendingSubmission(problem) {
  const { pendingSubmissions = [] } = await chrome.storage.local.get(['pendingSubmissions']);
  const updated = [problem, ...pendingSubmissions.filter((p) => p.problemSlug !== problem.problemSlug)];
  await chrome.storage.local.set({ pendingSubmissions: updated });
}

function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title,
    message,
    priority: 2,
  });
}
