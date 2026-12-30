import { describe, expect, it } from 'vitest';
import { createPlumberRequests } from '@/lib/plumber-requests';

const quote = {
  reference: '', project: 'remplacer les robinets de jardin', quantity: '6', dimensions: '20 cm', timeframe: 'en juin',
};
const visit = { reference: '', problem: 'fuite sous l’évier', preferredTime: 'vendredi en fin de journée' };

describe('Plumber call summaries', () => {
  it('updates just the quantity, then just the measurement of the same quote', () => {
    const apply = createPlumberRequests();
    const { reference } = apply('note_quote', quote)!.output;
    const correction = { reference, project: '', quantity: '7', dimensions: '', timeframe: '' };
    const updated = apply('note_quote', correction)!;
    expect(updated.actions).toEqual([expect.objectContaining({
      id: reference, detail: 'remplacer les robinets de jardin · Quantité : 7 · 20 cm · en juin',
    })]);
    const resized = apply('note_quote', { ...correction, quantity: '', dimensions: '25 cm' })!;
    expect(resized.actions[0].detail).toContain('Quantité : 7 · 25 cm · en juin');
  });

  it('keeps independent requests and withdraws only an existing local reference', () => {
    const apply = createPlumberRequests();
    const first = apply('note_visit', visit)!;
    const second = apply('note_callback', { reference: '', reason: 'ma facture' })!;
    expect(second.actions).toHaveLength(2);
    const reference = second.output.reference;
    expect(apply('note_visit', { ...visit, reference })).toBeNull();
    expect(apply('withdraw_request', { reference: '' })).toBeNull();
    expect(apply('withdraw_request', { reference })).toEqual({
      actions: first.actions, output: { status: 'withdrawn', reference, externalAction: false },
    });
    expect(apply('withdraw_request', { reference })).toBeNull();
    expect(apply('note_quote', quote)!.output.reference).not.toBe(reference);
    expect(createPlumberRequests()('withdraw_request', { reference: first.output.reference })).toBeNull();
  });

  it.each([
    ['note_visit', { ...visit, problem: '' }],
    ['note_visit', { ...visit, preferredTime: ' ' }],
    ['note_quote', { ...quote, reference: 'unknown' }],
    ['note_quote', { ...quote, quantity: '110 cm' }],
    ['note_quote', { ...quote, project: '' }],
    ['note_callback', { reference: '', reason: '06 00 00 00 00' }],
    ['note_callback', { reference: '', reason: 'ma facture', extra: 'unexpected' }],
    ['note_callback', { reference: '', reason: 7 }],
    ['send_quote_sms', { projectType: 'évier' }],
  ] as const)('rejects invalid or unrelated tools without changing the summary (%s)', (name, args) => {
    const apply = createPlumberRequests();
    expect(apply(name, args)).toBeNull();
    expect(apply('note_visit', visit)!.actions).toHaveLength(1);
  });
});
