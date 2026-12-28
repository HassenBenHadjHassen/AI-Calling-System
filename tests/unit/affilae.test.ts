import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import Stripe from 'stripe';
import { POST as consent } from '@/app/api/affilae/route';
import { POST as checkout } from '@/app/api/stripe/checkout/route';
import { POST as webhook } from '@/app/api/stripe/webhook/route';
import { AFFILAE_COOKIE } from '@/lib/services/affilae';

const origin = 'https://example.com';
const clickId = 'a'.repeat(24);
const key = 'b'.repeat(24) + '-' + 'c'.repeat(24);
const secret = 'whsec_test';
const stripe = new Stripe('sk_test_example');

vi.mock('@/lib/env', () => ({ env: { APP_URL: 'https://example.com' } }));
vi.mock('@/lib/db', () => ({ db: {} }));
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/stripe/client', () => ({ getStripeClient: () => stripe, isStripeConfigured: () => true }));
vi.mock('@/lib/services/stripe-config.service', async () => {
  const { STRIPE_PLANS } = await import('@/lib/stripe/plans');
  return { StripeConfigService: { getPlans: () => STRIPE_PLANS, getConfig: () => ({ stripeWebhookSecret: 'whsec_test' }) } };
});

function request(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(origin + path, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

const invoice = {
  status: 'paid', livemode: false, currency: 'eur', billing_reason: 'subscription_create',
  amount_paid: 10788, total_excluding_tax: 8990,
  parent: { subscription_details: { subscription: 'sub_123', metadata: { affilaeClickId: clickId } } },
};

function payment(fields: object = {}, signatureValid = true) {
  const payload = JSON.stringify({
    id: 'evt_1', type: 'invoice.payment_succeeded', data: { object: { ...invoice, ...fields } },
  });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: signatureValid ? secret : 'invalid' });
  return webhook(new NextRequest(origin + '/api/stripe/webhook', {
    method: 'POST', headers: { 'stripe-signature': signature }, body: payload,
  }));
}

beforeEach(() => {
  vi.stubEnv('AFFILAE_MODE', 'test');
  vi.stubEnv('AFFILAE_CONVERSION_KEY', key);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Affilae subscription tracking', () => {
  it('stores the click only after consent and removes it on withdrawal', async () => {
    const response = await consent(request('/api/affilae', { clickId }));
    expect(response.cookies.get(AFFILAE_COOKIE)).toMatchObject({
      value: clickId, secure: true, httpOnly: true, sameSite: 'lax', path: '/', maxAge: 45 * 86400,
    });
    const removed = await consent(request('/api/affilae', { clickId: null }));
    expect(removed.cookies.get(AFFILAE_COOKIE)?.maxAge).toBe(0);
    expect((await consent(request('/api/affilae', { clickId: 'invalid' }))).status).toBe(400);
    expect((await consent(request('/api/affilae', { clickId }, { origin: 'https://other.example' }))).status).toBe(403);
  });

  it('uses the cookie over the request body and attaches the click to the subscription', async () => {
    const create = vi.spyOn(stripe.checkout.sessions, 'create').mockResolvedValue({
      id: 'cs_test', url: 'https://checkout.stripe.com/test',
    } as Stripe.Response<Stripe.Checkout.Session>);
    const body = { planId: 'pro', interval: 'annual', affilaeClickId: 'f'.repeat(24) };
    await checkout(request('/api/stripe/checkout', body, { cookie: AFFILAE_COOKIE + '=' + clickId }));
    expect(create.mock.calls[0][0]?.subscription_data?.metadata).toMatchObject({ affilaeClickId: clickId });
    await checkout(request('/api/stripe/checkout', body));
    expect(create.mock.calls[1][0]?.subscription_data?.metadata).not.toHaveProperty('affilaeClickId');
  });

  it('sends the net EUR amount with a stable subscription ID on retries', async () => {
    expect((await payment()).status).toBe(200);
    expect((await payment()).status).toBe(200);
    const calls = vi.mocked(fetch).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][0]).toEqual(calls[1][0]);
    const url = new URL(String(calls[0][0]));
    expect(url.origin).toBe('https://lb.affilae.com');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      id: 'sub_123', amount: '89.90', currency: 'EUR', payment: 'stripe', cids: clickId, key,
    });
  });

  it('ignores renewals, unpaid invoices, free invoices, direct purchases and the wrong Stripe mode', async () => {
    for (const fields of [
      { billing_reason: 'subscription_cycle' }, { status: 'open' }, { amount_paid: 0 },
      { parent: null }, { livemode: true }, { currency: 'usd' },
    ]) expect((await payment(fields)).status).toBe(200);
    expect((await payment({}, false)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns a retryable failure without exposing the conversion key', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error(key));
    const response = await payment();
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain(key);
  });
});
