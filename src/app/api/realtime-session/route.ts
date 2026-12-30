import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { z } from 'zod';
import { env } from '@/lib/env';
import { buildLiveDemoSession } from '@/lib/live-demo-session';
import { DEMO_SECTORS } from '@/lib/live-demo';

const inputSchema = z.object({
  sector: z.enum(DEMO_SECTORS.map(({ id }) => id)).default('voxflow'),
  // SDP is line-oriented: preserve the browser's final CRLF for the peer parser.
  sdp: z.string().min(1).max(64_000).startsWith('v=0').refine((sdp) => sdp.includes('m=audio'), 'Audio offer required'),
}).strict();
const requestWindowMs = 10 * 60 * 1000;
// Per-process limits suit the existing single-host deployment. Add a shared
// reverse-proxy limit if deploying multiple application instances.
const attempts = new Map<string, { count: number; resetAt: number }>();
let totalAttempts = { count: 0, resetAt: 0 };

function failure(error: string, message: string, status: number) {
  return NextResponse.json({ error, message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!origin || (origin !== req.nextUrl.origin && origin !== process.env.VOICE_DEMO_ORIGIN && origin !== new URL(env.APP_URL).origin)) {
    return failure('INVALID_ORIGIN', 'Cette démonstration doit être lancée depuis notre site.', 403);
  }

  let body: unknown;
  try {
    const reader = req.body?.getReader();
    if (!reader) return failure('INVALID_REQUEST', 'Offre de connexion manquante.', 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 65_536) {
        await reader.cancel();
        return failure('INVALID_REQUEST', 'La demande de connexion est trop volumineuse.', 413);
      }
      chunks.push(value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return failure('INVALID_REQUEST', 'Demande de connexion invalide.', 400);
  }
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return failure('INVALID_REQUEST', 'Scénario ou offre de connexion invalide.', 400);

  const apiKey = (process.env.OPENAI_API_KEY || env.OPENAI_API_KEY).trim();
  if (!apiKey || /mock|xxxx|your_|placeholder/i.test(apiKey)) {
    return failure('CONFIG_ERROR', 'La démonstration vocale n’est pas encore configurée. Retrouvez-nous sur la page contact.', 503);
  }

  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
  // The reverse proxy must overwrite forwarded headers. Retain only IP hashes.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  const key = createHash('sha256').update(ip).digest('hex');
  const entry = attempts.get(key) || { count: 0, resetAt: now + requestWindowMs };
  if (totalAttempts.resetAt <= now) totalAttempts = { count: 0, resetAt: now + requestWindowMs };
  if (entry.count >= 3 || totalAttempts.count >= 30) {
    const response = failure('RATE_LIMITED', 'La limite de démonstrations est atteinte. Réessayez dans quelques minutes.', 429);
    response.headers.set('Retry-After', String(Math.ceil(((entry.count >= 3 ? entry.resetAt : totalAttempts.resetAt) - now) / 1000)));
    return response;
  }
  entry.count += 1;
  totalAttempts.count += 1;
  attempts.set(key, entry);

  try {
    const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 25_000 });
    const result = await client.live.create({
      session: buildLiveDemoSession(parsed.data.sector),
      transport: { type: 'webrtc', sdp: parsed.data.sdp },
    }, { signal: req.signal });
    return NextResponse.json({ session: { id: result.session.id }, transport: result.transport }, {
      status: 201, headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    // Do not expose provider diagnostics, credentials or configuration publicly.
    if (error instanceof OpenAI.APIError) {
      console.warn('[live-demo] Session creation failed', {
        status: error.status, requestId: error.requestID, code: error.code, param: error.param,
      });
      if (error.status === 429) return failure('QUOTA_EXHAUSTED', 'La démonstration est temporairement indisponible. Réessayez plus tard.', 503);
      if (error.status === 401 || error.status === 403 || error.status === 404) {
        return failure('CONFIG_ERROR', 'La démonstration vocale est indisponible. Retrouvez-nous sur la page contact.', 503);
      }
    }
    return failure('CONNECTION_ERROR', 'Impossible de connecter la démonstration vocale. Veuillez réessayer.', 502);
  }
}
