'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientEvent, ServerEvent } from 'openai/resources/live/live';
import { appendTranscript, createDemoToolHandler, DEMO_DURATION_SECONDS, DEMO_SECTORS, type DemoAction, type DemoMessage, type DemoSector } from '@/lib/live-demo';

type CallState = 'idle' | 'connecting' | 'connected' | 'closing' | 'error';
type Call = {
  peer: RTCPeerConnection;
  channel: RTCDataChannel;
  controller: AbortController;
  stream?: MediaStream;
  silentInput?: AudioContext;
  timers: Set<ReturnType<typeof setTimeout>>;
  handledTools: Set<string>;
  pendingTools: number;
  ready: boolean;
  closing: boolean;
  prompt?: string;
  latestInput: string;
  lastInputEnd?: number;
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

export default function useVoiceCall(initialSector: DemoSector) {
  const [selectedSector, setSelectedSector] = useState(() => DEMO_SECTORS.findIndex(item => item.id === initialSector));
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
      void call.silentInput?.close();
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
    call.latestInput = text;
    call.lastInputEnd = undefined;
    setMessages((previous) => [...previous, { id: crypto.randomUUID(), speaker: 'user', text }]);
    send(call, { type: 'response.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text }] } });
    send(call, { type: 'response.create' });
    setBackendWorking(true);
  };

  const startCall = async (prompt?: string) => {
    if (callRef.current) return;
    const handleTool = createDemoToolHandler(sector.id);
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
      call = { peer, channel, controller: new AbortController(), timers: new Set(), handledTools: new Set(), pendingTools: 0, ready: false, closing: false, prompt, latestInput: '' };
      const current = call;
      callRef.current = current;
      const connectionTimeout = setTimeout(() => fail('La connexion prend trop de temps. Veuillez réessayer.'), 40_000);
      current.timers.add(connectionTimeout);

      peer.ontrack = ({ track }) => {
        if (callRef.current !== current || !audioRef.current) return;
        audioRef.current.srcObject = new MediaStream([track]);
        void audioRef.current.play().catch(() => {
          if (callRef.current === current) setNotice('Appuyez sur Lecture dans le lecteur audio pour entendre la réponse.');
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
          case 'session.started': {
            // Only report the active voice settings, never IDs or conversation.
            const session = event.session as typeof event.session & { speech_eagerness?: string };
            const voice = session.audio?.output?.voice;
            console.info('[VoxFlow] Active settings', {
              model: session.model,
              voice: typeof voice === 'object' ? 'custom' : voice,
              speech_eagerness: session.speech_eagerness ?? 'unreported',
            });
            clearTimeout(connectionTimeout);
            current.ready = true;
            setCallState('connected');
            current.timers.add(setTimeout(() => hangUp('Les 3 minutes de démonstration sont terminées. Merci de votre essai !'), DEMO_DURATION_SECONDS * 1000));
            if (current.prompt) { sendText(current, current.prompt); current.prompt = undefined; }
            break;
          }
          case 'session.input_transcript.delta':
          case 'session.output_transcript.delta': {
            const speaker = event.type === 'session.input_transcript.delta' ? 'user' : 'ai';
            if (speaker === 'user' && sector.id === 'plombier') {
              const continues = current.lastInputEnd !== undefined && event.start_ms - current.lastInputEnd < 1500;
              current.latestInput = continues ? current.latestInput + event.delta : event.delta;
              current.lastInputEnd = event.end_ms;
            }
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
              const result = handleTool(item.name || '', item.arguments || '{}', item.call_id, current.latestInput);
              if (result) setActions(result.actions);
              send(current, {
                type: 'response.item.create',
                item: {
                  type: 'function_call_output', call_id: item.call_id,
                  output: JSON.stringify(result?.output ?? { status: 'error', message: 'Action inconnue ou arguments invalides.' }),
                },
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
        // GPT-Live needs an active input track even to greet a text-only caller.
        // This stream carries silence and never opens a capture device.
        const context = current.silentInput = new AudioContext();
        const silence = context.createConstantSource();
        silence.offset.value = 0;
        const destination = context.createMediaStreamDestination();
        silence.connect(destination);
        silence.start();
        current.stream = destination.stream;
        peer.addTrack(current.stream.getAudioTracks()[0], current.stream);
        void context.resume().catch(() => fail('Impossible de démarrer le son. Veuillez réessayer.'));
        setNotice('Microphone indisponible ou refusé. Écrivez vos messages pour entendre la réponse à voix haute.');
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
      // An unavailable upstream can return an HTML gateway error instead of JSON.
      const result = await response.json().catch(() => null);
      if (callRef.current !== current) return;
      if (!response.ok) throw new Error(result?.message || 'La démonstration vocale est temporairement indisponible.');
      if (typeof result?.transport?.sdp !== 'string') throw new Error('La connexion vocale n’a pas pu être établie.');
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
    idle: 'Prêt à démarrer', connecting: 'Connexion en cours…', connected: 'Appel en cours',
    closing: 'Fin de la conversation…', error: 'Connexion indisponible',
  }[callState];

  const selectSector = (index: number) => {
    if (active) return;
    setSelectedSector(index);
    setMessages([]);
    setActions([]);
    setNotice(null);
    setCallState('idle');
  };

  return {
    sector, selectedSector, selectSector, callState, status, active, messages, actions,
    notice, textInput, setTextInput, micAvailable, micMuted, backendWorking, audioRef,
    transcriptRef, startCall, hangUp, submitMessage, toggleMicrophone,
  };
}
