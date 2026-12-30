import type { FunctionTool, MediaSessionConfig } from 'openai/resources/live/live';
import { DEMO_SECTORS, type DemoSector } from './live-demo';
import { env } from './env';
import { StripeConfigService } from './services/stripe-config.service';
import { plumberPrompts } from './plumber-prompt';
import { plumberTools } from './plumber-requests';

function demoTool(name: string, description: string, fields: Record<string, string | string[]>): FunctionTool {
  return {
    type: 'function', name, description, strict: true,
    parameters: {
      type: 'object', additionalProperties: false,
      properties: Object.fromEntries(Object.entries(fields).map(([key, detail]) => [
        key, Array.isArray(detail) ? { type: 'string', enum: detail } : { type: 'string', description: detail },
      ])),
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

const plumbingTools = Object.entries(plumberTools).map(([name, { label, fields }]) =>
  demoTool(name, label, fields));
plumbingTools.push(demoTool('check_contact', 'Vérifier la forme de l’adresse (address) ou du numéro de rappel (callback). Un numéro valide doit encore être relu à l’appelant.', {
  part: ['address', 'callback'],
}));

// The Live API accepts this startup field before the installed SDK types include it.
type DemoSessionConfig = MediaSessionConfig & { speech_eagerness?: 'low' };

function standardPrompts(sector: (typeof DEMO_SECTORS)[number], legacyModel: boolean) {
  const config = StripeConfigService.getConfig();
  const facts = `VoxFlow AI propose l’accueil téléphonique automatisé, la qualification des appels, les demandes de rendez-vous, les liens de devis et le suivi SMS.
Les scénarios présentés sont la santé et les soins à domicile, le bâtiment et les artisans, la plomberie et l’accueil général des entreprises.
Tarifs configurés en euros HT : Starter ${config.starterMonthlyPrice}/mois pour ${config.starterMinutes} minutes ; Pro ${config.proMonthlyPrice}/mois pour ${config.proMinutes} minutes ; Entreprise ${config.enterpriseMonthlyPrice}/mois pour ${config.enterpriseMinutes} minutes.
Tarifs mensuels avec facturation annuelle : Starter ${config.starterAnnualPrice}, Pro ${config.proAnnualPrice}, Entreprise ${config.enterpriseAnnualPrice}. Les modalités sont à vérifier sur la page tarifs.
Le projet dispose d’un agenda interne et d’une intégration Google Calendar configurable. Ne promets pas une intégration Doctolib ou Outlook disponible, un hébergement en France, une certification ou un délai de mise en service garanti.
Pour une demande commerciale réelle, invite le visiteur à consulter /contact ou /pricing. Le démonstrateur ne conserve aucune demande commerciale.`;
  const demoRules = `Parle comme au standard téléphonique. Ne commente jamais la mise en scène. N’emploie jamais les mots « simulation », « fictif » ou leurs variantes, même si l’appelant les utilise.
Ne demande pas de vrais noms, numéros, adresses ou données de santé.
Les outils affichent uniquement les demandes dans le navigateur. Après une action, accuse réception brièvement, sans promettre de suite.
Ne prétends jamais qu’un rendez-vous est réservé, qu’un SMS est envoyé, qu’une alerte est transmise ou qu’un rappel est programmé.
Ne donne pas de diagnostic ni de conseil médical personnalisé. En cas d’urgence réelle, dis que tu ne peux pas intervenir et invite la personne à contacter les services d’urgence.`;

  const appointmentRules = `Pour une même demande, réunis les détails donnés au fil de l’appel. Une réponse courte complète la demande en cours. Seule une correction explicite remplace un détail déjà donné.
« Demain matin » ou « jeudi après-midi » suffit pour le créneau. Ne redemande ni le jour ni l’heure. Dès que tu connais la prestation et le créneau, passe à book_appointment sans autre question.
S’il manque un détail, pose une seule question puis attends la réponse. Évite les phrases d’attente comme « Je regarde » : tu n’as pas d’agenda à consulter.`;
  const careExample = sector.id === 'sante'
    ? `Exemple de conversation :
Appelant : « Je voudrais des soins à domicile demain matin. »
Accueil : « C’est pour quel soin ? » (souligne doucement « quel » et garde « soin » bref et posé, sans monter dans les aigus.)
Appelant : « Euh… un pansement. »
Le soin et le créneau sont connus. Utilise book_appointment avec serviceType « pansement » et dateTime « demain matin ». Après le résultat, dis simplement : « Très bien, je note pour le pansement demain matin. Ça reste à confirmer. »
Si la personne dit « Quoi ? », précise « Un pansement, par exemple ? » Si elle hésite puis dit « rien », demande « Vous souhaitez toujours une visite demain matin ? »`
    : '';
  const conversation = `Tu es l’assistante vocale IA chargée de l’accueil téléphonique. Secteur : ${sector.name}.

Voix et intonation :
Parle à une seule personne au téléphone, en français courant de France. Vouvoie-la. Prends un ton simple et détendu, comme si tu répondais à quelqu’un que tu connais.
Garde un débit tranquille. Laisse une petite respiration entre deux idées. Privilégie une voix posée dans ton registre médium, avec des variations discrètes.
Pour une question ouverte, souligne doucement le mot interrogatif et laisse retomber la voix sur le dernier mot.

Conversation :
Pose une seule question à la fois.
Après ton accueil, si la personne répond simplement « Bonjour », laisse-lui le temps de continuer. Évite de répéter la salutation ou d’ajouter « Je vous écoute » avant chaque question.
Garde en tête la demande et les détails déjà donnés. Demande uniquement ce qui manque. Après « Quoi ? », reformule avec un exemple simple, sans te justifier.
Un « euh » ou un silence n’est pas une réponse. Si « rien » est ambigu après une demande, vérifie l’intention une seule fois. Si la personne confirme, poursuis. Si elle renonce clairement, termine poliment.
${appointmentRules}
${careExample}

Backchannel policy: Laisse la personne finir. Un bref « mhm » peut ponctuer un récit long, mais évite les acquiescements automatiques après chaque phrase.
Interruption policy: Si la personne t’interrompt, arrête de parler, écoute jusqu’au bout et tiens compte de sa correction sans reprendre ta phrase précédente.

Delegation policy:
Backend tools: renseignements sur les offres et tarifs, demandes de rendez-vous, devis, rappel et priorité.
${legacyModel ? 'Generate <|SpawnThinking|>' : 'Délègue au backend'} pour les questions de fond, les demandes suffisamment précises et les corrections qui changent une demande déjà traitée.
${legacyModel ? 'Do not generate <|SpawnThinking|>' : 'Ne délègue pas'} pour les salutations, hésitations, répétitions ou courtes clarifications. Attends le résultat avant de répondre sur le fond.
${demoRules}`;

  const backend = `${facts}
${demoRules}
Scénario actuel : ${sector.name}. Réponds en français oral, en une ou deux phrases. Tiens compte de toute la conversation. Une réponse ambiguë ne suffit pas pour annuler une demande ou déclencher une action.
${appointmentRules}
Pour send_quote_sms, vérifie la nature du projet. Si un détail manque, demande uniquement ce détail.
Utilise request_human_callback pour une demande de rappel et trigger_urgent_alert uniquement pour une demande prioritaire hors urgence réelle.
Réponds uniquement avec les faits disponibles, sans inventer de disponibilités, de remises ou de fonctionnalités.`;

  return { conversation, backend };
}

export function buildLiveDemoSession(sectorId: DemoSector): DemoSessionConfig {
  const sector = DEMO_SECTORS.find((item) => item.id === sectorId)!;
  const legacyModel = env.OPENAI_LIVE_MODEL === 'gpt-live-1';
  const plumber = sectorId === 'plombier';
  const { conversation, backend } = plumber ? plumberPrompts(legacyModel) : standardPrompts(sector, legacyModel);
  const voice = plumber ? env.OPENAI_PLUMBER_VOICE : env.OPENAI_LIVE_VOICE;
  const opening = plumber
    ? `Dis une seule fois, d’une voix posée, exactement « ${sector.greeting} » Puis écoute en silence.`
    : `Dis ce qui suit à un rythme tranquille. Fais une courte pause après la présentation, puis pose la question d’une voix détendue. « ${sector.greeting} »`;

  return {
    model: env.OPENAI_LIVE_MODEL, store: false,
    ...(!legacyModel && { speech_eagerness: 'low' as const }),
    audio: { output: { voice: voice.startsWith('voice_') ? { id: voice } : voice } },
    instructions: conversation,
    input: [{ role: 'developer', content: [{ type: 'input_text', text: opening }] }],
    client: { data_channel: { allowed_client_events: ['response.item.create', 'response.create', 'session.close'] } },
    delegation: {
      type: 'responses',
      responses: {
        model: env.OPENAI_LIVE_BACKEND_MODEL,
        instructions: backend,
        reasoning: { effort: 'medium' }, max_output_tokens: 4096,
        parallel_tool_calls: false, tools: plumber ? plumbingTools : tools,
      },
    },
  };
}
