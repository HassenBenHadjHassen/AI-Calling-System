import { redirect } from 'next/navigation';
import Link from 'next/link';
import SiteFrame from '@/components/SiteFrame';
import styles from '../home.module.css';

export const metadata = { title: 'Portail des devis' };
export const instant = false;

export default async function DevisGeneralPage({
  searchParams,
}: {
  searchParams: Promise<{ callId?: string }>;
}) {
  const { callId } = await searchParams;
  if (callId) redirect('/devis/' + encodeURIComponent(callId));

  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap + ' ' + styles.narrow + ' ' + styles.centered}>
          <h1 className={styles.title}>Votre <em>devis.</em></h1>
          <p>Pour compléter votre demande, ouvrez le lien reçu par SMS à la suite de votre appel.</p>
          <Link className={styles.primary} href="/login">Accéder à mon espace professionnel</Link>
          <Link className={styles.textLink} href="/">Retour à l’accueil</Link>
        </div>
      </section>
    </SiteFrame>
  );
}
