import SiteFrame from '@/components/SiteFrame';
import { StripeConfigService } from '@/lib/services/stripe-config.service';
import CheckoutForm from './checkout-form';
import styles from '../home.module.css';

export const metadata = { title: 'Souscription' };
export const instant = false;

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; interval?: string }>;
}) {
  const { plan, interval } = await searchParams;
  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap}>
          <div className={styles.introduction}>
            <h1 className={styles.title}>Votre <em>abonnement.</em></h1>
            <p>Vérifiez votre formule et vos coordonnées avant de passer au paiement sur Stripe.</p>
          </div>
          <CheckoutForm plans={StripeConfigService.getPlans()} initialPlanId={plan} initialInterval={interval} />
        </div>
      </section>
    </SiteFrame>
  );
}
