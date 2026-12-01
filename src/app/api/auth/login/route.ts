import { NextRequest, NextResponse } from 'next/server';
import { setSession, signSession } from '@/lib/server-session';

export async function POST(req: NextRequest) {
  try {
    const { identifier, password } = await req.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Username/Email and password are required' },
        { status: 400 }
      );
    }

    const userId = 'usr_' + Math.random().toString(36).substring(2, 9);
    const username = identifier.includes('@') ? identifier.split('@')[0] : identifier;

    const userSession = {
      id: userId,
      username,
      email: identifier.includes('@') ? identifier : `${username}@syntra.io`,
      authProvider: 'manual' as const,
      createdAt: new Date().toISOString(),
    };

    const token = signSession(userSession);

    const response = NextResponse.json({
      success: true,
      user: userSession,
    });

    setSession(response, token, req.nextUrl.protocol === 'https:');

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Login failed' }, { status: 500 });
  }
}
