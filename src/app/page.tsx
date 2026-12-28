import VoiceWaves from '@/components/VoiceWaves';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, Headset, MessageSquareText, PhoneForwarded, Plus } from 'lucide-react';
import VoiceSimulator from '@/components/VoiceSimulator';
import SiteFrame from '@/components/SiteFrame';
import PricingTable from '@/components/PricingTable';
import RoiCalculator from '@/components/RoiCalculator';
import { StripeConfigService } from '@/lib/services/stripe-config.service';
import styles from './home.module.css';

export const metadata = {
  title: 'VoxFlow AI — Votre standard téléphonique IA, 24h/24',
  description: 'VoxFlow répond à vos appels, recueille les demandes de rendez-vous et envoie vos liens de devis par SMS. Testez votre assistante téléphonique en français.',
};

const steps = [
  { icon: Headset, title: 'VoxFlow décroche', text: 'Votre client entend votre message d’accueil et explique sa demande avec ses propres mots.', example: '« Bonjour, je voudrais faire rénover ma salle de bain. »' },
  { icon: PhoneForwarded, title: 'La demande est orientée', text: 'L’assistante pose les questions utiles et transfère l’appel à votre équipe si vous l’avez prévu.', example: 'Devis · Rénovation · 12 m²' },
  { icon: MessageSquareText, title: 'Vous recevez un résumé', text: 'Retrouvez le motif de l’appel, les coordonnées du client et la prochaine étape dans votre espace.', example: 'Lien envoyé par SMS · Photos à recevoir' },
];

const setup = [
  ['Définissez votre accueil', 'Choisissez les horaires, le message d’accueil et les appels à transférer.'],
  ['Testez votre assistant', 'Appelez votre standard et ajustez les réponses avec notre équipe.'],
  ['Gardez votre numéro', 'Activez le renvoi d’appel depuis votre ligne actuelle, à tout moment ou seulement en cas d’absence.'],
];

const trades = [
  ['Cabinets et soins à domicile', 'VoxFlow recueille le motif de la visite et les disponibilités du patient. Votre équipe confirme le rendez-vous.', 'sante'],
  ['Artisans et bâtiment', 'Le client décrit ses travaux, puis reçoit un lien pour envoyer des photos et l’adresse du chantier.', 'btp'],
  ['Avocats et conseil', 'Votre cabinet reçoit une demande de consultation ou de rappel avec les coordonnées du client.', 'avocats'],
  ['Agences immobilières', 'VoxFlow identifie le bien, note les disponibilités de l’acquéreur et transmet la demande de visite.', 'immobilier'],
];

const questions = [
  ['Dois-je changer de numéro ?', 'Vous gardez votre numéro professionnel. Votre opérateur peut transférer les appels à VoxFlow en permanence, en cas d’absence ou lorsque votre ligne est occupée.'],
  ['Puis-je choisir quand l’assistante répond ?', 'Oui. Vous définissez les horaires, le message d’accueil et les situations dans lesquelles vous souhaitez reprendre la conversation.'],
  ['Que se passe-t-il si un client veut parler à mon équipe ?', 'Vous pouvez choisir les appels à transférer directement et ceux qui nécessitent un rappel. L’assistante recueille alors le motif de la demande et les coordonnées de l’appelant.'],
  ['Comment sont gérés les rendez-vous ?', 'L’assistante recueille le motif de la visite et les disponibilités du patient. Votre équipe peut ensuite confirmer le créneau ou proposer une autre date.'],
  ['Comment fonctionne le devis par SMS ?', 'L’assistante précise la nature des travaux et envoie un lien au client. Il peut y ajouter son adresse et des photos du chantier pour vous aider à préparer le devis.'],
  ['Que se passe-t-il pendant la démonstration ?', 'Vous pouvez parler à l’assistante ou lui écrire pendant trois minutes. Utilisez des informations fictives. Les rendez-vous, les rappels et les SMS sont simulés.'],
];

export default function HomePage() {
  const plans = StripeConfigService.getPlans();

  return (
    <SiteFrame>
      <section className={styles.hero}>
        <VoiceWaves />
        <div className={styles.wrap}>
          <div className={styles.intro}>
            <h1>Votre standard téléphonique,<br /> toujours ouvert<span>.</span></h1>
            <p className={styles.lead}>
              VoxFlow répond à vos appels <strong>24h/24</strong>, recueille les demandes de rendez-vous et envoie vos <strong>liens de devis par SMS</strong>.
            </p>
            <div className={styles.links}>
              <a className={styles.primary} href="#demo">Essayer la démo <ArrowDown size={18} /></a>
              <a href="#comment-ca-marche">Comment ça marche</a>
            </div>
            <p className={styles.hint}><Clock3 size={15} /> Trois minutes pour tester l’assistante, sans inscription.</p>
          </div>
          <VoiceSimulator preview />
        </div>
      </section>

      <section id="comment-ca-marche" className={styles.steps}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Comment VoxFlow traite <br />un appel ?</h2>
          {steps.map(({ icon: Icon, title, text, example }) => (
            <article key={title}>
              <div><h3>{title}</h3><p>{text}</p></div>
              <div className={styles.stepPreview}><Icon size={21} /><span>{example}</span></div>
            </article>
          ))}
        </div>
      </section>
      <section className={styles.setup}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Votre standard en trois étapes</h2>
          <div>
            {setup.map(([title, text]) => (
              <article key={title}>
                <Check size={19} />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="solutions" className={styles.solutions}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Un accueil adapté à votre métier</h2>
          <div className={styles.trades}>
            {trades.map(([title, text, id]) => (
              <article key={id}>
                <h3>{title}</h3>
                <div>
                  <p>{text}</p>
                  <Link href={'/solutions#' + id}>Découvrir la solution <ArrowUpRight size={16} /></Link>
                </div>
              </article>
            ))}
          </div>
          <Link href="/solutions" className={styles.more}>Toutes les solutions <ArrowRight size={18} /></Link>
        </div>
      </section>

      <section id="pricing" className={styles.pricing}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Tarifs</h2>
          <PricingTable initialPlans={plans} compact />
          <details id="roi-calculator" className={styles.calculator}>
            <summary>Estimer le coût de vos appels manqués <Plus size={20} /></summary>
            <RoiCalculator estimatedCost={plans.pro.monthlyPrice} />
          </details>
        </div>
      </section>

      <section id="faq" className={styles.faq}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Questions fréquentes</h2>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<Plus size={20} /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className={styles.contact}>
        <div className={styles.wrap}>
          <div>
            <h2 className={styles.title}>Parlons de vos appels.</h2>
            <p>Définissons ensemble les horaires, les réponses et les transferts qui conviennent à votre équipe.</p>
          </div>
          <Link className={styles.primary} href="/contact">Contacter notre équipe <ArrowUpRight size={19} /></Link>
        </div>
      </section>
    </SiteFrame>
  );
}
