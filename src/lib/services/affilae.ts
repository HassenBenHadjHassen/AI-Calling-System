import type Stripe from 'stripe';

export const AFFILAE_COOKIE = '__Host-voxflow-aecid';
export const AFFILAE_DAYS = 45;

export function isClickId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
}

// Explicit modes keep Stripe test payments out of the production program.
export function affilaeConfig() {
  const mode = process.env.AFFILAE_MODE;
  const key = process.env.AFFILAE_CONVERSION_KEY?.trim();
  if ((mode !== 'test' && mode !== 'live') || !key || !/^[a-f0-9]{24}-[a-f0-9]{24}$/i.test(key)) return null;
  return { key, live: mode === 'live' };
}

export class AffilaeDeliveryError extends Error {
  constructor() {
    super('Échec de transmission de la conversion à Affilae.');
  }
}

// Stripe snapshots subscription metadata on the invoice. Older webhook versions
// expose the same details at the top level, before the parent object was added.
type Invoice = Stripe.Invoice & {
  subscription?: string | Stripe.Subscription | null;
  subscription_details?: { metadata: Stripe.Metadata | null } | null;
};

export async function reportSubscription(invoice: Invoice) {
  const config = affilaeConfig();
  if (!config || invoice.livemode !== config.live || invoice.status !== 'paid' ||
      invoice.billing_reason !== 'subscription_create' || invoice.amount_paid <= 0 ||
      invoice.currency !== 'eur') return;

  const details = invoice.parent?.subscription_details;
  const clickId = (details?.metadata ?? invoice.subscription_details?.metadata)?.affilaeClickId;
  if (!isClickId(clickId)) return;

  const subscription = details?.subscription ?? invoice.subscription;
  const subscriptionId = typeof subscription === 'string' ? subscription : subscription?.id;
  const amount = invoice.total_excluding_tax;
  if (!subscriptionId || amount == null || !Number.isSafeInteger(amount)) throw new AffilaeDeliveryError();
  if (amount <= 0) return;

  // Affilae deduplicates the order ID per rule, including Stripe webhook retries.
  const endpoint = new URL('https://lb.affilae.com/');
  endpoint.search = new URLSearchParams({
    key: config.key,
    id: subscriptionId,
    cids: clickId,
    amount: (amount / 100).toFixed(2),
    currency: 'EUR',
    payment: 'stripe',
  }).toString();

  try {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new AffilaeDeliveryError();
  } catch {
    // Never log a provider URL containing the conversion key or click ID.
    throw new AffilaeDeliveryError();
  }
}
