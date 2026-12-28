import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import SiteFrame from '@/components/SiteFrame';
import styles from '../home.module.css';

export const metadata = {
  title: 'Solutions par métier',
  description: 'Découvrez comment VoxFlow accueille les patients, prépare les demandes de devis et organise les rappels pour votre équipe.',
};

const sectors = [
  {
    id: 'sante', name: 'Santé', title: 'Cabinets et soins à domicile',
    image: 'metiers', right: false, alt: 'Une soignante échange avec sa patiente',
    text: 'Pendant une consultation ou une tournée, VoxFlow répond aux patients, note le motif de leur appel et recueille leurs disponibilités. Votre équipe garde la main sur la confirmation du rendez-vous.',
    features: ['Demandes de soins et de rendez-vous', 'Rappels et confirmations par SMS', 'Alerte à l’équipe selon vos consignes'],
  },
  {
    id: 'btp', name: 'Bâtiment', title: 'Artisans et entreprises du bâtiment',
    image: 'metiers', right: true, alt: 'Un artisan consulte un plan de chantier',
    text: 'Vous êtes sur un chantier. VoxFlow interroge le client sur les travaux, la surface et les délais, puis lui envoie un lien pour compléter sa demande de devis.',
    features: ['Collecte des photos et de l’adresse du chantier', 'Transfert des demandes urgentes', 'Suivi des demandes de devis dans votre espace'],
  },
  {
    id: 'avocats', name: 'Droit', title: 'Avocats et conseil juridique',
    image: 'conseil', right: false, alt: 'Une avocate reçoit un client dans son cabinet',
    text: 'En audience ou en entretien, vous restez joignable. L’assistante identifie le motif de l’appel et dirige la demande vers la bonne personne au cabinet.',
    features: ['Accueil personnalisé des clients habituels', 'Demandes de consultation et de rappel', 'Transmission d’un résumé à votre équipe'],
  },
  {
    id: 'immobilier', name: 'Immobilier', title: 'Agences et gestion locative',
    image: 'conseil', right: true, alt: 'Un agent immobilier fait visiter un appartement',
    text: 'Pendant vos visites, l’assistante recueille la référence du bien, le projet du client et ses disponibilités. Elle transmet les demandes des locataires selon vos règles de priorité.',
    features: ['Demandes de visite et de renseignements', 'Suivi des projets d’achat ou de location', 'Transfert des incidents signalés par les locataires'],
  },
];

export default function SolutionsPage() {
  return (
    <SiteFrame>
      <section className={styles.inner}>
        <div className={styles.wrap}>
          <div className={styles.introduction}>
            <h1 className={styles.title}>À chaque métier, <em>son accueil.</em></h1>
            <p>Choisissez les questions à poser, les appels à transférer et les informations à transmettre à votre équipe.</p>
          </div>
          <nav className={styles.sectorLinks} aria-label="Choisir un métier">
            {sectors.map(item => <a key={item.id} href={'#' + item.id}>{item.name}</a>)}
          </nav>
          {sectors.map(item => (
            <article id={item.id} key={item.id} className={styles.sector}>
              <div className={styles.photo} data-right={item.right}>
                <Image src={'/voxflow-' + item.image + '.webp'} fill sizes="(max-width: 900px) 180vw, 90vw" alt={item.alt} />
              </div>
              <div>
                <h2>{item.title}</h2>
                <p>{item.text}</p>
                <ul>{item.features.map(feature => <li key={feature}><Check size={17} />{feature}</li>)}</ul>
                <Link className={styles.textLink} href={'/contact?sector=' + item.id}>Parler de mon activité <ArrowUpRight size={17} /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={styles.contact}>
        <div className={styles.wrap}>
          <h2 className={styles.title}>Passez <em>un appel.</em></h2>
          <Link className={styles.primary} href="/#demo">Essayer VoxFlow <ArrowUpRight size={18} /></Link>
        </div>
      </section>
    </SiteFrame>
  );
}
