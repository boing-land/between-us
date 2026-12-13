// Between Us relay: lets two or more phones share one game.
// The app (share.js) calls ./sync.php?action=... with a small JSON body. This Worker answers exactly as the app expects.
// One room per 4 digit code, kept in one Durable Object, so the moves of a room are taken one at a time and in order.
// Privacy: only the room's game state is kept, nothing about the phones (no address, no browser name, no logs of what is played).
import { DurableObject } from 'cloudflare:workers';

// Limits. The timings can be made shorter for the tests through the environment; the site uses these defaults.
const DEFAULTS = {
  HOST_TIMEOUT_MS: 60_000,        // the game master's phone sends a sign of life every 1 to 4 seconds; after 60 seconds of silence the room is gone
  HARD_LIMIT_MS: 4 * 3600_000,    // no room lives longer than 4 hours, whatever happens
  FOLLOWER_WINDOW_MS: 10_000,     // a phone that has not asked for 10 seconds no longer counts as following (they ask every second)
  MAX_FOLLOWERS: 8,               // phones that may follow one room at the same time
  CREATES_PER_MINUTE: 60,         // new rooms per minute, for the whole site
  MAX_WAIT_MS: 2_000,             // longest a ball call is held (the app gives up after 2.5 seconds)
};
const MAX_BODY = 16_384;          // a room's state is a few KB; anything larger is refused
const MAX_BALL = 2_048;           // one phone's word in Tennis or Air hockey
const ACTIONS = new Set(['create', 'push', 'beat', 'stop', 'get', 'play', 'ball']);
const CODE = /^[0-9]{4}$/, SECRET = /^[0-9a-f]{32}$/, CLIENT = /^[A-Za-z0-9_-]{0,64}$/;

const limit = (env, name) => { const v = Number(env?.[name]); return Number.isFinite(v) && v > 0 ? v : DEFAULTS[name]; };
const reply = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isSeq = v => Number.isInteger(v) && v >= -1;
const hex = bytes => [...crypto.getRandomValues(new Uint8Array(bytes))].map(b => b.toString(16).padStart(2, '0')).join('');

// The shape each action must have. Anything else is answered 400 and never reaches a room.
function shapeOk(action, b) {
  const keys = Object.keys(b);
  const only = allowed => keys.every(k => allowed.includes(k));
  switch (action) {
    case 'create': return keys.length === 0;
    case 'push': return only(['code', 'secret', 'state']) && CODE.test(b.code) && SECRET.test(b.secret) && isObject(b.state);
    case 'beat': case 'stop': return only(['code', 'secret']) && CODE.test(b.code) && SECRET.test(b.secret);
    case 'get': return only(['code', 'client', 'seq']) && CODE.test(b.code) && typeof b.client === 'string' && CLIENT.test(b.client) && isSeq(b.seq);
    case 'play': return only(['code', 'seq', 'state', 'client']) && CODE.test(b.code) && isSeq(b.seq) && isObject(b.state) && isObject(b.state.classic)
      && typeof b.client === 'string' && CLIENT.test(b.client);
    case 'ball': return only(['code', 'side', 'msg', 'wait', 'seen']) && CODE.test(b.code) && (b.side === 0 || b.side === 1) && isObject(b.msg)
      && JSON.stringify(b.msg).length <= MAX_BALL && Number.isFinite(b.wait) && b.wait >= 0 && Number.isInteger(b.seen) && b.seen >= 0;
  }
  return false;
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    const action = new URL(request.url).searchParams.get('action');
    if (!ACTIONS.has(action)) return reply(400, { error: 'action' });
    if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return reply(415, { error: 'type' });
    const declared = Number(request.headers.get('Content-Length') || 0);
    if (declared > MAX_BODY) return reply(413, { error: 'size' });
    const raw = await readCapped(request);
    if (raw === null) return reply(413, { error: 'size' });
    let body;
    try { body = JSON.parse(raw); } catch { return reply(400, { error: 'json' }); }
    if (!isObject(body) || !shapeOk(action, body)) return reply(400, { error: 'shape' });

    if (action === 'create') {
      const gate = env.ROOMS.get(env.ROOMS.idFromName('limits'));
      if (!(await gate.allowCreate())) return reply(429, { error: 'busy' });
      const secret = hex(16);
      for (let i = 0; i < 30; i++) {
        const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0');
        if (await roomFor(env, code).open(secret)) return reply(200, { code, secret });
      }
      return reply(503, { error: 'full' });
    }
    const { status, data } = await roomFor(env, body.code).act(action, body);
    return reply(status, data);
  },
};
const roomFor = (env, code) => env.ROOMS.get(env.ROOMS.idFromName('room:' + code));

async function readCapped(request) {
  if (!request.body) return '';
  const reader = request.body.getReader(); const parts = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) { try { await reader.cancel(); } catch {} return null; }
    parts.push(value);
  }
  const all = new Uint8Array(size); let at = 0;
  for (const p of parts) { all.set(p, at); at += p.byteLength; }
  return new TextDecoder().decode(all);
}

// One class, two uses: a room (named "room:<code>") and the site-wide counter of new rooms (named "limits").
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = undefined;          // {secret, created, hostSeen, seq, state} once loaded; null when there is no room
    this.followers = new Map();     // random id each phone makes for itself -> when it last asked. Kept in memory only, never stored.
    this.ball = [null, null];       // the latest word of each side in Tennis or Air hockey. Kept in memory only.
    this.waiting = [];              // ball calls held open: {side, seen, wake}
    this.savedHostSeen = 0;
  }
  L(name) { return limit(this.env, name); }

  // ---- the site-wide counter ----
  async allowCreate() {
    const minute = Math.floor(Date.now() / 60_000);
    const w = (await this.ctx.storage.get('window')) || { minute, count: 0 };
    if (w.minute !== minute) { w.minute = minute; w.count = 0; }
    if (w.count >= this.L('CREATES_PER_MINUTE')) return false;
    w.count++;
    await this.ctx.storage.put('window', w);
    return true;
  }

  // ---- a room ----
  async load() {
    if (this.room === undefined) {
      this.room = (await this.ctx.storage.get('room')) || null;
      this.savedHostSeen = this.room?.hostSeen || 0;
    }
    return this.room;
  }
  alive(now = Date.now()) {
    const r = this.room;
    return !!r && now - r.hostSeen <= this.L('HOST_TIMEOUT_MS') && now - r.created <= this.L('HARD_LIMIT_MS');
  }
  async save() { await this.ctx.storage.put('room', this.room); this.savedHostSeen = this.room.hostSeen; }
  async plan() {
    const r = this.room;
    await this.ctx.storage.setAlarm(Math.min(r.hostSeen + this.L('HOST_TIMEOUT_MS'), r.created + this.L('HARD_LIMIT_MS')) + 1000);
  }
  async wipe() {
    this.room = null; this.followers.clear(); this.ball = [null, null];
    for (const w of this.waiting.splice(0)) w.wake();
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
  async alarm() {
    await this.load();
    if (!this.alive()) await this.wipe(); else await this.plan();
  }
  // A code is free when no living room uses it.
  async open(secret) {
    await this.load();
    if (this.alive()) return false;
    if (this.room) await this.wipe();
    const now = Date.now();
    this.room = { secret, created: now, hostSeen: now, seq: 0, state: null };
    await this.save(); await this.plan();
    return true;
  }
  // The game master's phone is still there. Written to storage at most every 10 seconds; the alarm follows.
  async hostHere() {
    this.room.hostSeen = Date.now();
    if (this.room.hostSeen - this.savedHostSeen >= 10_000) { await this.save(); await this.plan(); }
  }
  count(now = Date.now()) {
    for (const [id, seen] of this.followers) if (now - seen > this.L('FOLLOWER_WINDOW_MS')) this.followers.delete(id);
    return this.followers.size;
  }
  // A phone that follows. A new phone beyond the limit is turned away.
  follower(client) {
    if (!client) return true;
    const now = Date.now();
    if (!this.followers.has(client) && this.count(now) >= this.L('MAX_FOLLOWERS')) return false;
    this.followers.set(client, now);
    return true;
  }
  owner(b) {
    const a = this.room.secret, c = b.secret;
    let diff = a.length ^ c.length;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ (c.charCodeAt(i) || 0);
    return diff === 0;
  }

  async act(action, b) {
    await this.load();
    if (!this.alive()) { if (this.room) await this.wipe(); return { status: 404, data: { error: 'none' } }; }
    const r = this.room;
    switch (action) {
      case 'push': case 'beat': case 'stop': {
        if (!this.owner(b)) return { status: 403, data: { error: 'secret' } };
        if (action === 'stop') { await this.wipe(); return { status: 200, data: { ok: true } }; }
        r.hostSeen = Date.now();
        if (action === 'push') {
          const text = JSON.stringify(b.state);
          if (text !== r.state) { r.state = text; r.seq++; await this.save(); await this.plan(); }
          else await this.hostHere();
        } else await this.hostHere();
        return { status: 200, data: { followers: this.count(), seq: r.seq } };
      }
      case 'get': {
        if (!b.client) await this.hostHere();
        else if (!this.follower(b.client)) return { status: 429, data: { error: 'full' } };
        if (b.seq === r.seq) return { status: 200, data: { same: true, seq: r.seq } };
        return { status: 200, data: { seq: r.seq, state: r.state === null ? null : JSON.parse(r.state) } };
      }
      case 'play': {
        if (!b.client) await this.hostHere();
        else if (!this.follower(b.client)) return { status: 429, data: { error: 'full' } };
        const current = r.state === null ? null : JSON.parse(r.state);
        // The game master's phone is not showing a classic game at this moment.
        if (!isObject(current?.classic)) return { status: 403, data: { seq: r.seq } };
        if (b.seq !== r.seq) return { status: 409, data: { seq: r.seq, state: current } };
        r.state = JSON.stringify(b.state); r.seq++;
        await this.save();
        return { status: 200, data: { seq: r.seq } };
      }
      case 'ball': {
        const side = b.side, other = 1 - side;
        this.ball[side] = b.msg;
        // Wake the other phone's held call if this word is newer than what it has seen.
        for (const w of [...this.waiting]) if (w.side === other && Number(b.msg.k) > w.seen) w.wake();
        const newer = () => !!this.ball[other] && Number(this.ball[other].k) > b.seen;
        const wait = Math.min(b.wait, this.L('MAX_WAIT_MS'));
        if (wait > 0 && !newer()) {
          await new Promise(resolve => {
            const w = { side, seen: b.seen, wake: () => { clearTimeout(t); this.waiting = this.waiting.filter(x => x !== w); resolve(); } };
            const t = setTimeout(w.wake, wait);
            this.waiting.push(w);
          });
        }
        if (!this.room) return { status: 404, data: { error: 'none' } };
        return { status: 200, data: { other: this.ball[other] } };
      }
    }
    return { status: 400, data: { error: 'action' } };
  }
}
