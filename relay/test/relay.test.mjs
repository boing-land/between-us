// Unit tests for every action, run in Miniflare: node --test test/relay.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { relay } from './mf.mjs';

const URL_ = 'http://relay.test/between-us/try/sync.php';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function caller(mf) {
  return async (action, body, init = {}) => {
    const res = await mf.dispatchFetch(`${URL_}?action=${action}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body), ...init });
    let data = {}; try { data = await res.json(); } catch {}
    return { status: res.status, data, headers: res.headers };
  };
}
const main = relay();
const post = caller(main);
const others = [];
after(async () => { await main.dispose(); for (const m of others) await m.dispose(); });
const fresh = bindings => { const m = relay(bindings); others.push(m); return caller(m); };
const cards = (text = 'What made you laugh today?') => ({ id: 'us-1', turn: 'Maya asks', label: 'Us', guess: '', text, timer: null });
const board = (moves = 0) => ({ classic: { game: 'ttt', state: { cells: Array(9).fill(null), turn: 0, moves }, scores: [0, 0], starter: 0, names: ['Maya', 'Leo'], guest: null, cpu: 0 } });

test('create: a 4 digit code and a secret', async () => {
  const r = await post('create', {});
  assert.equal(r.status, 200);
  assert.match(r.data.code, /^[0-9]{4}$/);
  assert.match(r.data.secret, /^[0-9a-f]{32}$/);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), null, 'no CORS header');
  assert.equal(r.headers.get('Cache-Control'), 'no-store');
});

test('push and beat: followers and sequence number; same state does not count as new', async () => {
  const { data: room } = await post('create', {});
  let r = await post('push', { ...room, state: cards() });
  assert.deepEqual(r.data, { followers: 0, seq: 1 });
  r = await post('push', { ...room, state: cards() });
  assert.deepEqual(r.data, { followers: 0, seq: 1 });
  r = await post('push', { ...room, state: cards('Another card') });
  assert.deepEqual(r.data, { followers: 0, seq: 2 });
  r = await post('beat', room);
  assert.deepEqual(r.data, { followers: 0, seq: 2 });
});

test('get: first call gives the state, then "same" until it changes; followers are counted', async () => {
  const { data: room } = await post('create', {});
  let g = await post('get', { code: room.code, client: 'aaaaaaaaaaaa', seq: -1 });
  assert.equal(g.status, 200); assert.deepEqual(g.data, { seq: 0, state: null });
  await post('push', { ...room, state: cards() });
  g = await post('get', { code: room.code, client: 'aaaaaaaaaaaa', seq: 0 });
  assert.deepEqual(g.data, { seq: 1, state: cards() });
  g = await post('get', { code: room.code, client: 'aaaaaaaaaaaa', seq: 1 });
  assert.deepEqual(g.data, { same: true, seq: 1 });
  await post('get', { code: room.code, client: 'bbbbbbbbbbbb', seq: 1 });
  assert.equal((await post('beat', room)).data.followers, 2);
  // the game master's own calls (client '') do not count as a follower
  await post('get', { code: room.code, client: '', seq: 1 });
  assert.equal((await post('beat', room)).data.followers, 2);
});

test('wrong code: 404 for every action', async () => {
  const p = fresh();   // an empty relay, so no room can have this code
  const code = '0000', secret = 'f'.repeat(32);
  for (const [a, b] of [['push', { code, secret, state: cards() }], ['beat', { code, secret }], ['stop', { code, secret }], ['get', { code, client: 'x', seq: -1 }],
                        ['play', { code, seq: 0, state: board(), client: 'x' }], ['ball', { code, side: 1, msg: { g: 1, k: 0, p: 1 }, wait: 0, seen: 0 }]]) {
    const r = await p(a, b);
    assert.equal(r.status, 404, a);
  }
});

test('wrong secret: 403 for push, beat and stop, and the room stays', async () => {
  const { data: room } = await post('create', {});
  const bad = { code: room.code, secret: '0'.repeat(32) };
  assert.equal((await post('push', { ...bad, state: cards() })).status, 403);
  assert.equal((await post('beat', bad)).status, 403);
  assert.equal((await post('stop', bad)).status, 403);
  assert.equal((await post('get', { code: room.code, client: 'c', seq: -1 })).status, 200);
});

test('play: 403 while no classic game is shown, 200 with the right seq, 409 with the latest board on a clash', async () => {
  const { data: room } = await post('create', {});
  await post('push', { ...room, state: cards() });
  let p = await post('play', { code: room.code, seq: 1, state: board(1), client: 'guest1' });
  assert.equal(p.status, 403);
  const push = await post('push', { ...room, state: board(0) });
  assert.equal(push.data.seq, 2);
  p = await post('play', { code: room.code, seq: 2, state: board(1), client: 'guest1' });
  assert.deepEqual([p.status, p.data], [200, { seq: 3 }]);
  // the other phone still thinks seq is 2: clash
  p = await post('play', { code: room.code, seq: 2, state: board(5), client: '' });
  assert.equal(p.status, 409);
  assert.equal(p.data.seq, 3);
  assert.deepEqual(p.data.state, board(1));
  p = await post('play', { code: room.code, seq: 3, state: board(2), client: '' });
  assert.deepEqual([p.status, p.data], [200, { seq: 4 }]);
  const g = await post('get', { code: room.code, client: 'guest1', seq: 3 });
  assert.deepEqual(g.data, { seq: 4, state: board(2) });
});

test('stop: the room is gone at once', async () => {
  const { data: room } = await post('create', {});
  await post('push', { ...room, state: cards() });
  assert.deepEqual((await post('stop', room)).data, { ok: true });
  assert.equal((await post('get', { code: room.code, client: 'c', seq: -1 })).status, 404);
  assert.equal((await post('beat', room)).status, 404);
});

test('ball: each side leaves its word and gets the other one', async () => {
  const { data: room } = await post('create', {});
  let b = await post('ball', { code: room.code, side: 0, msg: { g: 7, k: 1, ev: { kind: 'serve' }, p: 50 }, wait: 0, seen: 0 });
  assert.deepEqual([b.status, b.data], [200, { other: null }]);
  b = await post('ball', { code: room.code, side: 1, msg: { g: 7, k: 0, ev: null, p: 40 }, wait: 0, seen: 0 });
  assert.deepEqual(b.data.other, { g: 7, k: 1, ev: { kind: 'serve' }, p: 50 });
  b = await post('ball', { code: room.code, side: 0, msg: { g: 7, k: 1, ev: null, p: 51 }, wait: 0, seen: 1 });
  assert.deepEqual(b.data.other, { g: 7, k: 0, ev: null, p: 40 });
});

test('ball: a held call answers the instant the other side has something newer', async () => {
  const { data: room } = await post('create', {});
  const t0 = Date.now();
  const held = post('ball', { code: room.code, side: 1, msg: { g: 1, k: 0, p: 1 }, wait: 1500, seen: 0 });
  await sleep(200);
  await post('ball', { code: room.code, side: 0, msg: { g: 1, k: 1, ev: { kind: 'hit' }, p: 2 }, wait: 0, seen: 0 });
  const b = await held; const took = Date.now() - t0;
  assert.equal(b.data.other.k, 1);
  assert.ok(took < 1000, `answered after ${took} ms`);
});

test('ball: with nothing newer the call is held for wait ms, never longer than 2 s', async () => {
  const { data: room } = await post('create', {});
  let t0 = Date.now();
  await post('ball', { code: room.code, side: 1, msg: { g: 1, k: 0, p: 1 }, wait: 180, seen: 0 });
  let took = Date.now() - t0;
  assert.ok(took >= 170 && took < 800, `held ${took} ms`);
  t0 = Date.now();
  await post('ball', { code: room.code, side: 1, msg: { g: 1, k: 0, p: 1 }, wait: 60000, seen: 0 });
  took = Date.now() - t0;
  assert.ok(took >= 1900 && took < 2600, `held ${took} ms`);
});

test('expiry: the room goes when the game master stops sending signs of life, and stays while it does', async () => {
  const p = fresh({ HOST_TIMEOUT_MS: '1500' });
  const { data: a } = await p('create', {});
  const { data: b } = await p('create', {});
  await p('push', { ...a, state: cards() }); await p('push', { ...b, state: cards() });
  for (let i = 0; i < 5; i++) { await sleep(500); assert.equal((await p('beat', b)).status, 200); }
  // a follower asking does not keep a room alive
  for (let i = 0; i < 2; i++) await p('get', { code: a.code, client: 'f', seq: -1 });
  await sleep(1000);
  assert.equal((await p('get', { code: a.code, client: 'f', seq: -1 })).status, 404);
  assert.equal((await p('beat', a)).status, 404);
  assert.equal((await p('get', { code: b.code, client: 'f', seq: -1 })).status, 200);
});

test('expiry: the hard limit ends a room even while signs of life keep coming', async () => {
  const p = fresh({ HARD_LIMIT_MS: '2000' });
  const { data: a } = await p('create', {});
  for (let i = 0; i < 3; i++) { await sleep(500); assert.equal((await p('beat', a)).status, 200); }
  await sleep(800);
  assert.equal((await p('beat', a)).status, 404);
});

test('limits: body size, JSON shape, method, content type', async () => {
  const { data: room } = await post('create', {});
  const big = await post('push', { ...room, state: { text: 'x'.repeat(17000) } });
  assert.equal(big.status, 413);
  assert.equal((await post('push', '{not json')).status, 400);
  assert.equal((await post('push', { ...room, state: 'text' })).status, 400);
  assert.equal((await post('push', { ...room, state: cards(), extra: 1 })).status, 400);
  assert.equal((await post('get', { code: '12a4', client: 'c', seq: -1 })).status, 400);
  assert.equal((await post('get', { code: room.code, client: 'c', seq: 1.5 })).status, 400);
  assert.equal((await post('play', { code: room.code, seq: 0, state: cards(), client: 'c' })).status, 400);
  assert.equal((await post('ball', { code: room.code, side: 2, msg: {}, wait: 0, seen: 0 })).status, 400);
  assert.equal((await post('ball', { code: room.code, side: 0, msg: { s: 'x'.repeat(3000) }, wait: 0, seen: 0 })).status, 400);
  assert.equal((await post('create', { code: '1234' })).status, 400);
  assert.equal((await post('nothing', {})).status, 400);
  assert.equal((await post('get', { code: room.code, client: 'c', seq: -1 }, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
  const res = await main.dispatchFetch(`${URL_}?action=get`);
  assert.equal(res.status, 405); await res.arrayBuffer();
});

test('limits: followers per room', async () => {
  const p = fresh({ MAX_FOLLOWERS: '2' });
  const { data: room } = await p('create', {});
  assert.equal((await p('get', { code: room.code, client: 'one', seq: -1 })).status, 200);
  assert.equal((await p('get', { code: room.code, client: 'two', seq: -1 })).status, 200);
  assert.equal((await p('get', { code: room.code, client: 'three', seq: -1 })).status, 429);
  assert.equal((await p('play', { code: room.code, seq: 0, state: board(), client: 'three' })).status, 429);
  assert.equal((await p('get', { code: room.code, client: 'one', seq: -1 })).status, 200, 'a phone already following keeps its place');
});

test('limits: rooms created per minute', async () => {
  const p = fresh({ CREATES_PER_MINUTE: '3' });
  const got = [];
  for (let i = 0; i < 4; i++) got.push((await p('create', {})).status);
  // the counter is per clock minute: if the minute turned during the loop, one more may pass
  assert.ok(got.slice(0, 3).every(s => s === 200), got.join());
  if (new Date().getSeconds() > 1) assert.equal(got[3], 429, got.join());
});

test('codes: 300 rooms at once all get different codes (collisions are retried)', async () => {
  const p = fresh({ CREATES_PER_MINUTE: '1000' });
  const codes = new Set();
  for (let i = 0; i < 300; i++) { const r = await p('create', {}); assert.equal(r.status, 200); codes.add(r.data.code); }
  assert.equal(codes.size, 300);
});
