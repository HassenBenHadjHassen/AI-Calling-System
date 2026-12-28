import { DevisIntakeService } from '@/lib/services/devis-intake.service';
import SiteFrame from '@/components/SiteFrame';
import styles from '../../home.module.css';
import DevisClientForm from './client-form';

export const metadata = {
  title: 'Dani Bâtiment — Demande de devis',
  description: 'Transmettez vos coordonnées et l’adresse du chantier à Dani Bâtiment.',
};

export const instant = false;

export default async function DevisCallPage({
  params,
}: {
  params: Promise<{ callId: string }>;
}) {
  const { callId } = await params;
  const context = await DevisIntakeService.getSubmissionContext(callId);

  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap + ' ' + styles.split}>
          <div className={styles.side}>
            <p className={styles.eyebrow}>Dani Bâtiment</p>
            <h1 className={styles.title}>Votre demande <em>de devis.</em></h1>
            <p>Référence du dossier : {callId.slice(-10)}</p>
            <p>Vos coordonnées et l’adresse du chantier permettent à notre équipe de préparer votre devis.</p>
          </div>
          <DevisClientForm callId={callId} initialContext={context} />
        </div>
      </section>
    </SiteFrame>
  );
}
