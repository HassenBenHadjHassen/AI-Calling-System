'use client';

import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import styles from '../../home.module.css';
import { isRealPhoneNumber } from '@/lib/validation/phone';

interface DevisContext {
  callId: string;
  status: string;
  name: string;
  phoneNumber: string;
  email: string;
  address: string;
  postalCode: string;
  city: string;
  serviceType: string;
  message: string;
}

export default function DevisClientForm({
  callId,
  initialContext,
}: {
  callId: string;
  initialContext: DevisContext | null;
}) {
  const [formData, setFormData] = useState({
    name: initialContext?.name || '',
    phone: isRealPhoneNumber(initialContext?.phoneNumber) ? initialContext!.phoneNumber : '',
    email: initialContext?.email || '',
    address: initialContext?.address || '',
    postalCode: initialContext?.postalCode || '',
    city: initialContext?.city || '',
    serviceType: initialContext?.serviceType || 'Devis & Travaux',
    message: initialContext?.message || '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(initialContext?.status === 'COMPLETED');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/forms/devis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callId,
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          postalCode: formData.postalCode,
          city: formData.city,
          serviceType: formData.serviceType,
          message: formData.message,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Erreur lors de l’enregistrement de votre devis');
      }

      setIsCompleted(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Une erreur inattendue est survenue.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCompleted) {
    return (
      <div id="devis-success-card" className={styles.panel + ' space-y-4'} role="status">
        <h2 className="flex items-center gap-2"><Check size={23} /> Demande reçue</h2>
        <p>Merci {formData.name}. Votre demande a été transmise à l’équipe de Dani Bâtiment.</p>
        <dl className={styles.receipt}>
          <div><dt>Référence</dt><dd>{callId}</dd></div>
          <div><dt>Prestation</dt><dd>{formData.serviceType}</dd></div>
          <div><dt>Chantier</dt><dd>{formData.address}, {formData.postalCode} {formData.city}</dd></div>
          <div><dt>Statut</dt><dd>En cours de traitement</dd></div>
        </dl>
        <p>Notre équipe vous contactera sous 24 heures ouvrées.</p>
      </div>
    );
  }

  return (
    <form id="devis-intake-form" className={styles.panel + ' space-y-5'} onSubmit={handleSubmit}>
      <h2>Coordonnées et chantier</h2>
      {errorMessage && <div id="devis-error-alert" className={styles.error} role="alert">{errorMessage}</div>}
      <div className={styles.fieldGrid}>
        <label>Nom ou entreprise *
          <input required id="input-name" autoComplete="name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
        </label>
        <label>Téléphone
          <input id="input-phone" type="tel" autoComplete="tel" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
        </label>
      </div>
      <label className="block">Courriel pour recevoir le devis *
        <input required id="input-email" type="email" autoComplete="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
      </label>
      <label className="block">Adresse du chantier *
        <input required id="input-address" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
      </label>
      <div className={styles.fieldGrid}>
        <label>Code postal *
          <input required id="input-postal" inputMode="numeric" value={formData.postalCode} onChange={e => setFormData({ ...formData, postalCode: e.target.value })} />
        </label>
        <label>Ville
          <input id="input-city" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
        </label>
      </div>
      <label className="block">Type de travaux
        <input id="input-servicetype" value={formData.serviceType} onChange={e => setFormData({ ...formData, serviceType: e.target.value })} />
      </label>
      <label className="block">Précisions sur votre projet
        <textarea id="input-message" rows={3} value={formData.message} onChange={e => setFormData({ ...formData, message: e.target.value })} />
      </label>
      <button id="submit-devis-btn" type="submit" className={styles.primary + ' w-full'} disabled={isSubmitting}>
        {isSubmitting ? 'Envoi en cours…' : 'Transmettre ma demande'} <ArrowRight size={18} />
      </button>
    </form>
  );
}
