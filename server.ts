import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BroadcastState, ByTeam, KnockoutBracket, MatchFixture } from './src/types/fixture.ts';
import {
  createDefaultBroadcastState,
  generateStandaloneVmixHtml,
} from './src/utils/fixtureLogic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'fixture-state.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function sanitizeStringArray(arr: unknown, length: number, fallback: string[]): string[] {
  if (!Array.isArray(arr)) return fallback;
  return Array.from({ length }, (_, idx) => {
    const val = arr[idx];
    return typeof val === 'string' ? val.slice(0, 64) : fallback[idx] ?? '';
  });
}

function sanitizeState(raw: Partial<BroadcastState> | null | undefined): BroadcastState {
  const fallback = createDefaultBroadcastState();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const matches: MatchFixture[] = Array.isArray(raw.matches)
    ? raw.matches.slice(0, 20).map((m, i) => ({
        id: typeof m?.id === 'string' && m.id.trim() ? m.id.trim() : `m-${i + 1}`,
        time: typeof m?.time === 'string' ? m.time.slice(0, 24) : '',
        teamA: typeof m?.teamA === 'string' ? m.teamA.slice(0, 64) : '',
        teamB: typeof m?.teamB === 'string' ? m.teamB.slice(0, 64) : '',
      }))
    : fallback.matches;

  const byTeams: ByTeam[] = Array.isArray(raw.byTeams)
    ? raw.byTeams.slice(0, 24).map((t, i) => ({
        id: typeof t?.id === 'string' && t.id.trim() ? t.id.trim() : `bt-${i + 1}`,
        name: typeof t?.name === 'string' ? t.name.slice(0, 64) : '',
      }))
    : fallback.byTeams;

  const rawBracket = raw.bracket;
  const bracket: KnockoutBracket =
    rawBracket && typeof rawBracket === 'object'
      ? {
          labels: {
            round1:
              typeof rawBracket.labels?.round1 === 'string'
                ? rawBracket.labels.round1.slice(0, 32)
                : fallback.bracket.labels.round1,
            quarterFinal:
              typeof rawBracket.labels?.quarterFinal === 'string'
                ? rawBracket.labels.quarterFinal.slice(0, 32)
                : fallback.bracket.labels.quarterFinal,
            semiFinal:
              typeof rawBracket.labels?.semiFinal === 'string'
                ? rawBracket.labels.semiFinal.slice(0, 32)
                : fallback.bracket.labels.semiFinal,
            winner:
              typeof rawBracket.labels?.winner === 'string'
                ? rawBracket.labels.winner.slice(0, 32)
                : fallback.bracket.labels.winner,
          },
          round1: sanitizeStringArray(rawBracket.round1, 8, fallback.bracket.round1),
          quarterFinals: sanitizeStringArray(
            rawBracket.quarterFinals,
            4,
            fallback.bracket.quarterFinals,
          ),
          semiFinals: sanitizeStringArray(rawBracket.semiFinals, 2, fallback.bracket.semiFinals),
          winner:
            typeof rawBracket.winner === 'string'
              ? rawBracket.winner.slice(0, 64)
              : fallback.bracket.winner,
        }
      : fallback.bracket;

  const boardMode = raw.boardMode === 'knockout-bracket' ? 'knockout-bracket' : 'fixture-list';

  const animationPreset =
    raw.animationPreset === 'slanted-sweep' ||
    raw.animationPreset === 'broadcast-slam' ||
    raw.animationPreset === 'cinema-fade'
      ? raw.animationPreset
      : fallback.animationPreset;

  const aspectMode = raw.aspectMode === '1:1' ? '1:1' : '16:9';
  const bgMode = raw.bgMode === 'transparent' ? 'transparent' : 'stadium';
  const visibility = raw.visibility === 'out' ? 'out' : 'in';
  const animationSpeed =
    typeof raw.animationSpeed === 'number' && Number.isFinite(raw.animationSpeed)
      ? Math.max(0.5, Math.min(2, raw.animationSpeed))
      : fallback.animationSpeed;

  return {
    boardMode,
    headerTitle: typeof raw.headerTitle === 'string' ? raw.headerTitle.slice(0, 32) : fallback.headerTitle,
    bannerText: typeof raw.bannerText === 'string' ? raw.bannerText.slice(0, 64) : fallback.bannerText,
    leftColumnHeader:
      typeof raw.leftColumnHeader === 'string' ? raw.leftColumnHeader.slice(0, 32) : fallback.leftColumnHeader,
    rightColumnHeader:
      typeof raw.rightColumnHeader === 'string' ? raw.rightColumnHeader.slice(0, 32) : fallback.rightColumnHeader,
    vsLabel: typeof raw.vsLabel === 'string' ? raw.vsLabel.slice(0, 12) : fallback.vsLabel,
    byTeamsTitle: typeof raw.byTeamsTitle === 'string' ? raw.byTeamsTitle.slice(0, 32) : fallback.byTeamsTitle,
    showByTeams: typeof raw.showByTeams === 'boolean' ? raw.showByTeams : fallback.showByTeams,
    matches,
    byTeams,
    bracket,
    visibility,
    animationPreset,
    animationSpeed,
    aspectMode,
    bgMode,
    sequenceId:
      typeof raw.sequenceId === 'number' && Number.isFinite(raw.sequenceId)
        ? raw.sequenceId
        : fallback.sequenceId,
    updatedAt: new Date().toISOString(),
  };
}

function loadState(): BroadcastState {
  ensureDataDir();
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as Partial<BroadcastState>;
      return sanitizeState(parsed);
    }
  } catch (err) {
    console.error('Failed to read saved fixture state, using defaults:', err);
  }
  const initial = createDefaultBroadcastState();
  saveState(initial);
  return initial;
}

function saveState(next: BroadcastState): void {
  ensureDataDir();
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist fixture state:', err);
  }
}

let currentState: BroadcastState = loadState();
const sseClients = new Set<Response>();

function broadcastSse(event: string, payload: unknown): void {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

function broadcastViewerCount(): void {
  broadcastSse('viewers', { count: sseClients.size });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/state', (_req: Request, res: Response) => {
    res.json({
      state: currentState,
      connectedViewers: sseClients.size,
    });
  });

  app.post('/api/state', (req: Request, res: Response) => {
    const body = req.body as Partial<BroadcastState> & { incrementSequence?: boolean };
    const next = sanitizeState({
      ...currentState,
      ...body,
      sequenceId: body.incrementSequence ? currentState.sequenceId + 1 : currentState.sequenceId,
    });
    currentState = next;
    saveState(currentState);
    broadcastSse('state', currentState);
    res.json({
      state: currentState,
      connectedViewers: sseClients.size,
    });
  });

  app.post('/api/trigger', (req: Request, res: Response) => {
    const action = (req.body as { action?: string })?.action;
    if (action !== 'in' && action !== 'out' && action !== 'replay') {
      res.status(400).json({ error: 'Invalid trigger action. Expected "in", "out", or "replay".' });
      return;
    }

    if (action === 'replay') {
      currentState = {
        ...currentState,
        visibility: 'in',
        sequenceId: currentState.sequenceId + 1,
        updatedAt: new Date().toISOString(),
      };
    } else {
      currentState = {
        ...currentState,
        visibility: action,
        sequenceId: currentState.sequenceId + 1,
        updatedAt: new Date().toISOString(),
      };
    }

    saveState(currentState);
    broadcastSse('trigger', {
      action,
      state: currentState,
    });

    res.json({
      state: currentState,
      connectedViewers: sseClients.size,
    });
  });

  app.post('/api/reset', (_req: Request, res: Response) => {
    currentState = {
      ...createDefaultBroadcastState(),
      sequenceId: currentState.sequenceId + 1,
    };
    saveState(currentState);
    broadcastSse('state', currentState);
    res.json({
      state: currentState,
      connectedViewers: sseClients.size,
    });
  });

  app.get('/api/export-html', (req: Request, res: Response) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.headers.host || `localhost:${PORT}`;
    const bgUrl = `${protocol}://${host}/assets/aistudio/1777141946140_ba55c8f3.png`;
    const html = generateStandaloneVmixHtml(currentState, bgUrl);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="kabaddi-fixture-vmix.html"');
    res.send(html);
  });

  app.get('/api/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`event: init\ndata: ${JSON.stringify(currentState)}\n\n`);
    broadcastViewerCount();

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
      broadcastViewerCount();
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kabaddi Fixture Broadcast Engine listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
