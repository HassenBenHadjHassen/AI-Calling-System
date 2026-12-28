import { NextRequest, NextResponse } from 'next/server';
import { AFFILAE_COOKIE, AFFILAE_DAYS, affilaeConfig, isClickId } from '@/lib/services/affilae';
import { env } from '@/lib/env';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(env.APP_URL).origin) {
    return NextResponse.json({ error: 'Origine refusée' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const clickId = body?.clickId;
  if (clickId !== null && (!isClickId(clickId) || !affilaeConfig())) {
    return NextResponse.json({ error: 'Lien d’affiliation invalide' }, { status: 400 });
  }

  const response = NextResponse.json({ saved: true });
  response.cookies.set(AFFILAE_COOKIE, clickId ?? '', {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: clickId ? AFFILAE_DAYS * 86400 : 0,
  });
  return response;
}
