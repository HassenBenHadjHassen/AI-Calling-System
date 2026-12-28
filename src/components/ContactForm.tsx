'use client';

import { ArrowUpRight } from 'lucide-react';
import styles from '@/app/home.module.css';

const sectors = [
  ['sante', 'Santé et soins à domicile'],
  ['btp', 'Bâtiment et rénovation'],
  ['depannage', 'Dépannage d’urgence'],
  ['avocats', 'Droit et conseil juridique'],
  ['immobilier', 'Immobilier et gestion locative'],
  ['autre', 'Autre activité'],
];

export default function ContactForm({ initialPlan, initialSector }: { initialPlan?: string; initialSector?: string }) {
  function prepareEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const message = [
      'Bonjour, je souhaite discuter de mon accueil téléphonique avec VoxFlow.',
      '',
      'Nom : ' + fields.get('name'),
      'Entreprise : ' + fields.get('company'),
      'Téléphone : ' + fields.get('phone'),
      'Courriel : ' + fields.get('email'),
      'Activité : ' + fields.get('sector'),
      'Appels par mois : ' + fields.get('volume'),
      initialPlan ? 'Forfait : ' + initialPlan : '',
      '',
      fields.get('notes'),
    ].join('\n');
    window.location.href = 'mailto:contact@voxflow-ai.fr?subject=Demande%20de%20d%C3%A9monstration%20VoxFlow&body=' + encodeURIComponent(message);
  }

  return (
    <form onSubmit={prepareEmail} className={styles.panel + ' space-y-5'}>
      <h2>Demander une démonstration</h2>
      <div className={styles.fieldGrid}>
        <label>Nom et prénom<input name="name" autoComplete="name" required /></label>
        <label>Entreprise ou cabinet<input name="company" autoComplete="organization" required /></label>
        <label>Téléphone<input type="tel" name="phone" autoComplete="tel" required /></label>
        <label>Courriel professionnel<input type="email" name="email" autoComplete="email" required /></label>
        <label>Activité
          <select name="sector" defaultValue={sectors.find(([id]) => id === initialSector)?.[1]}>
            {sectors.map(([id, name]) => <option key={id}>{name}</option>)}
          </select>
        </label>
        <label>Appels par mois
          <select name="volume" defaultValue="150 à 500">
            <option>Moins de 150</option><option>150 à 500</option><option>500 à 1 500</option><option>Plus de 1 500</option>
          </select>
        </label>
      </div>
      <label className="block">Vos besoins (facultatif)
        <textarea name="notes" rows={3} maxLength={700} placeholder="Par exemple, répondre aux appels pendant mes consultations." />
      </label>
      {initialPlan && <p className={styles.notice}>Forfait choisi : {initialPlan}</p>}
      <button className={styles.primary + ' w-full'} type="submit">Préparer mon courriel <ArrowUpRight size={18} /></button>
      <p className="text-sm text-center">Votre messagerie s’ouvrira pour vous permettre de vérifier et d’envoyer la demande.</p>
    </form>
  );
}
