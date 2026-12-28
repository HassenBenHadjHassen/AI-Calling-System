import Link from 'next/link';
import SiteFrame from '@/components/SiteFrame';
import styles from '../../home.module.css';

export const metadata = { title: 'Souscription interrompue' };
export const instant = false;

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;

  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap + ' ' + styles.centered + ' ' + styles.narrow}>
          <h1 className={styles.title}>Paiement <em>interrompu.</em></h1>
          <p>Votre souscription a été interrompue. Vous pouvez reprendre la commande ou nous contacter pour toute question.</p>
          <Link className={styles.primary} href={plan ? '/checkout?plan=' + encodeURIComponent(plan) : '/pricing'}>Reprendre ma souscription</Link>
          <Link href="/contact" className={styles.textLink}>Contacter notre équipe</Link>
        </div>
      </section>
    </SiteFrame>
  );
}
