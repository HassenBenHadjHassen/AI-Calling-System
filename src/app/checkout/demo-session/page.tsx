import SiteFrame from '@/components/SiteFrame';
import { StripeConfigService } from '@/lib/services/stripe-config.service';
import styles from '../../home.module.css';
import DemoCheckoutClient from './demo-checkout-client';

export const metadata = { title: 'Simulation de paiement' };
export const instant = false;

export default async function DemoCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; plan?: string; interval?: string; email?: string; company?: string }>;
}) {
  const params = await searchParams;
  const plans = StripeConfigService.getPlans();
  const plan = params.plan === 'starter' || params.plan === 'enterprise' ? plans[params.plan] : plans.pro;
  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap + ' ' + styles.narrow}>
          <DemoCheckoutClient
            sessionId={params.session_id || 'demo_cs_preview'}
            plan={plan}
            interval={params.interval === 'annual' ? 'annual' : 'monthly'}
            email={params.email}
            company={params.company}
          />
        </div>
      </section>
    </SiteFrame>
  );
}
