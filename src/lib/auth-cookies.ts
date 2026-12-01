export interface UserSession {
  id: string;
  username: string;
  name?: string;
  email: string;
  avatarUrl?: string;
  bio?: string;
  publicRepos?: number;
  followers?: number;
  following?: number;
  company?: string;
  location?: string;
  htmlUrl?: string;
  authProvider: 'github' | 'manual';
  leetcodeUsername?: string;
  githubConnected?: boolean;
  githubOwner?: string;
  githubRepo?: string;
  githubBranch?: string;
}
