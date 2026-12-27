import express from 'express';
import http from 'http';
import path from 'path';
import { randomBytes } from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TARGET_KILLS = 5;
const MAX_HP = 100;
const GRENADE_RADIUS = 8.5;
const GRENADE_DAMAGE = 50;
const GRENADE_COOLDOWN_MS = 9200; // slight buffer under 10s client cooldown
const ROOM_TTL_MS = 30 * 60 * 1000;
const MAX_ROOMS = 500;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Authoritative weapon table matching src/components/shooter/shooterWeapons.ts
interface ServerWeaponRule {
  damage: number;
  headshotMult: number;
  minIntervalMs: number;
  pellets: number;
  maxRange: number;
}

const WEAPON_RULES: Record<string, ServerWeaponRule> = {
  makarov: { damage: 24, headshotMult: 2.0, minIntervalMs: 140, pellets: 1, maxRange: 180 },
  glock17: { damage: 26, headshotMult: 2.1, minIntervalMs: 110, pellets: 1, maxRange: 180 },
  usp: { damage: 31, headshotMult: 2.25, minIntervalMs: 130, pellets: 1, maxRange: 190 },
  beretta: { damage: 29, headshotMult: 2.15, minIntervalMs: 120, pellets: 1, maxRange: 180 },
  revolver: { damage: 56, headshotMult: 2.45, minIntervalMs: 320, pellets: 1, maxRange: 200 },
  deagle: { damage: 50, headshotMult: 2.4, minIntervalMs: 210, pellets: 1, maxRange: 200 },
  uzi: { damage: 19, headshotMult: 1.85, minIntervalMs: 42, pellets: 1, maxRange: 160 },
  mp7: { damage: 21, headshotMult: 1.95, minIntervalMs: 48, pellets: 1, maxRange: 170 },
  mp5: { damage: 23, headshotMult: 2.0, minIntervalMs: 52, pellets: 1, maxRange: 180 },
  p90: { damage: 20, headshotMult: 1.9, minIntervalMs: 45, pellets: 1, maxRange: 180 },
  vector: { damage: 22, headshotMult: 2.0, minIntervalMs: 36, pellets: 1, maxRange: 170 },
  nova: { damage: 16, headshotMult: 1.65, minIntervalMs: 55, pellets: 7, maxRange: 110 },
  m870: { damage: 19, headshotMult: 1.75, minIntervalMs: 50, pellets: 8, maxRange: 110 },
  spas12: { damage: 17, headshotMult: 1.7, minIntervalMs: 40, pellets: 8, maxRange: 110 },
  aa12: { damage: 15, headshotMult: 1.6, minIntervalMs: 35, pellets: 6, maxRange: 100 },
  ak47: { damage: 36, headshotMult: 2.35, minIntervalMs: 85, pellets: 1, maxRange: 220 },
  famas: { damage: 27, headshotMult: 2.15, minIntervalMs: 58, pellets: 1, maxRange: 220 },
  m4a1: { damage: 31, headshotMult: 2.25, minIntervalMs: 70, pellets: 1, maxRange: 220 },
  scar: { damage: 42, headshotMult: 2.3, minIntervalMs: 92, pellets: 1, maxRange: 220 },
  aug: { damage: 34, headshotMult: 2.25, minIntervalMs: 76, pellets: 1, maxRange: 220 },
  rpk: { damage: 34, headshotMult: 2.15, minIntervalMs: 80, pellets: 1, maxRange: 220 },
  m249: { damage: 30, headshotMult: 2.1, minIntervalMs: 60, pellets: 1, maxRange: 220 },
  sr25: { damage: 62, headshotMult: 2.4, minIntervalMs: 200, pellets: 1, maxRange: 240 },
  awp: { damage: 112, headshotMult: 2.7, minIntervalMs: 700, pellets: 1, maxRange: 260 },
  barrett: { damage: 180, headshotMult: 3.0, minIntervalMs: 800, pellets: 1, maxRange: 260 },
};

interface ShooterPlayer {
  id: string;
  name: string;
  ws: WebSocket;
  isHost: boolean;
  hp: number;
  kills: number;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  weaponId: string;
  sliding: boolean;
  lastHitAt: number;
  lastGrenadeAt: number;
  pendingGrenade: { thrownAt: number; exploded: boolean } | null;
  msgWindowStart: number;
  msgCount: number;
  respawnTimer: ReturnType<typeof setTimeout> | null;
}

interface ShooterRoom {
  code: string;
  status: 'waiting' | 'playing' | 'finished';
  host: ShooterPlayer;
  guest: ShooterPlayer | null;
  createdAt: number;
  updatedAt: number;
}

const rooms = new Map<string, ShooterRoom>();
const socketMeta = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

function generateCode(): string {
  for (let tries = 0; tries < 20; tries++) {
    const bytes = randomBytes(6);
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[bytes[i] % CODE_CHARS.length];
    }
    if (!rooms.has(code)) return code;
  }
  return randomBytes(3).toString('hex').toUpperCase();
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 20);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampFinite(val: unknown, min: number, max: number, fallback = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function send(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getPlayers(room: ShooterRoom): ShooterPlayer[] {
  return room.guest ? [room.host, room.guest] : [room.host];
}

function getOpponent(room: ShooterRoom, playerId: string): ShooterPlayer | null {
  if (room.host.id === playerId) return room.guest;
  if (room.guest && room.guest.id === playerId) return room.host;
  return null;
}

function broadcast(room: ShooterRoom, payload: Record<string, unknown>): void {
  for (const p of getPlayers(room)) {
    send(p.ws, payload);
  }
}

function buildScoreMap(room: ShooterRoom): Record<string, number> {
  const scores: Record<string, number> = { [room.host.id]: room.host.kills };
  if (room.guest) scores[room.guest.id] = room.guest.kills;
  return scores;
}

function clearRespawn(player: ShooterPlayer | null): void {
  if (player && player.respawnTimer) {
    clearTimeout(player.respawnTimer);
    player.respawnTimer = null;
  }
}

function pickOppositeSpawn(otherX: number, otherZ: number): { x: number; z: number; yaw: number } {
  const candidates: Array<[number, number]> = [
    [0, 34],
    [0, -34],
    [-36, 0],
    [36, 0],
    [-28, -28],
    [28, 28],
    [-28, 28],
    [28, -28],
  ];
  let best = candidates[0];
  let bestDist = -1;
  for (const c of candidates) {
    const d = Math.hypot(c[0] - otherX, c[1] - otherZ);
    if (d > bestDist) {
      bestDist = d;
      best = c;
    }
  }
  const yaw = Math.atan2(-(otherX - best[0]), -(otherZ - best[1]));
  return { x: best[0], z: best[1], yaw };
}

function startRoomMatch(room: ShooterRoom): void {
  if (!room.guest) return;
  clearRespawn(room.host);
  clearRespawn(room.guest);

  room.status = 'playing';
  room.updatedAt = Date.now();

  room.host.hp = MAX_HP;
  room.host.kills = 0;
  room.host.alive = true;
  room.host.x = 0;
  room.host.y = 1.68;
  room.host.z = 34;
  room.host.yaw = 0;
  room.host.pitch = 0;
  room.host.pendingGrenade = null;
  room.host.lastGrenadeAt = 0;

  room.guest.hp = MAX_HP;
  room.guest.kills = 0;
  room.guest.alive = true;
  room.guest.x = 0;
  room.guest.y = 1.68;
  room.guest.z = -34;
  room.guest.yaw = Math.PI;
  room.guest.pitch = 0;
  room.guest.pendingGrenade = null;
  room.guest.lastGrenadeAt = 0;

  broadcast(room, {
    type: 'match_start',
    targetKills: TARGET_KILLS,
    scores: buildScoreMap(room),
    players: [
      { id: room.host.id, name: room.host.name, isHost: true },
      { id: room.guest.id, name: room.guest.name, isHost: false },
    ],
    spawns: {
      [room.host.id]: { x: 0, z: 34, yaw: 0 },
      [room.guest.id]: { x: 0, z: -34, yaw: Math.PI },
    },
  });
}

function applyAuthoritativeDamage(
  room: ShooterRoom,
  attacker: ShooterPlayer,
  victim: ShooterPlayer,
  damage: number,
  weaponId: string,
  headshot: boolean
): void {
  if (room.status !== 'playing' || !victim.alive) return;

  const applied = Math.max(1, Math.min(200, Math.round(damage)));
  victim.hp = Math.max(0, victim.hp - applied);
  room.updatedAt = Date.now();

  broadcast(room, {
    type: 'damage_event',
    attackerId: attacker.id,
    victimId: victim.id,
    hp: victim.hp,
    damage: applied,
    weaponId,
    headshot,
  });

  if (victim.hp <= 0) {
    victim.alive = false;
    attacker.kills += 1;
    const scores = buildScoreMap(room);

    broadcast(room, {
      type: 'kill_event',
      attackerId: attacker.id,
      attackerName: attacker.name,
      victimId: victim.id,
      victimName: victim.name,
      weaponId,
      headshot,
      scores,
    });

    if (attacker.kills >= TARGET_KILLS) {
      room.status = 'finished';
      clearRespawn(room.host);
      clearRespawn(room.guest);
      broadcast(room, {
        type: 'match_over',
        winnerId: attacker.id,
        winnerName: attacker.name,
        scores,
      });
    } else {
      clearRespawn(victim);
      victim.respawnTimer = setTimeout(() => {
        if (room.status !== 'playing') return;
        const sp = pickOppositeSpawn(attacker.x, attacker.z);
        victim.x = sp.x;
        victim.y = 1.68;
        victim.z = sp.z;
        victim.yaw = sp.yaw;
        victim.hp = MAX_HP;
        victim.alive = true;
        victim.respawnTimer = null;
        broadcast(room, {
          type: 'respawn',
          playerId: victim.id,
          x: sp.x,
          z: sp.z,
          yaw: sp.yaw,
          hp: MAX_HP,
        });
      }, 2400);
    }
  }
}

function leaveCurrentRoom(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta) return;
  socketMeta.delete(ws);

  const room = rooms.get(meta.roomCode);
  if (!room) return;

  const isHostLeaving = room.host.id === meta.playerId;
  clearRespawn(room.host);
  clearRespawn(room.guest);

  if (isHostLeaving) {
    if (room.guest) {
      socketMeta.delete(room.guest.ws);
      send(room.guest.ws, { type: 'peer_left', reason: 'host_closed' });
    }
    rooms.delete(room.code);
  } else if (room.guest && room.guest.id === meta.playerId) {
    room.guest = null;
    room.status = 'waiting';
    room.host.kills = 0;
    room.host.hp = MAX_HP;
    room.host.alive = true;
    room.updatedAt = Date.now();
    send(room.host.ws, { type: 'peer_left', reason: 'guest_left' });
  }
}

async function bootstrap(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/shooter/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws/shooter',
    maxPayload: 4096,
  });

  const aliveMap = new WeakMap<WebSocket, boolean>();

  wss.on('connection', (ws) => {
    aliveMap.set(ws, true);
    ws.on('pong', () => {
      aliveMap.set(ws, true);
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      if (typeof type !== 'string') return;

      if (type === 'create_room') {
        leaveCurrentRoom(ws);
        if (rooms.size >= MAX_ROOMS) {
          send(ws, { type: 'error', code: 'server_full' });
          return;
        }
        const code = generateCode();
        const playerId = randomBytes(6).toString('hex');
        const name = sanitizeName(msg.name, 'Player 1');
        const host: ShooterPlayer = {
          id: playerId,
          name,
          ws,
          isHost: true,
          hp: MAX_HP,
          kills: 0,
          alive: true,
          x: 0,
          y: 1.68,
          z: 34,
          yaw: 0,
          pitch: 0,
          weaponId: 'm4a1',
          sliding: false,
          lastHitAt: 0,
          lastGrenadeAt: 0,
          pendingGrenade: null,
          msgWindowStart: Date.now(),
          msgCount: 0,
          respawnTimer: null,
        };
        const room: ShooterRoom = {
          code,
          status: 'waiting',
          host,
          guest: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        rooms.set(code, room);
        socketMeta.set(ws, { roomCode: code, playerId });
        send(ws, {
          type: 'room_created',
          code,
          youId: playerId,
          name,
          isHost: true,
          targetKills: TARGET_KILLS,
        });
        return;
      }

      if (type === 'join_room') {
        leaveCurrentRoom(ws);
        const rawCode = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        if (!/^[A-Z0-9]{6}$/.test(rawCode)) {
          send(ws, { type: 'error', code: 'invalid_code' });
          return;
        }
        const room = rooms.get(rawCode);
        if (!room) {
          send(ws, { type: 'error', code: 'room_not_found' });
          return;
        }
        if (room.guest) {
          send(ws, { type: 'error', code: 'room_full' });
          return;
        }
        const playerId = randomBytes(6).toString('hex');
        const name = sanitizeName(msg.name, 'Player 2');
        const guest: ShooterPlayer = {
          id: playerId,
          name,
          ws,
          isHost: false,
          hp: MAX_HP,
          kills: 0,
          alive: true,
          x: 0,
          y: 1.68,
          z: -34,
          yaw: Math.PI,
          pitch: 0,
          weaponId: 'm4a1',
          sliding: false,
          lastHitAt: 0,
          lastGrenadeAt: 0,
          pendingGrenade: null,
          msgWindowStart: Date.now(),
          msgCount: 0,
          respawnTimer: null,
        };
        room.guest = guest;
        room.updatedAt = Date.now();
        socketMeta.set(ws, { roomCode: rawCode, playerId });

        send(ws, {
          type: 'room_joined',
          code: rawCode,
          youId: playerId,
          name,
          isHost: false,
          opponent: { id: room.host.id, name: room.host.name },
          targetKills: TARGET_KILLS,
        });

        send(room.host.ws, {
          type: 'opponent_joined',
          opponent: { id: guest.id, name: guest.name },
        });
        return;
      }

      if (type === 'leave_room') {
        leaveCurrentRoom(ws);
        return;
      }

      const meta = socketMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const self = room.host.id === meta.playerId ? room.host : room.guest;
      if (!self) return;

      // Lightweight per-socket rate limit (90 msgs / sec max)
      const now = Date.now();
      if (now - self.msgWindowStart > 1000) {
        self.msgWindowStart = now;
        self.msgCount = 1;
      } else {
        self.msgCount += 1;
        if (self.msgCount > 90) return;
      }

      if (type === 'start_match') {
        if (self.isHost && room.guest && room.status === 'waiting') {
          startRoomMatch(room);
        }
        return;
      }

      if (type === 'rematch') {
        if (room.guest && room.status === 'finished') {
          startRoomMatch(room);
        }
        return;
      }

      const opponent = getOpponent(room, self.id);
      if (!opponent || room.status !== 'playing') return;

      if (type === 'state') {
        self.x = clampFinite(msg.x, -74, 74, self.x);
        self.y = clampFinite(msg.y, -15, 25, self.y);
        self.z = clampFinite(msg.z, -74, 74, self.z);
        self.yaw = clampFinite(msg.yaw, -Math.PI * 4, Math.PI * 4, self.yaw);
        self.pitch = clampFinite(msg.pitch, -1.6, 1.6, self.pitch);
        if (typeof msg.weaponId === 'string' && WEAPON_RULES[msg.weaponId]) {
          self.weaponId = msg.weaponId;
        }
        self.sliding = Boolean(msg.sliding);
        room.updatedAt = now;

        send(opponent.ws, {
          type: 'peer_state',
          x: self.x,
          y: self.y,
          z: self.z,
          yaw: self.yaw,
          pitch: self.pitch,
          weaponId: self.weaponId,
          sliding: self.sliding,
          hp: self.hp,
          alive: self.alive,
        });
        return;
      }

      if (type === 'shoot') {
        const wId = typeof msg.weaponId === 'string' && WEAPON_RULES[msg.weaponId] ? msg.weaponId : self.weaponId;
        send(opponent.ws, {
          type: 'peer_shoot',
          fx: clampFinite(msg.fx, -90, 90, self.x),
          fy: clampFinite(msg.fy, -15, 35, self.y),
          fz: clampFinite(msg.fz, -90, 90, self.z),
          tx: clampFinite(msg.tx, -260, 260, opponent.x),
          ty: clampFinite(msg.ty, -60, 80, opponent.y),
          tz: clampFinite(msg.tz, -260, 260, opponent.z),
          weaponId: wId,
          color: clampFinite(msg.color, 0, 0xffffff, 0xffb703),
        });
        return;
      }

      if (type === 'hit') {
        if (!self.alive || !opponent.alive) return;
        const wId = typeof msg.weaponId === 'string' && WEAPON_RULES[msg.weaponId] ? msg.weaponId : '';
        const rule = WEAPON_RULES[wId];
        if (!rule) return;
        if (now - self.lastHitAt < rule.minIntervalMs) return;

        const dist = Math.hypot(self.x - opponent.x, self.z - opponent.z);
        if (dist > rule.maxRange) return;

        self.lastHitAt = now;
        const isHead = Boolean(msg.headshot);
        const dmg = rule.damage * (isHead ? rule.headshotMult : 1);
        applyAuthoritativeDamage(room, self, opponent, dmg, wId, isHead);
        return;
      }

      if (type === 'grenade') {
        if (!self.alive) return;
        if (now - self.lastGrenadeAt < GRENADE_COOLDOWN_MS) return;
        self.lastGrenadeAt = now;
        self.pendingGrenade = { thrownAt: now, exploded: false };

        send(opponent.ws, {
          type: 'peer_grenade',
          sx: clampFinite(msg.sx, -80, 80, self.x),
          sy: clampFinite(msg.sy, -10, 30, self.y),
          sz: clampFinite(msg.sz, -80, 80, self.z),
          vx: clampFinite(msg.vx, -45, 45, 0),
          vy: clampFinite(msg.vy, -30, 35, 6),
          vz: clampFinite(msg.vz, -45, 45, 0),
        });
        return;
      }

      if (type === 'grenade_explode') {
        const pending = self.pendingGrenade;
        if (!pending || pending.exploded || now - pending.thrownAt > 3500) return;
        pending.exploded = true;

        const cx = clampFinite(msg.cx, -85, 85, 0);
        const cz = clampFinite(msg.cz, -85, 85, 0);

        if (opponent.alive) {
          const d = Math.hypot(opponent.x - cx, opponent.z - cz);
          if (d <= GRENADE_RADIUS) {
            const falloff = d <= 5.5 ? 1 : Math.max(0.4, 1 - (d - 5.5) / (GRENADE_RADIUS - 5.5));
            applyAuthoritativeDamage(room, self, opponent, GRENADE_DAMAGE * falloff, 'frag', false);
          }
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
    });

    ws.on('error', () => {
      leaveCurrentRoom(ws);
    });
  });

  // Periodic heartbeat & stale room cleanup
  const pingInterval = setInterval(() => {
    for (const ws of wss.clients) {
      if (aliveMap.get(ws) === false) {
        ws.terminate();
        continue;
      }
      aliveMap.set(ws, false);
      ws.ping();
    }
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (now - room.updatedAt > ROOM_TTL_MS) {
        clearRespawn(room.host);
        clearRespawn(room.guest);
        rooms.delete(code);
      }
    }
  }, 25000);

  wss.on('close', () => clearInterval(pingInterval));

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
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
