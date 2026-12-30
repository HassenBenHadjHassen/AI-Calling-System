import SiteFrame from '@/components/SiteFrame';
import VoiceSimulator from '@/components/VoiceSimulator';

export const metadata = {
  title: 'Standard de plomberie avec Julien',
  description: 'Essayez le standard vocal IA pour les interventions, les devis et les rappels en plomberie.',
  robots: { index: false, follow: false },
};

export default function PlumberPage() {
  return (
    <SiteFrame>
      <VoiceSimulator plumberOnly />
    </SiteFrame>
  );
}
