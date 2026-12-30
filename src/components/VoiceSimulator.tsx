'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import HomeCall from './HomeCall';
import demo from './HomeCall.module.css';
import { DEMO_SECTORS } from '@/lib/live-demo';
import { BriefcaseBusiness, Hammer, Mic, MicOff, Phone, PhoneOff, Stethoscope, Wrench } from 'lucide-react';
import styles from '@/app/home.module.css';
import useVoiceCall from './useVoiceCall';

const icons = { voxflow: BriefcaseBusiness, sante: Stethoscope, btp: Hammer, plombier: Wrench };

export default function VoiceSimulator({ preview = false, plumberOnly = false }: { preview?: boolean; plumberOnly?: boolean }) {
  const [live, setLive] = useState(!preview);
  const demoRef = useRef<HTMLElement>(null);
  const shouldFocus = useRef(false);
  const {
    sector, selectedSector, selectSector, callState, status, active, messages, actions,
    notice, textInput, setTextInput, micAvailable, micMuted, backendWorking, audioRef,
    transcriptRef, startCall, hangUp, submitMessage, toggleMicrophone,
  } = useVoiceCall(plumberOnly ? 'plombier' : preview ? 'sante' : 'voxflow');

  const plumber = sector.id === 'plombier';

  function switchMode() {
    shouldFocus.current = true;
    setLive(!live);
  }

  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    demoRef.current?.focus({ preventScroll: true });
    demoRef.current?.scrollIntoView({ block: 'start' });
  }, [live]);

  if (!live) {
    return (
      <section id="demo" ref={demoRef} className={demo.preview} tabIndex={-1} aria-labelledby="demo-heading">
        <HomeCall selectedSector={selectedSector} selectSector={selectSector} openLiveDemo={switchMode} />
      </section>
    );
  }

  return (
    <section id="demo" ref={demoRef} className={styles.inner} tabIndex={-1} aria-labelledby="demo-heading">
      <div className={styles.wrap}>
        <div className={styles.introduction}>
          {preview ? (
            <h2 id="demo-heading" className={styles.title}>Parlez à VoxFlow.</h2>
          ) : (
            <h1 id="demo-heading" className={styles.title}>{plumberOnly ? <>Parlez à <span className="text-[#b64419]">Julien.</span></> : 'Parlez à VoxFlow.'}</h1>
          )}
          <p>{plumber
            ? 'Décrivez une fuite ou demandez un devis à Julien, notre assistant vocal IA. Vous pouvez lui parler ou lui écrire pendant trois minutes.'
            : 'Choisissez une activité et testez l’accueil pendant trois minutes. Vous pouvez aussi écrire à l’assistante et écouter sa réponse.'}</p>
        </div>
        <div className={styles.panel + ' space-y-6'}>
          {!plumberOnly && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Scénarios de démonstration">
            {DEMO_SECTORS.map((item, index) => {
              const Icon = icons[item.id];
              return (
                <button type="button" key={item.id} disabled={active} aria-pressed={selectedSector === index}
                  onClick={() => selectSector(index)}
                  className="flex items-center gap-3 rounded-xl border border-[#e6e2dc] p-4 text-left aria-pressed:bg-[#fff2e9] aria-pressed:border-[#b64419]">
                  <Icon size={22} className="shrink-0 text-[#b64419]" />
                  <span><strong className="block font-semibold">{item.name}</strong><span className="block text-sm text-[#625f5b]">{item.description}</span></span>
                </button>
              );
            })}
          </div>}
          <div className="grid gap-7 lg:grid-cols-[1.4fr_1fr]">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>{sector.business}</h2>
                <span className="text-sm text-[#b64419]" role="status">{status}</span>
              </div>
              <div ref={transcriptRef} role="log" aria-label="Transcription de la conversation" aria-live="polite"
                className="min-h-36 max-h-72 overflow-y-auto rounded-2xl bg-[#f7f5f2] p-5 space-y-3">
                {messages.length === 0 && <p>{plumber
                  ? 'Démarrez un appel ou choisissez un exemple. Utilisez des informations fictives.'
                  : 'Parlez au micro ou choisissez une question pour commencer.'}</p>}
                {messages.map(message => (
                  <div key={message.id} className={message.speaker === 'user' ? 'text-right' : ''}>
                    <strong className="block text-sm text-[#b64419]">{message.speaker === 'user' ? 'Vous' : plumber ? 'Julien' : 'VoxFlow'}</strong>
                    <span className="whitespace-pre-wrap break-words">{message.text}</span>
                  </div>
                ))}
                {backendWorking && <p>Préparation de la réponse…</p>}
              </div>
              {callState === 'connected' && (
                <form onSubmit={event => { event.preventDefault(); submitMessage(textInput); }} className="flex gap-2">
                  <input aria-label={plumber ? 'Votre message à Julien' : 'Votre message à l’assistante'} type="text" maxLength={2000} value={textInput}
                    placeholder="Écrivez votre question…" onChange={event => setTextInput(event.target.value)} />
                  <button type="submit" className={styles.primary} disabled={!textInput.trim() || backendWorking}>Envoyer</button>
                </form>
              )}
              <div className="flex flex-wrap gap-3">
                {active ? (
                  <button type="button" onClick={() => hangUp()} disabled={callState === 'closing'}
                    className="flex items-center gap-2 rounded-full bg-[#fff1ed] px-5 py-3 text-[#983d2c] font-semibold">
                    <PhoneOff size={17} />{callState === 'connecting' ? 'Annuler' : 'Raccrocher'}
                  </button>
                ) : (
                  <button type="button" className={styles.primary} onClick={() => void startCall()}>
                    <Phone size={17} />{callState === 'error' ? 'Réessayer' : 'Démarrer un appel'}
                  </button>
                )}
                {callState === 'connected' && micAvailable && (
                  <button type="button" onClick={toggleMicrophone} aria-pressed={micMuted} className={styles.textLink}>
                    {micMuted ? <MicOff size={17} /> : <Mic size={17} />}{micMuted ? 'Réactiver le micro' : 'Couper le micro'}
                  </button>
                )}
              </div>
              {notice && <p role={callState === 'error' ? 'alert' : 'status'} className={callState === 'error' ? styles.error : styles.notice}>{notice}</p>}
              <audio ref={audioRef} autoPlay controls aria-label={plumber ? 'Voix IA de Julien' : 'Voix de l’assistante IA'} className={active ? 'w-full' : 'hidden'} />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Exemples de questions">
                {sector.prompts.map(prompt => (
                  <button key={prompt} type="button" disabled={(active && callState !== 'connected') || backendWorking}
                    onClick={() => { if (callState === 'connected') submitMessage(prompt); else void startCall(prompt); }}
                    className="rounded-xl border border-[#e6e2dc] px-4 py-2 text-sm text-left hover:bg-[#f5f2ef] disabled:opacity-50">{prompt}</button>
                ))}
              </div>
            </div>
            <aside className="space-y-4 border-t border-[#e6e2dc] pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
              <h2>Actions simulées</h2>
              <p>{plumber ? 'Utilisez un nom, une adresse et un numéro inventés. Les demandes restent sur cette page. Aucun plombier ne sera envoyé.'
                : 'Utilisez des informations fictives. Les rendez-vous, les rappels et les SMS sont simulés dans cette page.'}</p>
              <div role="log" aria-label="Actions simulées" className="space-y-3">
                {actions.length === 0 ? <p className={styles.notice}>Vos demandes apparaîtront ici.</p> :
                  actions.map(action => <div key={action.id} className={styles.notice + ' break-words'}><strong>{action.label}</strong><p>{action.detail}</p></div>)}
              </div>
              {preview ? (
                <button disabled={active} type="button" className={styles.textLink} onClick={switchMode}>Revenir aux exemples</button>
              ) : <Link className={styles.textLink} href="/#demo">Voir un exemple guidé</Link>}
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
