import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/realtime-session/route';

// Serve the existing session handler behind nginx without building the website.
const port = Number(process.env.VOICE_DEMO_PORT || 4051);
const path = '/api/realtime-session';
const server = createServer(async (req, res) => {
  if (req.url !== path) {
    res.writeHead(404).end();
    return;
  }
  if (req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST' }).end();
    return;
  }

  const controller = new AbortController();
  res.on('close', () => controller.abort());
  try {
    const request = new NextRequest(`http://127.0.0.1:${port}${path}`, {
      method: 'POST',
      headers: req.headers as HeadersInit,
      body: Readable.toWeb(req) as ReadableStream<Uint8Array>,
      signal: controller.signal,
    });
    const response = await POST(request);
    const body = await response.text();
    res.writeHead(response.status, Object.fromEntries(response.headers)).end(body);
  } catch {
    res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(JSON.stringify({ message: 'La démonstration vocale est temporairement indisponible.' }));
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Voice demo listening on 127.0.0.1:${port}`));
