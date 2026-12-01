import 'server-only';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { supabaseServer } from './supabase';

export class GitHubEncryptionKeyError extends Error {}

export class GitHubConnectionWriteError extends Error {
  constructor(public readonly databaseCode: string) {
    super('Could not store the encrypted GitHub connection.');
  }
}

function encryptionKey() {
  const encoded = process.env.GITHUB_TOKEN_ENCRYPTION_KEY?.trim() || '';
  const key = Buffer.from(encoded, 'base64');
  if (key.length !== 32 || key.toString('base64') !== encoded) {
    throw new GitHubEncryptionKeyError('Configure GITHUB_TOKEN_ENCRYPTION_KEY with 32 random bytes in base64.');
  }
  return key;
}

function encrypt(token: string, accountId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  cipher.setAAD(Buffer.from(accountId));
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'),
    ciphertext.toString('base64url')].join('.');
}

export function decryptGitHubToken(envelope: string, accountId: string) {
  const [version, iv, tag, ciphertext] = envelope.split('.');
  if (version !== 'v1' || !iv || !tag || !ciphertext) throw new Error('Invalid credential format.');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64url'), {
    authTagLength: 16,
  });
  decipher.setAAD(Buffer.from(accountId));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8');
}

function credentialTable() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Configure SUPABASE_SERVICE_ROLE_KEY on the Syntra server.');
  }
  return supabaseServer.from('github_connections');
}

const destinationFields = 'github_owner, github_repo, github_branch';

export async function getGitHubDestination(accountId: string) {
  const { data, error } = await credentialTable().select(destinationFields)
    .eq('github_account_id', accountId).maybeSingle();
  if (error) throw new Error('GitHub connection storage is unavailable.');
  return data;
}

export async function getGitHubConnection(accountId: string) {
  const { data, error } = await credentialTable().select('github_owner, github_repo, github_branch, encrypted_token')
    .eq('github_account_id', accountId).maybeSingle();
  if (error) throw new Error('GitHub connection storage is unavailable.');
  if (!data) return null;
  const { encrypted_token, ...destination } = data;
  return { ...destination, token: decryptGitHubToken(encrypted_token, accountId) };
}

type Destination = { github_owner: string; github_repo: string; github_branch: string };

export async function saveGitHubConnection(accountId: string, token: string, destination: Destination) {
  const { error } = await credentialTable().upsert({
    github_account_id: accountId,
    encrypted_token: encrypt(token, accountId),
    ...destination,
  });
  if (error) throw new GitHubConnectionWriteError(/^[A-Z0-9]{5,8}$/.test(error.code) ? error.code : 'unknown');
}

export async function updateGitHubDestination(accountId: string, destination: Destination) {
  const { error } = await credentialTable().update(destination).eq('github_account_id', accountId);
  if (error) throw new Error('Could not update the GitHub destination.');
}
