import Link from 'next/link';
import { Suspense } from 'react';
import { AFFILAE_DAYS, affilaeConfig } from '@/lib/services/affilae';
import AffiliateConsent from './AffiliateConsent';
import { Wordmark } from './Navbar';
import styles from '@/app/home.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.wrap}>
        <div>
          <Wordmark />
          <p>Votre accueil téléphonique en français, 24h/24 et 7j/7.</p>
          <a href="mailto:contact@voxflow-ai.fr">contact@voxflow-ai.fr</a>
        </div>
        <div>
          <strong>VoxFlow</strong>
          <Link href="/#comment-ca-marche">Comment ça marche</Link>
          <Link href="/#demo">Démonstration</Link>
          <Link href="/pricing">Tarifs</Link>
          <Link href="/#faq">Questions fréquentes</Link>
        </div>
        <div>
          <strong>Nos solutions</strong>
          <Link href="/solutions#sante">Santé et soins à domicile</Link>
          <Link href="/solutions#btp">Artisans et bâtiment</Link>
          <Link href="/solutions#avocats">Conseil juridique</Link>
          <Link href="/solutions#immobilier">Immobilier</Link>
        </div>
        <div>
          <strong>Votre espace</strong>
          <Link href="/login">Espace client</Link>
          <Link href="/devis">Portail des devis</Link>
          <Link href="/contact">Nous contacter</Link>
          {affilaeConfig() && (
            <Suspense fallback={null}><AffiliateConsent days={AFFILAE_DAYS} /></Suspense>
          )}
        </div>
      </div>
    </footer>
  );
}
