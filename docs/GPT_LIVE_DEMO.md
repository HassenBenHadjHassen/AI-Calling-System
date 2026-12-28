# Homepage GPT-Live demo

The public homepage (`/#demo`) and `/demo` share a French GPT-Live assistant with general business, healthcare reception, and building services scenarios. The general VoxFlow presentation is selected initially.

## Local setup

Use Node.js 22.6 or newer. Install the existing dependencies with `npm install`, then set the following server variables in `.env.local` (or in the existing `.env`):

```dotenv
OPENAI_API_KEY=<your OpenAI project API key>
OPENAI_LIVE_MODEL=gpt-live-1.2
OPENAI_LIVE_VOICE=brise
OPENAI_LIVE_BACKEND_MODEL=gpt-5.6-terra
APP_URL=http://localhost:3000
```

The two model variables have these defaults. The OpenAI project needs access to both models and sufficient API credits. Voice duration and delegated reasoning are billed separately. Do not prefix credentials with `NEXT_PUBLIC_`.

The demo defaults to GPT-Live-1.2 with the French voice `brise` and `speech_eagerness: "low"` to give callers time to finish. Existing environment values override the defaults. Update `OPENAI_LIVE_MODEL` if it still selects `gpt-live-1`. To compare voices, set `OPENAI_LIVE_VOICE` to `sillage` or `marin`, restart `ai-calling-demo` and start a new call.

Start the server:

```powershell
npm run dev
```

Open `http://localhost:3000/#demo`. Grant microphone access to speak, or decline it and use text questions with spoken replies. Use the audio player's controls if autoplay is blocked. HTTPS is required outside localhost. If choosing another port, pass `-- --port <port>` and update `APP_URL` accordingly. Setting `PORT` in `.env` does not set the Next.js CLI's listening port.

The homepage voice demo needs no database, Twilio, Vapi, Stripe API connection, Google Calendar credentials, or worker. It reads the same locally configured pricing as the pricing page, without sending Stripe credentials to OpenAI. Those integrations are required separately for the actual business workflows.

## Connection and behavior

1. The browser creates an audio peer and event channel, gathers ICE candidates, and posts `{ sector, sdp }` to `/api/realtime-session`.
2. The server validates the request and origin, applies limits, and calls `client.live.create()` (`POST /v1/live/sessions`). Models, voice, prompts and tools are controlled on the server. The browser receives only the session ID and SDP answer.
3. The browser waits for `session.started`, then sends queued text through `response.item.create` and `response.create`. Transcripts use `session.input_transcript.delta` and `session.output_transcript.delta`.
4. Detailed service questions and simulated actions use Responses delegation. Completed function calls from nested `response.output_item.done` events display a simulation card. Results report `displayed`, then the backend response continues after its completed event. The assistant acknowledges the request in ordinary phone language without claiming an external action took place.
5. Calls close with `session.close`; media tracks, pending requests, and timers are released. The UI ends the demo after three minutes. Connection failure is visible and never replaced with scripted replies.

All appointment, SMS, callback and alert tools are browser-only simulations. No records, messages or calendar events are created. Use fictitious details. Session recording storage is disabled with `store: false`; this setting does not override OpenAI's API data handling policies. Refreshing the page clears displayed conversations and actions.

## Public deployment

- Set `APP_URL` to the public HTTPS origin and retain the two model variables and API key on the server.
- Preserve WebRTC outbound connectivity and allow the session endpoint enough time for its 25-second upstream timeout.
- Each application process permits three starts per visitor per ten minutes and 30 total starts per ten minutes, including failed upstream attempts. Configure the trusted reverse proxy to overwrite forwarded IP headers. Use a shared limit at the proxy when running multiple instances; the in-memory limit resets on process restart.
- The three-minute cutoff is a browser UX limit, not a server-enforced spending cap. Set an OpenAI project budget and enforce stronger shared admission/session controls before serving high-volume public traffic.
- This demo does not enable real telephone/SMS/calendar operations, change `DRY_RUN`, deploy the site, or alter account settings.

## Verification

```powershell
npx --no-install vitest run tests/unit/realtime-session.test.ts tests/unit/live-demo.test.ts
npm run typecheck
npx --no-install eslint src/components/VoiceSimulator.tsx src/lib/live-demo.ts src/lib/live-demo-session.ts src/app/api/realtime-session/route.ts
npm run build
```

In the browser, check that a pricing question gets the configured rates, a quote request displays a card labelled “Simulation uniquement”, denied microphone access still allows text with audio output, and hanging up releases the microphone. Missing credentials, unavailable credits, rate limits and connection failures must show an error with a retry option.

Official API references: [GPT-Live WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc?voice-api=live), [delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation), and [prompting](https://developers.openai.com/api/docs/guides/live-prompting).
