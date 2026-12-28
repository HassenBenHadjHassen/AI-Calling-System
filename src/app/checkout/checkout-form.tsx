'use client';

import { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import styles from '../home.module.css';
import Link from 'next/link';
import { STRIPE_PLANS, BillingInterval, PlanConfig } from '@/lib/stripe/plans';

interface CheckoutFormProps {
  initialPlanId?: string;
  initialInterval?: string;
  plans?: Record<string, PlanConfig>;
}

export default function CheckoutForm({
  initialPlanId = 'pro',
  initialInterval = 'annual',
  plans: initialPlans,
}: CheckoutFormProps) {
  const [plans, setPlans] = useState<Record<string, PlanConfig>>(initialPlans || STRIPE_PLANS);

  useEffect(() => {
    fetch('/api/plans')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.plans) {
          setPlans(data.plans);
        }
      })
      .catch(() => {});
  }, []);

  const [selectedPlanId, setSelectedPlanId] = useState<'starter' | 'pro' | 'enterprise'>(
    initialPlanId === 'starter' || initialPlanId === 'enterprise' ? initialPlanId : 'pro'
  );
  const [interval, setInterval] = useState<BillingInterval>(
    initialInterval === 'monthly' ? 'monthly' : 'annual'
  );

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const plan: PlanConfig = plans[selectedPlanId] || plans.pro || STRIPE_PLANS.pro;

  // Financial calculations
  const monthlyDisplay = interval === 'annual' ? plan.annualMonthlyPrice : plan.monthlyPrice;
  const billedAmount = interval === 'annual' ? plan.annualBilledTotal : plan.monthlyPrice;
  const tvaAmount = Math.round(billedAmount * 0.2 * 100) / 100;
  const totalTtc = Math.round((billedAmount + tvaAmount) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email || !email.includes('@')) {
      setErrorMessage('Veuillez renseigner une adresse email valide.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Veuillez accepter les conditions générales de vente pour continuer.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          interval,
          customerEmail: email,
          businessName: businessName || fullName,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.url) {
        throw new Error(data.message || data.error || 'Erreur lors de la redirection Stripe');
      }

      // Redirect user to Stripe hosted checkout or demo session
      window.location.href = data.url;
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Une erreur inattendue est survenue.');
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] items-start max-w-5xl mx-auto">
      <section className={styles.panel + ' space-y-5'}>
        <h2>Votre forfait</h2>
        <div className={styles.tabs} role="group" aria-label="Forfait">
          {(['starter', 'pro', 'enterprise'] as const).map(id => (
            <button type="button" key={id} aria-pressed={selectedPlanId === id} onClick={() => setSelectedPlanId(id)}>
              {id === 'starter' ? 'Starter' : id === 'pro' ? 'Pro' : 'Entreprise'}
            </button>
          ))}
        </div>
        <div className={styles.tabs} role="group" aria-label="Facturation">
          <button type="button" aria-pressed={interval === 'monthly'} onClick={() => setInterval('monthly')}>Mensuelle</button>
          <button type="button" aria-pressed={interval === 'annual'} onClick={() => setInterval('annual')}>Annuelle</button>
        </div>
        <div className={styles.notice}>
          <strong>{plan.name} · {monthlyDisplay} € HT par mois</strong>
          <p>{plan.minutesIncluded} minutes par mois · {plan.simultaneousLines === 'Illimité' ? 'Lignes illimitées' : plan.simultaneousLines + ' ligne(s)'}</p>
          {interval === 'annual' && <p>Vous économisez {plan.monthlyPrice * 12 - plan.annualBilledTotal} € par an.</p>}
        </div>
        <dl className={styles.receipt}>
          <div><dt>Montant {interval === 'annual' ? 'annuel' : 'mensuel'} HT</dt><dd>{billedAmount} €</dd></div>
          <div><dt>TVA (20 %)</dt><dd>{tvaAmount.toFixed(2)} €</dd></div>
          <div><dt>Total TTC</dt><dd>{totalTtc.toFixed(2)} €</dd></div>
        </dl>
        <Link href="/pricing" className={styles.textLink}>Comparer les forfaits</Link>
      </section>
      <form className={styles.panel + ' space-y-5'} onSubmit={handleSubmit}>
        <h2>Coordonnées de facturation</h2>
        {errorMessage && <div role="alert" className={styles.error}>{errorMessage}</div>}
        <div className={styles.fieldGrid}>
          <label>Nom et prénom *
            <input required autoComplete="name" value={fullName} onChange={e => setFullName(e.target.value)} />
          </label>
          <label>Entreprise ou cabinet
            <input autoComplete="organization" value={businessName} onChange={e => setBusinessName(e.target.value)} />
          </label>
          <label>Courriel professionnel *
            <input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <label>Téléphone pour les alertes
            <input type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />
          </label>
        </div>
        <p className={styles.notice}>Le paiement se fait sur Stripe par carte bancaire, Apple Pay ou Google Pay. Vous recevrez votre reçu par courriel.</p>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 shrink-0" checked={agreeTerms} onChange={e => setAgreeTerms(e.target.checked)} />
          <span>J’accepte les <Link href="/conditions" className="underline">conditions générales de vente</Link> et la politique de confidentialité.</span>
        </label>
        <button type="submit" className={styles.primary + ' w-full'} disabled={isLoading}>
          {isLoading ? 'Connexion à Stripe…' : 'Payer ' + totalTtc.toFixed(2) + ' € TTC via Stripe'} <ArrowRight size={18} />
        </button>
        <p className="text-center text-sm">Satisfait ou remboursé pendant 14 jours.</p>
      </form>
    </div>
  );
}
