'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientEvent, ServerEvent } from 'openai/resources/live/live';
import { appendTranscript, DEMO_DURATION_SECONDS, DEMO_SECTORS, getDemoAction, type DemoAction, type DemoMessage } from '@/lib/live-demo';

type CallState = 'idle' | 'connecting' | 'connected' | 'closing' | 'error';
type Call = {
  peer: RTCPeerConnection;
  channel: RTCDataChannel;
  controller: AbortController;
  stream?: MediaStream;
  timers: Set<ReturnType<typeof setTimeout>>;
  handledTools: Set<string>;
  pendingTools: number;
  ready: boolean;
  closing: boolean;
  prompt?: string;
};

function send(call: Call, event: ClientEvent) {
  if (call.ready && call.channel.readyState === 'open') call.channel.send(JSON.stringify(event));
}

function waitForIce(peer: RTCPeerConnection, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timeout);
      peer.removeEventListener('icegatheringstatechange', onState);
      signal.removeEventListener('abort', onAbort);
      if (error) reject(error); else resolve();
    };
    const onState = () => { if (peer.iceGatheringState === 'complete') finish(); };
    const onAbort = () => finish(new Error('Connexion annulée.'));
    const timeout = setTimeout(() => finish(new Error('La connexion réseau prend trop de temps. Veuillez réessayer.')), 10_000);
    peer.addEventListener('icegatheringstatechange', onState);
    signal.addEventListener('abort', onAbort, { once: true });
    if (signal.aborted) onAbort(); else onState();
  });
}

export default function VoiceSimulator() {
  const [selectedSector, setSelectedSector] = useState(0);
  const [callState, setCallState] = useState<CallState>('idle');
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [actions, setActions] = useState<(DemoAction & { id: string })[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [micAvailable, setMicAvailable] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [backendWorking, setBackendWorking] = useState(false);
  const callRef = useRef<Call | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const sector = DEMO_SECTORS[selectedSector];
  const active = callState === 'connecting' || callState === 'connected' || callState === 'closing';

  const cleanup = useCallback(() => {
    const call = callRef.current;
    callRef.current = null;
    if (call) {
      send(call, { type: 'session.close' });
      call.controller.abort();
      call.timers.forEach(clearTimeout);
      call.stream?.getTracks().forEach((track) => track.stop());
      call.channel.close();
      call.peer.close();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => cleanup, [cleanup]);
  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [messages]);

  const finish = (message?: string) => {
    cleanup();
    setCallState('idle');
    setMicAvailable(false);
    setMicMuted(false);
    setBackendWorking(false);
    if (message) setNotice(message);
  };

  const hangUp = (message?: string) => {
    const call = callRef.current;
    if (!call || !call.ready) { finish(message); return; }
    if (call.closing) return;
    call.closing = true;
    call.stream?.getTracks().forEach((track) => track.stop());
    setMicAvailable(false);
    setCallState('closing');
    if (message) setNotice(message);
    send(call, { type: 'session.close' });
    // Give session.closed time to arrive before releasing the transport.
    call.timers.add(setTimeout(() => { if (callRef.current === call) finish(); }, 5000));
  };

  const sendText = (call: Call, text: string) => {
    if (!call.ready || call.closing || call.channel.readyState !== 'open') return;
    setMessages((previous) => [...previous, { id: crypto.randomUUID(), speaker: 'user', text }]);
    send(call, { type: 'response.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } });
    send(call, { type: 'response.create' });
    setBackendWorking(true);
  };

  const startCall = async (prompt?: string) => {
    if (callRef.current) return;
    setCallState('connecting');
    setMessages([]);
    setActions([]);
    setNotice(null);
    setTextInput('');
    setMicMuted(false);
    setMicAvailable(false);
    setBackendWorking(false);
    let call: Call | undefined;
    const fail = (message: string) => {
      if (call && callRef.current !== call) return;
      cleanup();
      setCallState('error');
      setMicAvailable(false);
      setBackendWorking(false);
      setNotice(message);
    };

    try {
      if (!window.isSecureContext || !window.RTCPeerConnection) {
        throw new Error('La démo nécessite un navigateur récent et une connexion HTTPS (ou localhost).');
      }
      const peer = new RTCPeerConnection();
      const channel = peer.createDataChannel('oai-events');
      call = { peer, channel, controller: new AbortController(), timers: new Set(), handledTools: new Set(), pendingTools: 0, ready: false, closing: false, prompt };
      const current = call;
      callRef.current = current;
      const connectionTimeout = setTimeout(() => fail('La connexion prend trop de temps. Veuillez réessayer.'), 40_000);
      current.timers.add(connectionTimeout);

      peer.ontrack = ({ track }) => {
        if (callRef.current !== current || !audioRef.current) return;
        audioRef.current.srcObject = new MediaStream([track]);
        void audioRef.current.play().catch(() => {
          if (callRef.current === current) setNotice('Appuyez sur Lecture dans le lecteur audio pour entendre l’assistante.');
        });
      };
      peer.onconnectionstatechange = () => {
        if (callRef.current === current && peer.connectionState === 'failed') fail('La connexion a été interrompue. Vous pouvez relancer la démonstration.');
      };
      channel.onclose = () => {
        if (callRef.current === current) finish(current.closing ? undefined : 'La conversation est terminée. Vous pouvez relancer la démonstration.');
      };
      channel.onerror = () => fail('La connexion vocale a été interrompue. Veuillez réessayer.');
      channel.onmessage = ({ data }) => {
        if (callRef.current !== current) return;
        let event: ServerEvent;
        try { event = JSON.parse(data) as ServerEvent; } catch { return; }
        if (!event || typeof event !== 'object') return;
        switch (event.type) {
          case 'session.started':
            clearTimeout(connectionTimeout);
            current.ready = true;
            setCallState('connected');
            current.timers.add(setTimeout(() => hangUp('Les 3 minutes de démonstration sont terminées. Merci de votre essai !'), DEMO_DURATION_SECONDS * 1000));
            if (current.prompt) { sendText(current, current.prompt); current.prompt = undefined; }
            break;
          case 'session.input_transcript.delta':
          case 'session.output_transcript.delta': {
            const speaker = event.type === 'session.input_transcript.delta' ? 'user' : 'ai';
            setMessages((previous) => appendTranscript(previous, speaker, event.delta, event.start_ms, event.end_ms, event.event_id));
            break;
          }
          case 'session.delegation.created':
            setBackendWorking(true);
            break;
          case 'response.event': {
            const nested = event.event;
            if (nested.type === 'response.output_item.done') {
              const item = nested.item as { type?: string; name?: string; arguments?: string; call_id?: string } | undefined;
              if (item?.type !== 'function_call' || !item.call_id || current.handledTools.has(item.call_id)) break;
              current.handledTools.add(item.call_id);
              let action: DemoAction | null = null;
              try {
                const args: unknown = JSON.parse(item.arguments || '{}');
                if (args && typeof args === 'object' && !Array.isArray(args)) action = getDemoAction(item.name || '', args as Record<string, unknown>);
              } catch { /* Return an explicit error rather than claim a successful action. */ }
              if (action) setActions((previous) => [{ ...action, id: item.call_id! }, ...previous]);
              send(current, {
                type: 'response.item.create',
                item: { type: 'function_call_output', call_id: item.call_id, output: JSON.stringify({ status: action ? 'simulated' : 'error', message: action ? 'Simulation affichée uniquement dans le navigateur. Aucun SMS, rendez-vous, rappel ou alerte réel.' : 'Action inconnue ou arguments invalides.' }) },
              });
              current.pendingTools += 1;
            } else if (nested.type === 'response.completed') {
              if (current.pendingTools > 0) { current.pendingTools = 0; send(current, { type: 'response.create' }); }
              else setBackendWorking(false);
            } else if (nested.type === 'response.failed' || nested.type === 'response.incomplete') {
              current.pendingTools = 0;
              setBackendWorking(false);
              setNotice('Cette demande n’a pas abouti. Vous pouvez reformuler votre question.');
            }
            break;
          }
          case 'session.closed': finish(); break;
          case 'error': fail('Une erreur a interrompu la démonstration vocale. Veuillez réessayer.'); break;
        }
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (callRef.current !== current) { stream.getTracks().forEach((track) => track.stop()); return; }
        current.stream = stream;
        stream.getAudioTracks().forEach((track) => peer.addTrack(track, stream));
        setMicAvailable(true);
      } catch {
        if (callRef.current !== current) return;
        peer.addTransceiver('audio', { direction: 'recvonly' });
        setNotice('Microphone indisponible ou refusé. Écrivez vos messages : l’assistante vous répondra à voix haute.');
      }
      if (callRef.current !== current) return;
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      await waitForIce(peer, current.controller.signal);
      if (callRef.current !== current) return;
      const response = await fetch('/api/realtime-session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sector: sector.id, sdp: peer.localDescription?.sdp }),
        signal: current.controller.signal,
      });
      const result = await response.json();
      if (callRef.current !== current) return;
      if (!response.ok) throw new Error(result.message || 'La démonstration vocale est temporairement indisponible.');
      if (typeof result.transport?.sdp !== 'string') throw new Error('La connexion vocale n’a pas pu être établie.');
      await peer.setRemoteDescription({ type: 'answer', sdp: result.transport.sdp });
    } catch (error) {
      fail(error instanceof Error ? error.message : 'Impossible de connecter la démonstration. Veuillez réessayer.');
    }
  };

  const submitMessage = (text: string) => {
    const call = callRef.current;
    const trimmed = text.trim().slice(0, 2000);
    if (call && callState === 'connected' && trimmed && !backendWorking) {
      sendText(call, trimmed);
      setTextInput('');
    }
  };

  const toggleMicrophone = () => {
    const stream = callRef.current?.stream;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => { track.enabled = micMuted; });
    setMicMuted(!micMuted);
  };

  const status = {
    idle: 'Prêt à démarrer', connecting: 'Connexion en cours…', connected: 'GPT-Live connecté',
    closing: 'Fin de la conversation…', error: 'Connexion indisponible',
  }[callState];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl shadow-slate-200/50 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Démonstration GPT-Live · 3 minutes</p>
          <h3 className="mt-2 text-xl font-black sm:text-2xl">Votre prochain appel, en direct avec l’IA</h3>
          <p className="mt-2 text-sm text-slate-600">Choisissez un métier, puis parlez ou écrivez à notre assistante.</p>
        </div>
        <p role="status" className={`rounded-full px-3 py-1.5 text-xs font-bold ${callState === 'connected' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{status}</p>
      </div>
      <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
        Vous échangez avec une IA. Les rendez-vous, SMS et alertes sont simulés. Utilisez des informations fictives. L’audio est traité par OpenAI pour la conversation.
      </p>
      {notice && <p role={callState === 'error' ? 'alert' : 'status'} className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{notice}</p>}
      <div className="my-5 grid gap-3 sm:grid-cols-3" aria-label="Scénarios de démonstration">
        {DEMO_SECTORS.map((item, index) => (
          <button key={item.id} type="button" disabled={active} aria-pressed={selectedSector === index}
            onClick={() => { setSelectedSector(index); setMessages([]); setActions([]); setNotice(null); setCallState('idle'); }}
            className={`rounded-2xl border p-4 text-left transition-colors disabled:cursor-default ${selectedSector === index ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-slate-50 hover:border-amber-300'}`}>
            <span className="text-2xl" aria-hidden="true">{item.icon}</span>
            <span className="mt-2 block text-sm font-bold">{item.name}</span>
            <span className="mt-1 block text-xs text-slate-600">{item.description}</span>
          </button>
        ))}
      </div>
      {active && <p className="mb-4 text-xs text-slate-500">Raccrochez pour changer de scénario.</p>}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h4 className="text-sm font-bold">{sector.icon} {sector.business}</h4>
            {backendWorking && <span role="status" className="text-xs text-amber-700">L’assistante prépare votre réponse…</span>}
          </div>
          <div ref={transcriptRef} role="log" aria-label="Transcription de la conversation" aria-live="polite" aria-relevant="additions text" className="my-4 h-72 space-y-3 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="text-4xl" aria-hidden="true">🎙️</span>
                <p className="mt-3 text-sm font-bold">Essayez une vraie conversation avec GPT-Live</p>
                <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">Autorisez le microphone pour parler. Vous pouvez aussi écrire et écouter la réponse de l’assistante.</p>
              </div>
            ) : messages.map((message) => (
              <div key={message.id} className={`flex ${message.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] rounded-2xl p-3 text-sm ${message.speaker === 'user' ? 'bg-amber-500 text-white' : 'border border-slate-200 bg-white text-slate-800'}`}>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider">{message.speaker === 'user' ? 'Vous' : 'Assistante IA'}</p>
                  <p className="whitespace-pre-wrap">{message.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Exemples de questions">
            {sector.prompts.map((prompt) => (
              <button key={prompt} type="button" disabled={(active && callState !== 'connected') || backendWorking}
                onClick={() => { if (callState === 'connected') submitMessage(prompt); else void startCall(prompt); }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 hover:border-amber-400 disabled:opacity-50">{prompt}</button>
            ))}
          </div>
          {callState === 'connected' && (
            <form onSubmit={(event) => { event.preventDefault(); submitMessage(textInput); }} className="mb-4 flex gap-2">
              <input aria-label="Votre message à l’assistante" type="text" maxLength={2000} value={textInput} onChange={(event) => setTextInput(event.target.value)}
                placeholder="Écrivez votre question…" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-500" />
              <button type="submit" disabled={!textInput.trim() || backendWorking} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40">Envoyer</button>
            </form>
          )}
          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
            {!active ? (
              <button type="button" onClick={() => void startCall()} className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-600">
                {callState === 'error' ? 'Réessayer la connexion' : 'Démarrer la démo GPT-Live'}
              </button>
            ) : (
              <button type="button" onClick={() => hangUp()} disabled={callState === 'closing'} className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-500 disabled:opacity-50">{callState === 'connecting' ? 'Annuler' : 'Raccrocher'}</button>
            )}
            {callState === 'connected' && micAvailable && (
              <button type="button" onClick={toggleMicrophone} aria-pressed={micMuted} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold">{micMuted ? 'Réactiver le micro' : 'Couper le micro'}</button>
            )}
          </div>
          <audio ref={audioRef} autoPlay controls aria-label="Voix de l’assistante IA" className={`mt-4 h-10 w-full ${active ? '' : 'hidden'}`} />
        </div>
        <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
          <h4 className="text-sm font-bold">Les actions de votre standard</h4>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">Découvrez les étapes de traitement d’un appel. Les actions ci-dessous sont des simulations et restent dans cette page.</p>
          <div role="log" aria-label="Actions simulées" className="mt-4 space-y-3">
            {actions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-xs leading-relaxed text-slate-500">Demandez un rendez-vous fictif, un devis ou une simulation de rappel : l’action apparaîtra ici.</p>
            ) : actions.map((action) => (
              <div key={action.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold">{action.icon} {action.label}</p>
                <p className="mt-1 text-xs text-slate-600">{action.detail}</p>
                <span className="mt-2 inline-block rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">Simulation uniquement</span>
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-slate-200 pt-4">
            <p className="text-sm font-bold">Un assistant adapté à votre activité</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">Découvrez les formules, puis échangez avec notre équipe pour configurer votre propre accueil téléphonique.</p>
            <div className="mt-4 flex gap-4 text-xs font-bold text-amber-800">
              <a href="/pricing" className="underline underline-offset-4">Voir les tarifs</a>
              <a href="/contact" className="underline underline-offset-4">Parler de mon projet</a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
