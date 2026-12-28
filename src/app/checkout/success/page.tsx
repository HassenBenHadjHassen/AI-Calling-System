import SiteFrame from '@/components/SiteFrame';
import { StripeConfigService } from '@/lib/services/stripe-config.service';
import styles from '../../home.module.css';
import SuccessClient from './success-client';

export const metadata = { title: 'Confirmation de souscription' };
export const instant = false;

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; plan?: string; interval?: string; email?: string; demo?: string }>;
}) {
  const params = await searchParams;
  const plans = StripeConfigService.getPlans();
  const plan = params.plan === 'starter' || params.plan === 'enterprise' ? plans[params.plan] : plans.pro;
  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap + ' ' + styles.narrow}>
          <SuccessClient
            sessionId={params.session_id}
            plan={plan}
            interval={params.interval === 'monthly' ? 'monthly' : 'annual'}
            email={params.email}
            demo={params.demo === 'true'}
          />
        </div>
      </section>
    </SiteFrame>
  );
}
