import { NextResponse } from 'next/server';

export function POST() {
  return NextResponse.json({ error: 'Connect through GitHub OAuth in Syntra.' }, { status: 410 });
}
