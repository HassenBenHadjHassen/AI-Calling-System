import { NextRequest, NextResponse } from 'next/server';
import { StripeService } from '@/lib/services/stripe.service';
import { AffilaeDeliveryError } from '@/lib/services/affilae';
import { logger } from '@/lib/logger';

export const instant = false;

export async function POST(req: NextRequest) {
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    logger.warn('[Stripe Webhook] Missing stripe-signature header');
    return NextResponse.json(
      { error: 'En-tête stripe-signature manquant' },
      { status: 400 }
    );
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch (err) {
    logger.error('[Stripe Webhook] Failed to read raw body', { err });
    return NextResponse.json({ error: 'Corps de requête illisible' }, { status: 400 });
  }

  try {
    const result = await StripeService.handleWebhook(rawBody, signature);
    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AffilaeDeliveryError) {
      logger.error('[Stripe Webhook] Affilae conversion failed');
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    logger.error('[Stripe Webhook Error]', { message: err instanceof Error ? err.message : 'Erreur interne' });
    return NextResponse.json(
      { error: 'Échec du traitement de la notification Stripe' },
      { status: 400 }
    );
  }
}
