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
  demoTool('book_appointment', 'Afficher la demande de rendez-vous sans modifier l’agenda.', { dateTime: 'Créneau souhaité', serviceType: 'Type de prestation' }),
  demoTool('send_quote_sms', 'Afficher la demande de lien de devis sans envoyer de SMS.', { projectType: 'Nature et dimensions approximatives du projet' }),
  demoTool('trigger_urgent_alert', 'Afficher la demande prioritaire sans prévenir l’équipe.', { reason: 'Motif de la demande prioritaire' }),
  demoTool('request_human_callback', 'Afficher la demande de rappel sans programmer d’appel.', { topic: 'Objet du rappel' }),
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
  const demoRules = `Parle comme au standard téléphonique. Ne commente jamais la mise en scène. N’emploie jamais les mots « simulation », « fictif » ou leurs variantes, même si l’appelant les utilise. Reformule avec tes propres mots.
Ne demande pas de vrais noms, numéros, adresses ou données de santé.
Les outils affichent uniquement les demandes dans le navigateur. Après une action, reformule la demande sans promettre de suite. Par exemple, dis « J’ai bien noté votre préférence pour demain matin. Le créneau reste à confirmer. » ou « J’ai bien compris, vous souhaitez recevoir le lien du devis par SMS. »
Ne prétends jamais qu’un rendez-vous est réservé, qu’un SMS est envoyé, qu’une alerte est transmise ou qu’un rappel est programmé.
Ne donne pas de diagnostic ni de conseil médical personnalisé. Si une personne décrit une urgence réelle, indique que tu ne peux pas intervenir et qu’elle doit contacter les services d’urgence, sans prétendre alerter un soignant.
Pour un rendez-vous, clarifie la prestation et le créneau souhaité avant book_appointment. Pour un devis, clarifie le projet avant send_quote_sms. Utilise request_human_callback pour une demande de rappel et trigger_urgent_alert uniquement pour une demande prioritaire hors urgence réelle.
Réponds uniquement avec les faits disponibles, sans inventer de disponibilités, de remises ou de fonctionnalités.`;

  return {
    model: env.OPENAI_LIVE_MODEL, store: false,
    audio: { output: { voice: 'marin' } },
    instructions: `Tu es l’assistante vocale IA chargée de l’accueil téléphonique. Secteur : ${sector.name}.
Parle français avec chaleur, en une ou deux phrases par intervention. Écoute les interruptions et pose une question à la fois.
${demoRules}\n${facts}
Pour les tarifs, les questions détaillées sur les services et toute demande nécessitant un outil, Generate <|SpawnThinking|> pour demander l’aide du backend.`,
    input: [{ role: 'developer', content: [{ type: 'input_text', text: `Ouvre la conversation maintenant en disant exactement : « ${sector.greeting} »` }] }],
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
