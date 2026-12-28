import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import SiteFrame from '@/components/SiteFrame';
import VoiceSimulator from '@/components/VoiceSimulator';
import styles from '../home.module.css';

export const metadata = {
  title: 'Démonstration vocale',
  description: 'Parlez en français avec l’assistante VoxFlow et découvrez comment elle traite une demande de rendez-vous ou de devis.',
};

export default function DemoPage() {
  return (
    <SiteFrame>
      <VoiceSimulator />
      <section className={styles.contact}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Votre propre <em>standard.</em></h2>
          <Link className={styles.primary} href="/contact">Parler à notre équipe <ArrowUpRight size={18} /></Link>
        </div>
      </section>
    </SiteFrame>
  );
}
