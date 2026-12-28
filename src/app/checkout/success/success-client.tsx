import Link from 'next/link';
import type { PlanConfig, BillingInterval } from '@/lib/stripe/plans';
import styles from '../../home.module.css';

interface SuccessClientProps {
  sessionId?: string;
  plan: PlanConfig;
  interval: BillingInterval;
  email?: string;
  demo: boolean;
}

export default function SuccessClient({ sessionId, plan, interval, email, demo }: SuccessClientProps) {
  const billedAmount = interval === 'annual' ? plan.annualBilledTotal : plan.monthlyPrice;
  const totalTtc = (billedAmount + Math.round(billedAmount * 20) / 100).toFixed(2);

  return (
    <div className={styles.panel + ' space-y-5'}>
      <h1 className={styles.title}>{demo ? 'Simulation' : 'Souscription'} <em>{demo ? 'terminée.' : 'confirmée.'}</em></h1>
      <p>{demo ? 'Vous avez terminé la simulation de paiement. Aucun montant n’a été débité.' : 'Bienvenue chez VoxFlow. Retrouvez votre abonnement et vos appels dans votre espace client.'}</p>
      <dl className={styles.receipt}>
        {sessionId && <div><dt>Référence</dt><dd>VF-{sessionId.slice(-6).toUpperCase()}</dd></div>}
        <div><dt>Forfait</dt><dd>{plan.name}</dd></div>
        <div><dt>Facturation</dt><dd>{interval === 'annual' ? 'Annuelle' : 'Mensuelle'}</dd></div>
        <div><dt>Appels par mois</dt><dd>{plan.minutesIncluded} minutes</dd></div>
        {email && <div><dt>Courriel</dt><dd>{email}</dd></div>}
        <div><dt>{demo ? 'Montant simulé' : 'Montant TTC'}</dt><dd>{totalTtc} €</dd></div>
      </dl>
      <Link href="/dashboard" className={styles.primary + ' w-full'}>Accéder à mon tableau de bord</Link>
      <Link href="/" className={styles.textLink}>Retour à l’accueil</Link>
    </div>
  );
}
