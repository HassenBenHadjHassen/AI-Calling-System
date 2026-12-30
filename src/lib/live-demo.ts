import { checkPlumberContact, createPlumberRequests } from './plumber-requests';

export const DEMO_DURATION_SECONDS = 180;

export const DEMO_SECTORS = [
  {
    id: 'voxflow', name: 'Découvrir VoxFlow AI', business: 'Standard VoxFlow AI', icon: '⚡',
    description: 'Accueil téléphonique et présentation de nos services',
    greeting: 'Bonjour, vous êtes bien chez VoxFlow. Comment puis-je vous aider ?',
    prompts: ['Comment fonctionne votre accueil téléphonique pour mon entreprise ?', 'Quels sont vos tarifs et comment démarrer ?', 'J’aimerais être rappelé au sujet de vos services.'],
  },
  {
    id: 'sante', name: 'Santé & soins à domicile', business: 'Cabinet de soins — démo', icon: '🏥',
    description: 'Accueil des patients et demandes de rendez-vous',
    greeting: 'Bonjour, ici le cabinet de soins. Que puis-je faire pour vous ?',
    prompts: ['Je voudrais organiser des soins à domicile demain matin.', 'J’ai une ordonnance pour des pansements, comment prendre rendez-vous ?', 'Le cabinet pourrait-il me rappeler ?'],
  },
  {
    id: 'btp', name: 'Bâtiment & artisans', business: 'Entreprise de rénovation — démo', icon: '🏗️',
    description: 'Qualification des travaux et demandes de devis',
    greeting: 'Bonjour, ici l’entreprise de rénovation. Quel est votre projet ?',
    prompts: ['Je souhaite un devis pour rénover une salle de bain de 15 m².', 'Comment transmettre les photos de mon chantier ?', 'Je voudrais prendre rendez-vous avec un artisan.'],
  },
  {
    id: 'plombier', name: 'Plombier', business: 'Standard de plomberie', icon: '🔧',
    description: 'Interventions, devis et rappels',
    greeting: 'Bonjour, qu’est-ce que je peux faire pour vous ?',
    prompts: [
      'J’ai une fuite sous l’évier. Vous pouvez passer vendredi en fin de journée ?',
      'Je voudrais un devis pour remplacer six robinets de jardin en juin.',
      'Vous pourriez me rappeler au sujet de ma facture ?',
    ],
  },
] as const;

export type DemoSector = (typeof DEMO_SECTORS)[number]['id'];
export type DemoAction = { icon: string; label: string; detail: string };
export type DemoMessage = { id: string; speaker: 'user' | 'ai'; text: string; endMs?: number };

// These actions illustrate a workflow in this browser only. They never call the
// application's real appointment, SMS, alert, or customer intake services.
export function getDemoAction(name: string, args: Record<string, unknown>): DemoAction | null {
  const value = (key: string, fallback: string) =>
    typeof args[key] === 'string' && args[key].trim() ? args[key].slice(0, 240) : fallback;
  switch (name) {
    case 'book_appointment':
      return { icon: '📅', label: 'Demande de rendez-vous simulée', detail: `${value('dateTime', 'Créneau à convenir')} • ${value('serviceType', 'Prestation à préciser')}` };
    case 'send_quote_sms':
      return { icon: '📱', label: 'Envoi du lien devis simulé', detail: value('projectType', 'Projet de travaux') };
    case 'trigger_urgent_alert':
      return { icon: '🔔', label: 'Alerte équipe simulée', detail: value('reason', 'Demande prioritaire') };
    case 'request_human_callback':
      return { icon: '📞', label: 'Demande de rappel simulée', detail: value('topic', 'Présentation des services VoxFlow AI') };
    default: return null;
  }
}

export function createDemoToolHandler(sector: DemoSector) {
  const plumberRequests = sector === 'plombier' ? createPlumberRequests() : null;
  let actions: (DemoAction & { id: string })[] = [];

  return (name: string, raw: string, id: string, latestInput = '') => {
    let args: unknown;
    try { args = JSON.parse(raw); } catch { return null; }
    if (!args || typeof args !== 'object' || Array.isArray(args)) return null;
    const fields = args as Record<string, unknown>;
    if (plumberRequests && name === 'check_contact') {
      if (Object.keys(fields).length !== 1) return null;
      const output = checkPlumberContact(fields.part, latestInput);
      return output ? { output, actions } : null;
    }
    if (plumberRequests) {
      const result = plumberRequests(name, fields);
      if (result) actions = result.actions;
      return result;
    }
    const action = getDemoAction(name, fields);
    if (!action) return null;
    actions.unshift({ ...action, id });
    return {
      actions: [...actions],
      output: { status: 'displayed', message: 'Demande affichée dans le navigateur uniquement. Aucune transmission externe.' },
    };
  };
}

// Live fragments have no transcript.done event. Track each speaker separately
// because full-duplex speech can overlap.
export function appendTranscript(
  messages: DemoMessage[], speaker: DemoMessage['speaker'], delta: string,
  startMs: number, endMs: number, id: string,
): DemoMessage[] {
  if (!delta) return messages;
  let index = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].speaker === speaker && messages[i].endMs !== undefined) { index = i; break; }
  }
  const previous = messages[index];
  if (previous && previous.endMs !== undefined && startMs - previous.endMs < 1500) {
    return messages.map((message, i) => i === index ? { ...message, text: message.text + delta, endMs } : message);
  }
  return [...messages, { id, speaker, text: delta, endMs }];
}
