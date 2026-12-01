import 'server-only';
import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';
import type { UserSession } from './auth-cookies';

type Session = UserSession & { githubAccountId?: string; version: 2 };

function sessionSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret === 'syntra_super_secret_jwt_key_2026' ||
      secret.startsWith('your_')) {
    throw new Error('Configure a strong JWT_SECRET on the Syntra server.');
  }
  return secret;
}

export function signSession(user: UserSession, githubAccountId?: string) {
  return jwt.sign({ ...user, githubAccountId, version: 2 }, sessionSecret(), {
    algorithm: 'HS256',
    expiresIn: '30d',
  });
}

export function readSession(req: NextRequest): Session | null {
  const cookie = req.cookies.get('syntra_session')?.value;
  if (!cookie) return null;
  try {
    const session = jwt.verify(cookie, sessionSecret(), { algorithms: ['HS256'] });
    if (typeof session === 'object' && session.version === 2 && typeof session.id === 'string') {
      return session as Session;
    }
  } catch {
    return null;
  }
  return null;
}

export function setSession(response: NextResponse, token: string, secure: boolean) {
  response.cookies.set('syntra_session', token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60,
    path: '/',
  });
}
