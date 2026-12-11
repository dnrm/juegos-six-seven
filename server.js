try { process.loadEnvFile(); } catch {} // .env is optional (OPENAI_API_KEY for AI questions)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { WebSocketServer } = require('ws');
const { Room } = require('./game');
const { CensusRoom, OpinionRoom } = require('./census');
const { DuelRoom } = require('./duel');
const { ExcuseRoom, WorstRoom } = require('./ballot');
const { ImpostorRoom } = require('./impostor');
const { RedFlagRoom } = require('./redflag');
const { SketchRoom } = require('./sketch');
const { ApologyRoom } = require('./apology');
const { CorpseRoom } = require('./corpse');
const { QuizRoom } = require('./quiz');
const GAMES = {
  probable: Room, census: CensusRoom, duel: DuelRoom, excuse: ExcuseRoom, worst: WorstRoom,
  impostor: ImpostorRoom, opinion: OpinionRoom, redflag: RedFlagRoom, sketch: SketchRoom, apology: ApologyRoom, corpse: CorpseRoom, quiz: QuizRoom
};

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const HOST_GRACE_MS = 10 * 60_000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const STATIC = { '/vendor/confetti.js': require.resolve('canvas-confetti/dist/confetti.browser.js') };

// ponytail: rooms live in memory on a single instance; a redeploy ends live games. Redis if we ever scale out.
const rooms = new Map(); // code -> { room, hostKey, sockets: Set, hostTimer }

function newCode() {
  if (rooms.size >= 9000) throw new Error('no codes left');
  let code;
  do code = String(1000 + Math.floor(Math.random() * 9000));
  while (rooms.has(code));
  return code;
}

function origin(req) {
  const proto = req.headers['x-forwarded-proto']?.split(',')[0] || 'http';
  return `${proto}://${req.headers.host}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/qr') {
    const code = url.searchParams.get('code');
    if (!/^\d{4}$/.test(code || '')) return res.writeHead(400).end();
    const svg = await QRCode.toString(`${origin(req)}/play.html?code=${code}`, { type: 'svg', margin: 1 });
    return res.writeHead(200, { 'Content-Type': TYPES['.svg'] }).end(svg);
  }
  if (url.pathname === '/testing') return fs.readFile(path.join(PUBLIC, 'testing.html'), (e, d) => res.writeHead(200, { 'Content-Type': TYPES['.html'] }).end(d));
  if (url.pathname === '/testing/state') { // host-screen snapshot of a throwaway room with 4 bots, for visual testing
    const game = url.searchParams.get('game'), phase = url.searchParams.get('phase');
    if (!GAMES[game]) return res.writeHead(404).end();
    const room = new GAMES[game]('0000', () => {});
    ['Ana', 'Beto', 'Caro', 'Dani'].forEach((n, i) => { const p = room.join(n).player; room.totals.set(p.id, 9 - i * 2); });
    if (phase !== 'lobby') room.start();
    if (phase === 'podium') room.finish();
    const state = room.snapshot();
    room.close();
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(state));
  }
  const file = STATIC[url.pathname] ||
    path.join(PUBLIC, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(PUBLIC) && !STATIC[url.pathname]) return res.writeHead(403).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end('No encontrado');
    const type = TYPES[path.extname(file)] || 'application/octet-stream';
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); // Safari only plays audio from servers that answer Range
    if (range && type.startsWith('audio/')) {
      const start = range[1] ? Number(range[1]) : 0, end = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
      return res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 }).end(data.subarray(start, end + 1));
    }
    res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes' }).end(data);
  });
});

const wss = new WebSocketServer({ server });
const send = (ws, msg) => ws.readyState === 1 && ws.send(JSON.stringify(msg));

function broadcast(entry) {
  for (const ws of entry.sockets) send(ws, { t: 'state', state: entry.room.snapshot(ws.playerId) });
}

function closeRoom(entry) {
  entry.room.close();
  clearTimeout(entry.hostTimer);
  for (const ws of entry.sockets) {
    send(ws, { t: 'closed' });
    ws.entry = null;
  }
  rooms.delete(entry.room.code);
}

function attach(ws, entry) {
  ws.entry = entry;
  entry.sockets.add(ws);
}

const handlers = {
  host(ws, { game }) {
    const code = newCode();
    const entry = { hostKey: crypto.randomUUID(), sockets: new Set() };
    const Game = GAMES[game] || Room;
    entry.room = new Game(code, () => broadcast(entry));
    rooms.set(code, entry);
    ws.isHost = true;
    attach(ws, entry);
    send(ws, { t: 'hosted', code, hostKey: entry.hostKey });
    broadcast(entry);
  },
  // Same room code and players, different game.
  switch(ws, { game }) {
    const entry = ws.entry;
    if (!ws.isHost || !entry) return;
    const old = entry.room;
    old.close();
    const Game = GAMES[game] || Room;
    entry.room = new Game(old.code, () => broadcast(entry));
    for (const p of old.connected()) entry.room.players.set(p.id, p);
    Object.assign(entry.room, { rounds: old.rounds, intensity: old.intensity, source: old.source, ads: old.ads });
    broadcast(entry);
  },
  rehost(ws, { code, hostKey }) {
    const entry = rooms.get(code);
    if (!entry || entry.hostKey !== hostKey) return send(ws, { t: 'error', msg: 'nohost' });
    clearTimeout(entry.hostTimer);
    ws.isHost = true;
    attach(ws, entry);
    send(ws, { t: 'hosted', code, hostKey });
    broadcast(entry);
  },
  join(ws, { code, name, playerId, emoji }) {
    if (ws.entry) return;
    const entry = rooms.get(String(code));
    if (!entry) return send(ws, { t: 'error', msg: 'Sala no encontrada' });
    const { player, error } = entry.room.join(name, playerId, emoji);
    if (error) return send(ws, { t: 'error', msg: error });
    ws.playerId = player.id;
    attach(ws, entry);
    send(ws, { t: 'joined', code, playerId: player.id });
    broadcast(entry);
  },
  vote(ws, { target }) { ws.entry?.room.vote?.(ws.playerId, target); },
  answer(ws, { text }) { ws.entry?.room.answer?.(ws.playerId, text); },
  guess(ws, { target }) { ws.entry?.room.guess?.(ws.playerId, target); },
  agree(ws, { value }) { ws.entry?.room.agree?.(ws.playerId, value); },
  choose(ws, { i }) { ws.entry?.room.choose?.(ws.playerId, i); },
  quizfile(ws, { data }) { if (ws.isHost) ws.entry?.room.addQuiz?.(data); },
  aiquiz(ws, { topic }) { if (ws.isHost) ws.entry?.room.aiQuiz?.(topic); },
  quiz(ws, { id }) { if (ws.isHost) ws.entry?.room.setQuiz?.(id); },
  tick(ws, { i }) { ws.entry?.room.tick?.(i); },
  reroll(ws) { ws.entry?.room.reroll?.(ws.playerId, ws.isHost); },
  pass(ws) { ws.entry?.room.pass?.(ws.playerId); },
  next(ws) {
    if (ws.isHost) ws.entry?.room.advance();
    else ws.entry?.room.pressNext(ws.playerId);
  },
  source(ws, { source }) { if (ws.isHost) ws.entry?.room.setSource(source); },
  rounds(ws, { rounds }) { if (ws.isHost) ws.entry?.room.setRounds(rounds); },
  intensity(ws, { intensity }) { if (ws.isHost) ws.entry?.room.setIntensity(intensity); },
  ads(ws) { if (ws.isHost) ws.entry?.room.cycleAds(); },
  skip(ws) { if (ws.isHost) ws.entry?.room.skip(); },
  start(ws) { if (ws.isHost) ws.entry?.room.start(); },
  again(ws) { if (ws.isHost) ws.entry?.room.playAgain(); },
  lobby(ws) { if (ws.isHost) ws.entry?.room.toLobby(); },
  // Host removes a player from the lobby (lobby only: mid-game scores reference players).
  kick(ws, { id }) {
    const entry = ws.entry;
    if (!ws.isHost || !entry || entry.room.phase !== 'lobby') return;
    for (const s of entry.sockets) {
      if (s.playerId !== id) continue;
      send(s, { t: 'kicked' });
      entry.sockets.delete(s);
      s.entry = null;
      s.playerId = null;
    }
    entry.room.leave(id);
  },
  leave(ws) {
    const { entry, playerId } = ws;
    if (ws.isHost || !entry || !playerId) return;
    entry.sockets.delete(ws);
    ws.entry = null;
    ws.playerId = null;
    entry.room.leave(playerId);
  },
  close(ws) { if (ws.isHost && ws.entry) closeRoom(ws.entry); }
};

// Drop dead sockets (sleeping phones) so "everyone voted" stays accurate.
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.alive === false) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 15_000);

wss.on('connection', (ws) => {
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    handlers[msg?.t]?.(ws, msg);
  });
  ws.on('close', () => {
    const entry = ws.entry;
    if (!entry) return;
    entry.sockets.delete(ws);
    if (ws.isHost) {
      const hostLeft = ![...entry.sockets].some((s) => s.isHost);
      if (hostLeft) entry.hostTimer = setTimeout(() => closeRoom(entry), HOST_GRACE_MS);
    } else if (ws.playerId && ![...entry.sockets].some((s) => s.playerId === ws.playerId)) {
      entry.room.disconnect(ws.playerId);
    }
  });
});

server.listen(PORT, () => console.log(`juegos six seven → http://localhost:${PORT}`));
