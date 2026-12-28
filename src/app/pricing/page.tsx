import Link from 'next/link';
import { ArrowUpRight, Check, Plus } from 'lucide-react';
import SiteFrame from '@/components/SiteFrame';
import PricingTable from '@/components/PricingTable';
import RoiCalculator from '@/components/RoiCalculator';
import { StripeConfigService } from '@/lib/services/stripe-config.service';
import styles from '../home.module.css';

export const metadata = {
  title: 'Tarifs et forfaits',
  description: 'Comparez les forfaits VoxFlow et estimez le coût de vos appels manqués.',
};

export default function PricingPage() {
  const plans = StripeConfigService.getPlans();
  const comparison = [
    ['Minutes par mois', plans.starter.minutesIncluded, plans.pro.minutesIncluded, plans.enterprise.minutesIncluded],
    ['Lignes simultanées', plans.starter.simultaneousLines, plans.pro.simultaneousLines, plans.enterprise.simultaneousLines],
    ['Accueil 24h/24 et 7j/7', true, true, true],
    ['Résumé par courriel et SMS', true, true, true],
    ['Synchronisation des agendas', '—', true, 'Plusieurs agendas'],
    ['Devis par SMS', '—', true, 'Sur mesure'],
    ['Transfert des appels prioritaires', '—', true, 'Règles avancées'],
    ['Reconnaissance des clients habituels', '—', true, 'Gestion avancée'],
    ['Tableau de bord', 'Standard', 'Avec statistiques', 'Accès multiples et export'],
    ['Connexion au logiciel métier', '—', 'En option', 'Sur mesure'],
    ['Assistance', 'Par courriel', 'Prioritaire, 7j/7', 'Dédiée, 24h/24'],
  ] as const;

  return (
    <SiteFrame>
      <section className={styles.pricing}>
        <div className={styles.wrap}>
          <div className={styles.introduction}>
            <h1 className={styles.title}>Le forfait adapté <em>à vos appels.</em></h1>
            <p>Choisissez votre volume de minutes et votre rythme de facturation. Vous pouvez comparer les services inclus ci-dessous.</p>
          </div>
          <PricingTable initialPlans={plans} />
          <div className={styles.comparison}>
            <h2 className={styles.title}>Comparer <em>les forfaits.</em></h2>
            <div tabIndex={0} role="region" aria-label="Comparatif des forfaits">
              <table>
                <thead><tr><th>Services</th><th>Starter</th><th>Pro</th><th>Entreprise</th></tr></thead>
                <tbody>
                  {comparison.map(([feature, ...values]) => (
                    <tr key={feature}>
                      <th scope="row">{feature}</th>
                      {values.map((value, i) => <td key={i}>{value === true ? <Check size={18} aria-label="Inclus" /> : value}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <details id="roi-calculator" className={styles.calculator}>
            <summary>Estimer le coût de vos appels manqués <Plus size={20} /></summary>
            <RoiCalculator estimatedCost={plans.pro.monthlyPrice} />
          </details>
        </div>
      </section>
      <section className={styles.contact}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Besoin d’un <em>conseil ?</em></h2>
          <Link className={styles.primary} href="/contact">Nous contacter <ArrowUpRight size={18} /></Link>
        </div>
      </section>
    </SiteFrame>
  );
}
