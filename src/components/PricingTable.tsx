'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { PlanConfig, STRIPE_PLANS } from '@/lib/stripe/plans';

interface PricingTableProps {
  initialPlans?: Record<string, PlanConfig>;
  compact?: boolean;
}

export default function PricingTable({ initialPlans, compact = false }: PricingTableProps) {
  const [annualBilling, setAnnualBilling] = useState(true);
  const [plansData, setPlansData] = useState<Record<string, PlanConfig>>(initialPlans || STRIPE_PLANS);

  useEffect(() => {
    // Refresh plans dynamically in case admin changed prices recently
    fetch('/api/plans')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.plans) {
          setPlansData(data.plans);
        }
      })
      .catch(() => {});
  }, []);

  const plans = [plansData.starter, plansData.pro, plansData.enterprise];

  return (
    <>
      <div role="group" aria-label="Facturation">
        <button type="button" aria-pressed={!annualBilling} onClick={() => setAnnualBilling(false)}>Mensuelle</button>
        <button type="button" aria-pressed={annualBilling} onClick={() => setAnnualBilling(true)}>Annuelle</button>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {plans.map(plan => (
          <article key={plan.id}>
            <h3>{plan.name}</h3>
            <p>{plan.tagline}</p>
            <div><strong key={String(annualBilling)}>{annualBilling ? plan.annualMonthlyPrice : plan.monthlyPrice} €</strong> / mois HT</div>
            {annualBilling && <small>{plan.annualBilledTotal} € HT facturés par an</small>}
            <p>{plan.minutesIncluded} min / mois · {plan.extraMinuteRate} au-delà</p>
            {!compact && (
              <ul>
                {plan.features.map(feature => <li key={feature}><Check size={16} />{feature}</li>)}
              </ul>
            )}
            <Link href={`/checkout?plan=${plan.id}&interval=${annualBilling ? 'annual' : 'monthly'}`}>Choisir ce forfait</Link>
          </article>
        ))}
      </div>
      {compact && <Link href="/pricing">Comparer les forfaits et les services inclus</Link>}
    </>
  );
}
