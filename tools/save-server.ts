// Offline save folder: <home>/Documents/EVCity. Served by the local Vite server (npm run dev / preview), this PC only.
import { mkdirSync, readFileSync, writeFileSync, renameSync, copyFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const DIR = join(homedir(), 'Documents', 'EVCity');
const FILE = join(DIR, 'save.json');
const MAX = 64 * 1024;

export function handleSave(req: IncomingMessage, res: ServerResponse, file = FILE): void {
  const send = (code: number, body = ''): void => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(body); };
  // only this computer, and only the game page itself (a custom header cannot be sent by another website without permission)
  const local = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress ?? '');
  const host = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? '');
  if (!local || !host || req.headers['x-evcity-save'] !== '1') return send(403);
  if (req.method === 'GET') return send(200, existsSync(file) ? readFileSync(file, 'utf8') : 'null');
  if (req.method !== 'PUT') return send(405);
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > MAX) req.destroy(); });
  req.on('end', () => {
    try {
      const one = JSON.parse(body) as { id?: unknown };
      if (typeof one?.id !== 'string') return send(400);
      mkdirSync(join(file, '..'), { recursive: true });
      // one file, many games: only the game being played is replaced, the others stay as they are
      let slots: { id?: string }[] = [];
      if (existsSync(file)) {
        try { const old = JSON.parse(readFileSync(file, 'utf8')); slots = Array.isArray(old?.slots) ? old.slots : [{ ...old, id: 'first' }]; }
        catch { copyFileSync(file, `${file}.damaged-${Date.now()}`); }
      }
      slots = [...slots.filter((s) => s.id !== one.id), one];
      writeFileSync(`${file}.tmp`, JSON.stringify({ slots })); // write aside, then swap: a crash cannot leave half a save
      if (existsSync(file)) copyFileSync(file, `${file}.bak`);
      renameSync(`${file}.tmp`, file);
      send(200, '{}');
    } catch { send(400); }
  });
}

export function saveFolder(): Plugin {
  const use = (s: { middlewares: { use: (path: string, fn: (q: IncomingMessage, r: ServerResponse) => void) => void } }): void => { s.middlewares.use('/__evcity/save', (q, r) => handleSave(q, r)); };
  return { name: 'evcity-save-folder', configureServer: use, configurePreviewServer: use };
}
