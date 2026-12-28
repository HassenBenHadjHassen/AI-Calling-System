'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import styles from './AffiliateConsent.module.css';

export default function AffiliateConsent({ days }: { days: number }) {
  const params = useSearchParams();
  const clickId = params.get('aecid');
  const [manage, setManage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const referral = clickId && /^[a-f0-9]{24}$/i.test(clickId);

  async function save(accept: boolean) {
    setSaving(true);
    setError(false);
    try {
      const result = await fetch('/api/affilae', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clickId: accept ? clickId : null }),
      });
      if (!result.ok) throw new Error();
      const url = new URL(window.location.href);
      url.searchParams.delete('aecid');
      window.history.replaceState(null, '', url);
      setManage(false);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button type="button" className={styles.settings} onClick={() => setManage(true)}>Suivi des partenaires</button>
      {(referral || manage) && (
        <aside className={styles.banner} aria-label="Suivi des partenaires" aria-live="polite">
          <strong>Suivi des partenaires</strong>
          <p>Avec votre accord, VoxFlow conserve l’identifiant du lien partenaire pendant {days} jours.
            En cas de souscription, Affilae reçoit cet identifiant, la référence de l’abonnement et le montant hors taxes pour attribuer la vente.</p>
          {error && <p role="alert">Impossible d’enregistrer votre choix. Veuillez réessayer.</p>}
          <div className={styles.actions}>
            {referral ? (
              <>
                <button type="button" disabled={saving} onClick={() => save(false)}>Refuser</button>
                <button type="button" disabled={saving} onClick={() => save(true)}>Accepter</button>
              </>
            ) : (
              <>
                <button type="button" disabled={saving} onClick={() => setManage(false)}>Fermer</button>
                <button type="button" disabled={saving} onClick={() => save(false)}>Retirer mon accord</button>
              </>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
