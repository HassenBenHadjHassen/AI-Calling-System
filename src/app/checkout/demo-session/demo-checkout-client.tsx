'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PlanConfig, BillingInterval } from '@/lib/stripe/plans';
import styles from '../../home.module.css';
import Link from 'next/link';

interface DemoCheckoutClientProps {
  sessionId: string;
  plan: PlanConfig;
  interval: BillingInterval;
  email?: string;
  company?: string;
}

export default function DemoCheckoutClient({
  sessionId,
  plan,
  interval,
  email,
  company,
}: DemoCheckoutClientProps) {
  const router = useRouter();

  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12 / 28');
  const [cvc, setCvc] = useState('123');
  const [cardHolder, setCardHolder] = useState(company || 'Dr. Martin Renaud');
  const [isProcessing, setIsProcessing] = useState(false);

  const billedAmount = interval === 'annual' ? plan.annualBilledTotal : plan.monthlyPrice;
  const tva = Math.round(billedAmount * 0.2 * 100) / 100;
  const totalTtc = (billedAmount + tva).toFixed(2);

  const handlePay = () => {
    setIsProcessing(true);
    setTimeout(() => {
      router.push(
        `/checkout/success?session_id=${encodeURIComponent(sessionId)}&plan=${encodeURIComponent(plan.id)}&interval=${encodeURIComponent(interval)}&email=${encodeURIComponent(email || '')}&demo=true`
      );
    }, 1200);
  };

  return (
    <div className={styles.panel + ' space-y-5'}>
      <h1 className={styles.title}>Paiement <em>de test.</em></h1>
      <p className={styles.notice}>Cette simulation ne débite aucun montant. Utilisez uniquement des données fictives.</p>
      <dl className={styles.receipt}>
        <div><dt>{plan.name}</dt><dd>{interval === 'annual' ? 'Annuel' : 'Mensuel'}</dd></div>
        <div><dt>Total TTC</dt><dd>{totalTtc} €</dd></div>
      </dl>
      <label className="block">Courriel<input type="email" disabled value={email || 'contact@votre-entreprise.fr'} /></label>
      <label className="block">Numéro de carte de test
        <input value={cardNumber} onChange={event => setCardNumber(event.target.value)} />
      </label>
      <div className={styles.fieldGrid}>
        <label>Expiration<input value={expiry} onChange={event => setExpiry(event.target.value)} /></label>
        <label>Code de sécurité<input value={cvc} onChange={event => setCvc(event.target.value)} /></label>
      </div>
      <label className="block">Titulaire<input value={cardHolder} onChange={event => setCardHolder(event.target.value)} /></label>
      <button className={styles.primary + ' w-full'} type="button" onClick={handlePay} disabled={isProcessing}>
        {isProcessing ? 'Validation…' : 'Simuler le paiement de ' + totalTtc + ' €'}
      </button>
      <Link href={'/checkout/cancel?plan=' + encodeURIComponent(plan.id)} className={styles.textLink}>Annuler le paiement</Link>
    </div>
  );
}
