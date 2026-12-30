import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const settings = vi.hoisted(() => ({
  OPENAI_API_KEY: 'sk-test-demo', APP_URL: 'http://localhost:3000',
  OPENAI_LIVE_MODEL: 'gpt-live-1.2', OPENAI_LIVE_BACKEND_MODEL: 'gpt-5.6-terra',
  OPENAI_LIVE_VOICE: 'brise', OPENAI_PLUMBER_VOICE: 'voice_test_julien',
}));
vi.mock('@/lib/env', () => ({ env: settings }));
vi.mock('@/lib/services/stripe-config.service', () => ({ StripeConfigService: { getConfig: () => ({
  starterMonthlyPrice: 99, starterAnnualPrice: 79, starterMinutes: 200,
  proMonthlyPrice: 199, proAnnualPrice: 159, proMinutes: 650,
  enterpriseMonthlyPrice: 499, enterpriseAnnualPrice: 399, enterpriseMinutes: 2000,
}) } }));

const sdp = 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
const result = { session: { id: 'live_opaque_id' }, transport: { type: 'webrtc' as const, sdp: 'v=0\r\nanswer' } };
let post: typeof import('@/app/api/realtime-session/route').POST;
let create: ReturnType<typeof vi.spyOn>;
function request(body: unknown = { sector: 'voxflow', sdp }, origin: string | null = 'http://localhost:3000', ip = '192.0.2.1') {
  return new NextRequest('http://localhost:3000/api/realtime-session', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(origin ? { origin } : {}), 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('OPENAI_API_KEY', 'sk-test-demo');
  const { Live } = await import('openai/resources/live/live');
  create = vi.spyOn(Live.prototype, 'create').mockResolvedValue(result);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  ({ POST: post } = await import('@/app/api/realtime-session/route'));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

describe('Homepage GPT-Live session', () => {
  it('uses the dedicated French male plumber voice with local plumbing tools only', async () => {
    const response = await post(request({ sector: 'plombier', sdp }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(result);
    const { session } = create.mock.calls[0][0];
    expect(session.audio.output.voice).toEqual({ id: 'voice_test_julien' });
    expect(session.speech_eagerness).toBe('low');
    expect(session.store).toBe(false);
    expect(session.instructions).toContain('Voix masculine');
    expect(session.input[0].content[0].text).toContain('Bonjour, qu’est-ce que je peux faire pour vous ?');
    const backend = session.delegation.responses;
    for (const prompt of [session.instructions, backend.instructions]) {
      expect(prompt).toContain('Julien');
      expect(prompt).toContain('Appelez immédiatement le 112');
      expect(prompt).toContain('Ne promets ni passage, ni rappel');
      expect(prompt).toContain('Ne la renvoie pas vers l’entreprise');
      expect(prompt).toContain('Ne mets jamais de coordonnées dans les outils');
      expect(prompt).toContain('La ville ou le code postal suffit');
      expect(prompt).toContain('Ne répète pas la même limite');
      expect(prompt).toContain('Si tu as déjà le numéro');
      expect(prompt).toContain('Au numéro 20, dans quelle rue ?');
      expect(prompt).toContain('Ne présente jamais une demande incomplète comme complète');
      expect(prompt).toContain('le rendez-vous n’est pas encore confirmé');
      expect(prompt).not.toContain('Je ne peux pas encore vous confirmer vendredi');
      expect(prompt).not.toMatch(/Rien n’est envoyé|Aucun rendez-vous, déplacement|aucun plombier n’a été prévenu/i);
      expect(prompt).not.toMatch(/Starter|book_appointment|send_quote_sms|soins à domicile/);
    }
    expect(backend.tools.map(({ name }: { name: string }) => name)).toEqual([
      'note_quote', 'note_visit', 'note_callback', 'withdraw_request', 'check_contact',
    ]);
    expect(backend.tools.find(({ name }: { name: string }) => name === 'check_contact').parameters.properties)
      .toEqual({ part: { type: 'string', enum: ['address', 'callback'] } });
    for (const tool of backend.tools) {
      expect(tool.strict).toBe(true);
      for (const field of ['name', 'address', 'phone']) {
        expect(tool.parameters.properties).not.toHaveProperty(field);
      }
      expect(tool.parameters.additionalProperties).toBe(false);
      expect(tool.parameters.required).toEqual(Object.keys(tool.parameters.properties));
    }
  });

  it('puts leak severity before scheduling and models short, conversational questions', async () => {
    await post(request({ sector: 'plombier', sdp }));
    const { session } = create.mock.calls[0][0];
    for (const prompt of [session.instructions, session.delegation.responses.instructions]) {
      expect(prompt).toContain('précise le débit avant de demander le créneau');
      expect(prompt).toContain('Si le débit est déjà clair, ne repose pas la question');
      expect(prompt).toContain('Demande le créneau seulement s’il manque');
    }

    const replies = Array.from(session.instructions.matchAll(/^Julien : « (.+) »$/gm), ([, reply]) => reply);
    expect(replies.slice(0, 5)).toEqual([
      'Ça coule beaucoup ou c’est plutôt du goutte-à-goutte ?',
      'Vous voudriez qu’on passe quand ?',
      'Vous pouvez me donner votre adresse ?',
      'C’est dans quelle ville ?',
      'Je peux vous joindre à quel numéro ?',
    ]);
  });

  it.each(['gpt-live-1.2', 'gpt-live-1'])('requires a separate phone read-back before moving on with %s', async model => {
    const original = settings.OPENAI_LIVE_MODEL;
    try {
      settings.OPENAI_LIVE_MODEL = model;
      expect((await post(request({ sector: 'plombier', sdp }))).status).toBe(201);
      const { session } = create.mock.calls[0][0];
      const backend = session.delegation.responses.instructions;
      for (const prompt of [session.instructions, backend]) {
        expect(prompt).toContain('Je vous relis votre numéro');
        expect(prompt).toContain('C’est bien ça ?');
        expect(prompt).toContain('cinq groupes de deux chiffres');
        expect(prompt).toContain('attends la réponse avant de demander le nom ou de conclure');
        expect(prompt).toContain('Toute correction du numéro annule la confirmation précédente');
        expect(prompt).toContain('Relis le numéro corrigé en entier');
        expect(prompt).toContain('Ce oui ne confirme jamais un rendez-vous');
        expect(prompt).not.toContain('Ne répète pas les coordonnées');
      }
      expect(backend).toContain('Si valid_number');
      expect(backend).toContain('sans reproduire les chiffres');
    } finally {
      settings.OPENAI_LIVE_MODEL = original;
    }
  });

  it('leaves spoken replies to Julien and avoids a second acknowledgement after delegation', async () => {
    await post(request({ sector: 'plombier', sdp }));
    const { session } = create.mock.calls[0][0];
    expect(session.instructions).toContain('Une seule réponse par tour');
    expect(session.instructions).toContain('Ne dis jamais « Je vous écoute », « Je regarde » ou « Je vérifie le numéro »');
    expect(session.instructions).toContain('Attends le résultat en silence');
    expect(session.instructions).toContain('Commence directement par la question utile ou la relecture');
    expect(session.instructions).toContain('remercie une seule fois');
    expect(session.instructions).toContain('Si elle coupe la relecture du numéro');
    expect(session.instructions).not.toMatch(/j’ai tout noté|il faudra vérifier|je regarde ça/i);
    expect(session.delegation.responses.instructions).toContain('sans rédiger de réplique');
  });

  it('accepts a built-in plumber voice and rejects browser voice overrides', async () => {
    const original = settings.OPENAI_PLUMBER_VOICE;
    try {
      settings.OPENAI_PLUMBER_VOICE = 'sillage';
      expect((await post(request({ sector: 'plombier', sdp, voice: 'other' }))).status).toBe(400);
      expect((await post(request({ sector: 'plombier', sdp }))).status).toBe(201);
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0].session.audio.output.voice).toBe('sillage');
    } finally {
      settings.OPENAI_PLUMBER_VOICE = original;
    }
  });

  it.each(['voxflow', 'sante', 'btp'])('exchanges SDP with a server-owned GPT-Live configuration for %s', async (sector) => {
    const response = await post(request({ sector, sdp }));
    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.text();
    expect(JSON.parse(body)).toEqual(result);
    const config = create.mock.calls[0][0];
    expect(config.transport).toEqual({ type: 'webrtc', sdp });
    expect(config.session).toMatchObject({
      model: 'gpt-live-1.2',
      store: false,
      speech_eagerness: 'low',
      audio: { output: { voice: 'brise' } },
      delegation: { type: 'responses', responses: { model: 'gpt-5.6-terra' } },
    });
    expect(config.session.instructions).toContain('Délègue au backend');
    expect(config.session.instructions).not.toContain('SpawnThinking');
    for (const instructions of [config.session.instructions, config.session.delegation.responses.instructions]) {
      expect(instructions).toContain('N’emploie jamais les mots « simulation », « fictif » ou leurs variantes');
      expect(instructions).toContain('Ne prétends jamais qu’un rendez-vous est réservé');
      expect(instructions).toContain('Ne redemande ni le jour ni l’heure');
    }
    if (sector === 'sante') {
      expect(config.session.instructions).toContain('serviceType « pansement » et dateTime « demain matin »');
    }
    expect(JSON.stringify(config.session.input)).toContain('Bonjour');
    expect(JSON.stringify([config.session.input, config.session.delegation.responses.tools])).not.toMatch(/simul|ficti/i);
    expect(config.session.delegation.responses.instructions).toContain('Starter 99/mois');
    expect(config.session.client.data_channel.allowed_client_events).not.toContain('session.update');
    expect(body).not.toContain('sk-test-demo');
  });

  it.each([{}, null, [], { sector: 'unknown', sdp }, { sector: 'btp', sdp: 'invalid' }, { sector: 'btp', sdp, model: 'untrusted-model' }, '{broken'])('rejects malformed or caller-controlled session configuration: %j', async (body) => {
    const response = await post(request(body));
    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects oversized input before reaching OpenAI', async () => {
    expect((await post(request({ sector: 'btp', sdp: 'v=0 m=audio' + 'x'.repeat(70_000) }))).status).toBe(413);
    expect(create).not.toHaveBeenCalled();
  });

  it.each([null, 'https://unrelated.example'])('rejects missing or cross-site origins: %s', async (origin) => {
    expect((await post(request({ sdp }, origin))).status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('returns a setup error without contacting OpenAI for placeholder credentials', async () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-proj-xxxxxxxx');
    const response = await post(request());
    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe('CONFIG_ERROR');
    expect(create).not.toHaveBeenCalled();
  });

  it('limits anonymous session starts and allows a new time window', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    for (let i = 0; i < 3; i++) expect((await post(request())).status).toBe(201);
    const limited = await post(request());
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('600');
    expect(create).toHaveBeenCalledTimes(3);
    clock.mockReturnValue(1_600_001);
    expect((await post(request())).status).toBe(201);
  });

  it('caps total session starts even when forwarded IPs change', async () => {
    for (let i = 0; i < 30; i++) expect((await post(request({ sdp }, undefined, `192.0.2.${i}`))).status).toBe(201);
    expect((await post(request({ sdp }, undefined, '192.0.2.100'))).status).toBe(429);
  });

  it('does not expose provider error details or secrets', async () => {
    const { default: OpenAI } = await import('openai');
    create.mockRejectedValue(new OpenAI.APIError(429, { code: 'insufficient_quota' }, 'Private provider diagnostics sk-sensitive', new Headers()));
    const response = await post(request());
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error).toBe('QUOTA_EXHAUSTED');
    expect(JSON.stringify(body)).not.toMatch(/sk-sensitive|Private provider/);
  });

  it('handles connection failures without a scripted fallback', async () => {
    create.mockRejectedValue(new Error('Private network details'));
    const response = await post(request());
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: 'CONNECTION_ERROR' });
  });
});
