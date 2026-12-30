import type { DemoAction } from './live-demo';

const reference = 'Vide pour créer une demande. Pour une correction, référence reçue lors de la création.';

export const plumberTools = {
  note_quote: {
    label: 'Demande de devis', icon: '📋',
    fields: {
      reference, project: 'Objet et opération demandée, sans quantité, dimensions ni date',
      quantity: 'Nombre d’éléments en chiffres', dimensions: 'Mesure avec son unité', timeframe: 'Période souhaitée',
    },
  },
  note_visit: {
    label: 'Demande d’intervention', icon: '🔧',
    fields: { reference, problem: 'Problème et précisions', preferredTime: 'Créneau souhaité' },
  },
  note_callback: {
    label: 'Demande de rappel', icon: '📞',
    fields: { reference, reason: 'Motif du rappel' },
  },
  withdraw_request: {
    label: 'Retrait d’une demande', icon: '',
    fields: { reference: 'Référence exacte de la demande à retirer de cet écran uniquement' },
  },
};

type Tool = keyof typeof plumberTools;
type Request = { tool: Tool; fields: Record<string, string> };
const privateDetails = /@|(?:\d[ .-]?){9,}|https?:|\b(?:digicode|code d’accès|iban|mot de passe)\b/i;

// Keep references local to one call. A correction can only change the fields
// supplied for a matching request, even if several tool events arrive together.
export function createPlumberRequests() {
  const requests = new Map<string, Request>();
  let next = 1;

  function card([id, { tool, fields }]: [string, Request]): DemoAction & { id: string } {
    const { label, icon } = plumberTools[tool];
    const detail = [
      fields.project || fields.problem || fields.reason,
      fields.quantity && 'Quantité : ' + fields.quantity, fields.dimensions, fields.timeframe || fields.preferredTime,
    ].filter(Boolean).join(' · ');
    return { id, label, icon, detail };
  }

  return (name: string, args: Record<string, unknown>) => {
    if (!Object.hasOwn(plumberTools, name)) return null;
    const tool = name as Tool;
    const keys = Object.keys(plumberTools[tool].fields);
    if (Object.keys(args).length !== keys.length) return null;
    const changes: Record<string, string> = {};
    for (const key of keys) {
      const value = args[key];
      if (typeof value !== 'string' || value.length > 240 || privateDetails.test(value)) return null;
      if (key !== 'reference' && value.trim()) changes[key] = value.trim();
    }

    const target = String(args.reference).trim();
    const id = target || 'D' + next;
    if (tool === 'withdraw_request') {
      if (!target || !requests.delete(target)) return null;
    } else {
      const previous = requests.get(id);
      if (target && previous?.tool !== tool) return null;
      if (!Object.keys(changes).length || (changes.quantity && !/^[1-9]\d{0,2}$/.test(changes.quantity))) return null;
      const fields = { ...previous?.fields, ...changes };
      if (tool === 'note_quote' && !fields.project) return null;
      if (tool === 'note_visit' && (!fields.problem || !fields.preferredTime)) return null;
      if (tool === 'note_callback' && !fields.reason) return null;
      requests.set(id, { tool, fields });
      if (!target) next++;
    }
    return {
      actions: Array.from(requests, card),
      output: { status: tool === 'withdraw_request' ? 'withdrawn' : 'displayed', reference: id, externalAction: false },
    };
  };
}
