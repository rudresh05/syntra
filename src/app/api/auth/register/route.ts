import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { setSession, signSession } from '@/lib/server-session';

export async function POST(req: NextRequest) {
  try {
    const { username, email, password } = await req.json();

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'Username, email, and password are required' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = 'usr_' + Math.random().toString(36).substring(2, 9);

    const userSession = {
      id: userId,
      username,
      email,
      authProvider: 'manual' as const,
      createdAt: new Date().toISOString(),
    };

    const token = signSession(userSession);

    const response = NextResponse.json({
      success: true,
      user: userSession,
    });

    // Set HTTP-Only Cookie
    setSession(response, token, req.nextUrl.protocol === 'https:');

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Registration failed' }, { status: 500 });
  }
}
