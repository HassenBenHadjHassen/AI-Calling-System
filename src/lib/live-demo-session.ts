import type { FunctionTool, MediaSessionConfig } from 'openai/resources/live/live';
import { DEMO_SECTORS, type DemoSector } from './live-demo';
import { env } from './env';
import { StripeConfigService } from './services/stripe-config.service';

function demoTool(name: string, description: string, fields: Record<string, string>): FunctionTool {
  return {
    type: 'function', name, description, strict: true,
    parameters: {
      type: 'object', additionalProperties: false,
      properties: Object.fromEntries(Object.entries(fields).map(([key, detail]) => [key, { type: 'string', description: detail }])),
      required: Object.keys(fields),
    },
  };
}

const tools: FunctionTool[] = [
  demoTool('book_appointment', 'Illustrer une demande de rendez-vous. Aucun agenda réel n’est consulté ou modifié.', { dateTime: 'Créneau souhaité fictif', serviceType: 'Type de prestation' }),
  demoTool('send_quote_sms', 'Illustrer l’envoi d’un lien devis. Aucun SMS réel n’est envoyé.', { projectType: 'Nature et dimensions approximatives du projet' }),
  demoTool('trigger_urgent_alert', 'Illustrer une alerte à une équipe. Aucune notification réelle.', { reason: 'Motif de la demande prioritaire fictive' }),
  demoTool('request_human_callback', 'Illustrer une demande de rappel. Aucun rappel réel n’est programmé.', { topic: 'Objet du rappel fictif' }),
];

export function buildLiveDemoSession(sectorId: DemoSector): MediaSessionConfig {
  const sector = DEMO_SECTORS.find((item) => item.id === sectorId)!;
  const config = StripeConfigService.getConfig();
  const facts = `VoxFlow AI propose l’accueil téléphonique automatisé, la qualification des appels, les demandes de rendez-vous, les liens de devis et le suivi SMS.
Les scénarios présentés sont la santé et les soins à domicile, le bâtiment et les artisans, et l’accueil général des entreprises.
Tarifs configurés en euros HT : Starter ${config.starterMonthlyPrice}/mois pour ${config.starterMinutes} minutes ; Pro ${config.proMonthlyPrice}/mois pour ${config.proMinutes} minutes ; Entreprise ${config.enterpriseMonthlyPrice}/mois pour ${config.enterpriseMinutes} minutes.
Tarifs mensuels avec facturation annuelle : Starter ${config.starterAnnualPrice}, Pro ${config.proAnnualPrice}, Entreprise ${config.enterpriseAnnualPrice}. Les modalités sont à vérifier sur la page tarifs.
Le projet dispose d’un agenda interne et d’une intégration Google Calendar configurable. Ne promets pas une intégration Doctolib ou Outlook disponible, un hébergement en France, une certification ou un délai de mise en service garanti.
Pour une demande commerciale réelle, invite le visiteur à consulter /contact ou /pricing. Le démonstrateur ne conserve aucune demande commerciale.`;
  const demoRules = `C’est une démonstration publique avec des informations fictives uniquement. Ne demande pas de vrais noms, numéros, adresses ou données de santé.
Les outils affichent uniquement des simulations dans le navigateur. N’annonce jamais un rendez-vous réservé, un SMS envoyé, une alerte transmise ou un rappel programmé réellement. Dis explicitement « dans cette simulation ».
Ne donne pas de diagnostic ni de conseil médical personnalisé. Si une personne décrit une urgence réelle, indique que la démo ne peut pas lui porter assistance et qu’elle doit contacter les services d’urgence, sans prétendre alerter un soignant.
Pour un rendez-vous fictif, clarifie la prestation et le créneau souhaité avant book_appointment. Pour un devis fictif, clarifie le projet avant send_quote_sms. Utilise request_human_callback pour une simulation de rappel et trigger_urgent_alert uniquement pour une simulation d’alerte.
Réponds uniquement avec les faits disponibles, sans inventer de disponibilités, de remises ou de fonctionnalités.`;

  return {
    model: env.OPENAI_LIVE_MODEL, store: false,
    audio: { output: { voice: 'marin' } },
    instructions: `Tu es l’assistante vocale IA de la démonstration VoxFlow AI. Scénario : ${sector.name}.
Parle français avec chaleur, en une ou deux phrases par intervention. Écoute les interruptions et pose une question à la fois.
${demoRules}\n${facts}
Pour les tarifs, les questions détaillées sur les services et toute action de démonstration, Generate <|SpawnThinking|> pour demander l’aide du backend.`,
    input: [{ role: 'developer', content: [{ type: 'input_text', text: `Ouvre la conversation maintenant. ${sector.greeting} Précise brièvement que les actions sont simulées.` }] }],
    client: { data_channel: { allowed_client_events: ['response.item.create', 'response.create', 'session.close'] } },
    delegation: {
      type: 'responses',
      responses: {
        model: env.OPENAI_LIVE_BACKEND_MODEL,
        instructions: `${facts}\n${demoRules}\nScénario actuel : ${sector.name}. Fournis une réponse française concise, adaptée à une conversation orale.`,
        reasoning: { effort: 'medium' }, max_output_tokens: 4096,
        parallel_tool_calls: false, tools,
      },
    },
  };
}
