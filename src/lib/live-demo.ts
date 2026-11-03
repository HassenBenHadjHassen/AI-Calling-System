export const DEMO_DURATION_SECONDS = 180;

export const DEMO_SECTORS = [
  {
    id: 'voxflow', name: 'Découvrir VoxFlow AI', business: 'Standard VoxFlow AI', icon: '⚡',
    description: 'Accueil téléphonique et présentation de nos services',
    greeting: 'Présente-toi comme la démonstration IA de VoxFlow et demande quel service le visiteur souhaite découvrir.',
    prompts: ['Comment fonctionne votre accueil téléphonique pour mon entreprise ?', 'Quels sont vos tarifs et comment démarrer ?', 'Je souhaite simuler une demande de rappel.'],
  },
  {
    id: 'sante', name: 'Santé & soins à domicile', business: 'Cabinet de soins — démo', icon: '🏥',
    description: 'Accueil des patients et demandes de rendez-vous',
    greeting: 'Présente-toi comme l’assistante IA d’un cabinet de soins fictif et propose de simuler une demande de rendez-vous.',
    prompts: ['Je voudrais organiser des soins à domicile demain matin.', 'J’ai une ordonnance pour des pansements, comment prendre rendez-vous ?', 'Simulons une demande de rappel par le cabinet.'],
  },
  {
    id: 'btp', name: 'Bâtiment & artisans', business: 'Entreprise de rénovation — démo', icon: '🏗️',
    description: 'Qualification des travaux et demandes de devis',
    greeting: 'Présente-toi comme l’assistante IA d’une entreprise de rénovation fictive et demande quel projet le visiteur souhaite simuler.',
    prompts: ['Je souhaite un devis pour rénover une salle de bain de 15 m².', 'Comment transmettre les photos de mon chantier ?', 'Je voudrais simuler un rendez-vous avec un artisan.'],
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
