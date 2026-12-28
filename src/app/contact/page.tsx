import Image from 'next/image';
import { Mail } from 'lucide-react';
import SiteFrame from '@/components/SiteFrame';
import ContactForm from '@/components/ContactForm';
import styles from '../home.module.css';

export const metadata = {
  title: 'Contact',
  description: 'Parlez de votre accueil téléphonique à l’équipe VoxFlow.',
};

export const instant = false;

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; sector?: string }>;
}) {
  const { plan, sector } = await searchParams;
  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap + ' ' + styles.split}>
          <div className={styles.side}>
            <h1 className={styles.title}>Parlons de <em>vos appels.</em></h1>
            <p>Quels appels souhaitez-vous confier à VoxFlow ? Décrivez votre activité et les besoins de votre équipe.</p>
            <a className={styles.textLink} href="mailto:contact@voxflow-ai.fr"><Mail size={18} />contact@voxflow-ai.fr</a>
            <div className={styles.photo}><Image src="/voxflow-accueil.webp" alt="" fill sizes="45vw" /></div>
          </div>
          <ContactForm initialPlan={plan} initialSector={sector} />
        </div>
      </section>
    </SiteFrame>
  );
}
