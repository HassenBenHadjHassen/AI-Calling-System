import { ArrowRight, AudioLines, CalendarCheck, Check, MessageSquareText, Phone, PhoneForwarded, Wrench } from 'lucide-react';
import styles from './HomeCall.module.css';

const examples = [
  {
    label: 'Un rappel',
    business: 'VoxFlow',
    greeting: 'Bonjour, vous êtes bien chez VoxFlow. Comment puis-je vous aider ?',
    request: 'Je voudrais une démonstration pour mon entreprise.',
    route: 'Équipe commerciale',
    icon: PhoneForwarded,
    result: 'Demande de rappel',
    detail: 'Présentation de VoxFlow · Cet après-midi',
  },
  {
    label: 'Un rendez-vous',
    business: 'Cabinet de soins',
    greeting: 'Bonjour, ici le cabinet de soins. Que puis-je faire pour vous ?',
    request: 'J’aurais besoin de soins à domicile demain matin.',
    route: 'Secrétariat du cabinet',
    icon: CalendarCheck,
    result: 'Rendez-vous à confirmer',
    detail: 'Soins à domicile · Demain matin',
  },
  {
    label: 'Un devis',
    business: 'Entreprise de rénovation',
    greeting: 'Bonjour, ici l’entreprise de rénovation. Quel est votre projet ?',
    request: 'Je voudrais refaire ma salle de bain de 12 m².',
    route: 'Équipe travaux',
    icon: MessageSquareText,
    result: 'Lien de devis par SMS',
    detail: 'Rénovation · Photos et adresse à compléter',
  },
  {
    label: 'Une fuite',
    business: 'Plombier',
    greeting: 'Bonjour, qu’est-ce que je peux faire pour vous ?',
    request: 'J’ai une fuite sous l’évier. Vous pouvez passer vendredi soir ?',
    route: 'Équipe de dépannage',
    icon: Wrench,
    result: 'Demande d’intervention',
    detail: 'Fuite sous l’évier · Vendredi soir',
  },
];

type HomeCallProps = {
  selectedSector: number;
  selectSector: (index: number) => void;
  openLiveDemo: () => void;
};

export default function HomeCall({ selectedSector, selectSector, openLiveDemo }: HomeCallProps) {
  const example = examples[selectedSector];
  const ResultIcon = example.icon;

  return (
    <div className={styles.demo}>
      <div className={styles.choices}>
        <h2 id="demo-heading">Que demande votre client ?</h2>
        <div className={styles.tabs} role="group" aria-label="Choisir un exemple d’appel">
          {examples.map(({ label }, index) => (
            <button type="button" key={label} aria-pressed={index === selectedSector} onClick={() => selectSector(index)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.call}>
        <div className={styles.header}>
          <div className={styles.avatar}><AudioLines size={23} /></div>
          <div>
            <strong>{example.business}</strong>
            <span>Accueil par VoxFlow</span>
          </div>
          <span className={styles.status}>Simulation</span>
        </div>
        <ol className={styles.timeline} key={selectedSector} aria-live="polite">
          <li>
            <span className={styles.dot}><Phone size={15} /></span>
            <div className={styles.greeting}><strong>VoxFlow</strong><p>{example.greeting}</p></div>
          </li>
          <li>
            <span className={styles.dot}><MessageSquareText size={15} /></span>
            <div className={styles.request}><strong>Client</strong><p>{example.request}</p></div>
          </li>
          <li>
            <span className={styles.dot}><ArrowRight size={16} /></span>
            <div className={styles.route}>Transmis à <strong>{example.route}</strong></div>
          </li>
          <li>
            <span className={styles.dot}><Check size={16} /></span>
            <div className={styles.result}>
              <ResultIcon size={20} />
              <div><strong>{example.result}</strong><p>{example.detail}</p></div>
            </div>
          </li>
        </ol>
      </div>
      <button type="button" className={styles.live} onClick={openLiveDemo}>
        <span className={styles.phone}><Phone size={18} /></span>
        <span><strong>Passer un appel en direct</strong><small>Parlez ou écrivez au standard</small></span>
        <ArrowRight size={19} />
      </button>
    </div>
  );
}
