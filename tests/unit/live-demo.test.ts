import { describe, expect, it } from 'vitest';
import { appendTranscript, getDemoAction, type DemoMessage } from '@/lib/live-demo';

describe('GPT-Live demo events', () => {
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
