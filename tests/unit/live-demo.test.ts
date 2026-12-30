import { describe, expect, it } from 'vitest';
import { appendTranscript, createDemoToolHandler, getDemoAction, type DemoMessage } from '@/lib/live-demo';

describe('GPT-Live demo events', () => {
  it('checks incomplete contact details without adding them to the request cards', () => {
    const plumber = createDemoToolHandler('plombier');
    const visit = plumber('note_visit', JSON.stringify({
      reference: '', problem: 'fuite', preferredTime: 'vendredi',
    }), '1')!;
    const address = plumber('check_contact', '{"part":"address"}', '2', 'Vingt.')!;
    expect(address.output).toEqual({ status: 'missing_street' });
    const short = plumber('check_contact', '{"part":"callback"}', '3', '25 44 88 90')!;
    expect(short.output).toEqual({ status: 'invalid_number', digitCount: 8 });
    expect(short.actions).toEqual(visit.actions);
    expect(plumber('check_contact', '{"part":"callback","phone":"123"}', '4')).toBeNull();
    expect(createDemoToolHandler('btp')('check_contact', '{"part":"callback"}', '5')).toBeNull();
  });

  it.each(['01 23 45 67 89', '+33 1 23 45 67 89', '0033 1 23 45 67 89'])('accepts a complete French number (%s)', number => {
    const result = createDemoToolHandler('plombier')('check_contact', '{"part":"callback"}', '1', number);
    expect(result?.output).toEqual({ status: 'valid_number' });
  });

  it('keeps phone checks private and independent of a visit and an additional callback', () => {
    const plumber = createDemoToolHandler('plombier');
    plumber('note_visit', JSON.stringify({
      reference: '', problem: 'fuite sous l’évier', preferredTime: 'vendredi en fin de journée',
    }), '1');
    const check = (id: string, input: string) => plumber('check_contact', '{"part":"callback"}', id, input)!;
    expect(check('2', '01 99 00 04').output).toEqual({ status: 'invalid_number', digitCount: 8 });
    expect(check('3', '01 99 00 04 01').output).toEqual({ status: 'valid_number' });
    const callback = plumber('note_callback', JSON.stringify({ reference: '', reason: 'ma facture' }), '4')!;
    expect(check('5', 'Non, ça finit par zéro deux.').output).toEqual({ status: 'check_spoken_digits' });
    const corrected = check('6', '01 99 00 04 02');
    expect(corrected.output).toEqual({ status: 'valid_number' });
    expect(corrected.actions).toEqual(callback.actions);
    expect(corrected.actions.map(action => action.detail)).toEqual([
      'fuite sous l’évier · vendredi en fin de journée', 'ma facture',
    ]);
  });

  it('isolates plumbing tools from the other scenarios and rejects malformed payloads', () => {
    const plumber = createDemoToolHandler('plombier');
    const regular = createDemoToolHandler('btp');
    const args = JSON.stringify({ reference: '', reason: 'ma facture' });
    expect(plumber('note_callback', '{', '1')).toBeNull();
    expect(plumber('note_callback', '[]', '2')).toBeNull();
    expect(plumber('send_quote_sms', '{}', '3')).toBeNull();
    expect(plumber('note_callback', args, '4')?.actions[0].detail).toBe('ma facture');
    expect(regular('note_callback', args, '5')).toBeNull();
    const first = regular('send_quote_sms', '{}', '6');
    const second = regular('book_appointment', '{}', '7');
    expect(first?.actions).toHaveLength(1);
    expect(second?.actions.map(action => action.id)).toEqual(['7', '6']);
  });

  it('joins fragments for each speaker during overlapping speech', () => {
    let messages: DemoMessage[] = [];
    messages = appendTranscript(messages, 'user', 'Bonjour', 0, 400, 'user1');
    messages = appendTranscript(messages, 'ai', 'Bienvenue', 100, 500, 'ai1');
    messages = appendTranscript(messages, 'user', ' à vous', 400, 800, 'user2');
    messages = appendTranscript(messages, 'ai', ' chez VoxFlow.', 500, 1000, 'ai2');
    expect(messages.map((message) => message.text)).toEqual(['Bonjour à vous', 'Bienvenue chez VoxFlow.']);
  });
  it('starts a new message after a pause and ignores empty fragments', () => {
    const messages = appendTranscript([], 'ai', 'Bonjour.', 0, 400, 'ai1');
    expect(appendTranscript(messages, 'ai', '', 1000, 1000, 'empty')).toBe(messages);
    expect(appendTranscript(messages, 'ai', 'Que souhaitez-vous ?', 3000, 4000, 'ai2')).toHaveLength(2);
  });
  it.each(['book_appointment', 'send_quote_sms', 'trigger_urgent_alert', 'request_human_callback'])('labels %s as a simulation', (tool) => {
    expect(getDemoAction(tool, {})?.label).toMatch(/simul/);
  });
  it('rejects unknown tools and safely handles invalid argument fields', () => {
    expect(getDemoAction('send_real_sms', {})).toBeNull();
    expect(getDemoAction('send_quote_sms', { projectType: { bad: true } })?.detail).toBe('Projet de travaux');
  });
});
