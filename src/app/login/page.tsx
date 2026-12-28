'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import SiteFrame from '@/components/SiteFrame';
import styles from '../home.module.css';
import { signIn, signUp } from '@/lib/auth-client';

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        const res = await signIn.email({
          email,
          password,
        });

        if (res.error) {
          setErrorMsg('Vérifiez votre adresse de courriel et votre mot de passe.');
          setLoading(false);
          return;
        }

        window.location.href = callbackUrl;
      } else {
        const res = await signUp.email({
          name: name.trim() || 'Client',
          email,
          password,
        });

        if (res.error) {
          setErrorMsg(res.error.code === 'USER_ALREADY_EXISTS' ? 'Un compte existe déjà pour cette adresse.' : 'Impossible de créer votre compte. Vérifiez vos informations.');
          setLoading(false);
          return;
        }

        window.location.href = callbackUrl;
      }
    } catch {
      setErrorMsg('La connexion a échoué. Veuillez réessayer.');
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrap + ' ' + styles.split}>
      <div className={styles.side}>
        <h1 className={styles.title}>Votre <em>espace client.</em></h1>
        <p>Retrouvez vos appels, vos rendez-vous et vos demandes de devis.</p>
        <div className={styles.photo}><Image src="/voxflow-accueil.webp" alt="" fill sizes="45vw" /></div>
      </div>
      <div className={styles.panel + ' space-y-6'}>
        <div className={styles.tabs} role="group" aria-label="Accès à votre compte">
          <button type="button" aria-pressed={mode === 'signin'} onClick={() => { setMode('signin'); setErrorMsg(null); }}>Connexion</button>
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => { setMode('signup'); setErrorMsg(null); }}>Créer un compte</button>
        </div>
        {errorMsg && <div role="alert" className={styles.error}>{errorMsg}</div>}
        <form onSubmit={handleSubmit} className="space-y-5">
          {mode === 'signup' && (
            <label className="block">Nom complet ou entreprise
              <input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} />
            </label>
          )}
          <label className="block">Adresse de courriel
            <input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label className="block">Mot de passe
            <input type="password" required minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={event => setPassword(event.target.value)} />
            {mode === 'signup' && <span className="block text-sm mt-2">8 caractères minimum.</span>}
          </label>
          <button className={styles.primary + ' w-full'} type="submit" disabled={loading}>
            {loading ? 'Chargement…' : mode === 'signin' ? 'Se connecter' : 'Créer mon compte'} <ArrowRight size={18} />
          </button>
        </form>
        <p className="text-sm text-center">Besoin d’aide ? <a href="mailto:contact@voxflow-ai.fr" className={styles.textLink}>Contacter l’équipe</a></p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <SiteFrame>
      <section className={styles.inner}>
        <Suspense fallback={<p className="text-center">Chargement de votre espace…</p>}>
          <LoginForm />
        </Suspense>
      </section>
    </SiteFrame>
  );
}
