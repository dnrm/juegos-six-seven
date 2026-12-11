const crypto = require('crypto');
const { QUESTIONS, CENSUS_QUESTIONS, INTENSITIES, CHALLENGES } = require('./content');
const { generateQuestions, generateChallenges } = require('./ai');

const QUESTION_MS = 30_000;
const PER_ROUND = 3;
const ROUND_OPTIONS = [3, 5, 10];
const AVATARS = ['😀','😎','🤪','🥳','🤠','👻','🦄','🐸','🐼','🦊','🐙','🍕']; // players pick one on join; anything else is ignored

const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Lobby, players, question source, "Siguiente" presses and the podium: shared by every game.
class BaseRoom {
  settings = ['intensity', 'rounds', 'source']; // lobby controls this game uses
  constructor(code, onChange = () => {}) {
    this.code = code;
    this.onChange = onChange;
    this.players = new Map(); // id -> { id, name, connected }
    this.rounds = 5;
    this.intensity = 'medio';
    this.source = 'clasicas'; // or 'ia'
    this.ads = 'off'; // fake ads: off | tiernos | picantes. Host can change it any time, even mid-round.
    this.error = null;
    this.reset();
  }

  reset() {
    clearTimeout(this.timer);
    this.phase = 'lobby';
    this.asked = 0;
    this.question = null;
    this.deadline = 0;
    this.totals = new Map(); // playerId -> podium score
    this.nexts = new Set();
  }

  // Timed phase: `end` runs when the clock does, unless the phase ends early.
  timed(phase, ms, end) {
    this.phase = phase;
    this.deadline = Date.now() + ms;
    clearTimeout(this.timer);
    this.timer = setTimeout(end, ms);
    this.onTimeUp = end;
    this.timedPhase = phase;
  }

  // Host ends the running timed phase now, exactly as if its clock ran out.
  skip() {
    if (!this.deadline || this.phase !== this.timedPhase) return; // stale clock from a phase that already ended
    clearTimeout(this.timer);
    this.onTimeUp();
  }

  connected() {
    return [...this.players.values()].filter((p) => p.connected);
  }

  join(name, playerId, emoji) {
    emoji = AVATARS.includes(emoji) ? emoji : null;
    name = String(name || '').trim().slice(0, 20);
    if (!name) return { error: 'Escribe tu nombre' };
    const existing = this.players.get(playerId) ||
      [...this.players.values()].find((p) => !p.connected && p.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      existing.connected = true;
      if (emoji) existing.emoji = emoji;
      this.changed();
      return { player: existing };
    }
    if (this.phase !== 'lobby') return { error: 'El juego ya empezó' };
    if ([...this.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return { error: 'Ese nombre ya está en uso' };
    }
    const player = { id: crypto.randomUUID(), name, emoji, connected: true };
    this.players.set(player.id, player);
    this.changed();
    return { player };
  }

  disconnect(playerId) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.connected = false;
    if (this.advancePhases.includes(this.phase)) this.maybeAdvance();
    else this.onDisconnect();
    this.changed();
  }

  // Host bails out: back to the lobby with the same players and settings.
  toLobby() {
    this.error = null;
    this.reset();
    this.changed();
  }

  // Player quits. Mid-game they stay as a disconnected entry (scores/tallies reference them).
  leave(playerId) {
    if (this.phase !== 'lobby') return this.disconnect(playerId);
    this.players.delete(playerId);
    this.changed();
  }

  setIntensity(id) {
    if (this.phase === 'lobby' && INTENSITIES.some((l) => l.id === id)) this.intensity = id;
    this.changed();
  }

  setRounds(n) {
    if (this.phase === 'lobby' && ROUND_OPTIONS.includes(n)) this.rounds = n;
    this.changed();
  }

  setSource(source) {
    if (this.phase === 'lobby' && ['clasicas', 'ia'].includes(source)) this.source = source;
    this.error = null;
    this.changed();
  }

  cycleAds() {
    const order = ['off', 'tiernos', 'picantes'];
    this.ads = order[(order.indexOf(this.ads) + 1) % order.length];
    this.changed();
  }

  async start() {
    if (this.phase !== 'lobby') return;
    for (const p of this.players.values()) if (!p.connected) this.players.delete(p.id);
    if (this.players.size < this.minPlayers) return this.changed();
    this.error = null;
    if (this.source !== 'ia' || !this.settings.includes('source')) {
      this.deck = this.bank ? shuffle(Array.isArray(this.bank) ? this.bank : this.bank[this.intensity]) : [];
      return this.begin();
    }
    this.phase = 'generating';
    this.changed();
    try {
      const deck = await generateQuestions(this.kind, this.intensity, this.questionCount());
      if (this.phase !== 'generating') return; // room closed meanwhile
      this.deck = deck;
      this.begin();
    } catch (err) {
      console.error('AI questions failed:', err.message);
      if (this.phase !== 'generating') return;
      this.phase = 'lobby';
      this.error = 'No se pudieron generar preguntas con IA. Intenta otra vez o usa las clásicas.';
      this.changed();
    }
  }

  needed() {
    return Math.max(1, Math.min(3, this.connected().length));
  }

  pressNext(playerId) {
    if (!this.advancePhases.includes(this.phase) || !this.players.has(playerId)) return;
    this.nexts.add(playerId);
    if (!this.maybeAdvance()) this.changed();
  }

  maybeAdvance() {
    const online = [...this.nexts].filter((id) => this.players.get(id)?.connected).length;
    if (online >= this.needed()) {
      this.advance();
      return true;
    }
    return false;
  }

  podium() {
    return [...this.players.values()]
      .map((p) => ({ id: p.id, name: p.name, votes: this.totals.get(p.id) || 0 }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 5);
  }

  finish() {
    clearTimeout(this.timer);
    this.phase = 'podium';
    this.changed();
  }

  playAgain() {
    if (this.phase !== 'podium') return;
    this.reset();
    this.changed();
  }

  close() {
    clearTimeout(this.timer);
    this.phase = 'closed';
  }

  changed() {
    this.onChange(this);
  }

  snapshot() {
    return {
      game: this.kind,
      code: this.code,
      phase: this.phase,
      rounds: this.rounds,
      intensity: this.intensity,
      intensities: INTENSITIES,
      roundOptions: ROUND_OPTIONS,
      source: this.source,
      ads: this.ads,
      aiAvailable: Boolean(process.env.OPENAI_API_KEY),
      error: this.error,
      minPlayers: this.minPlayers,
      settings: this.settings,
      players: [...this.players.values()],
      question: this.question,
      remainingMs: this.deadline ? Math.max(0, this.deadline - Date.now()) : 0,
      nexts: [...this.nexts],
      needed: this.needed(),
      podium: this.phase === 'podium' ? this.podium() : []
    };
  }
}

// ¿Quién es más probable?
class Room extends BaseRoom {
  kind = 'probable';
  minPlayers = 2;
  bank = QUESTIONS;
  advancePhases = ['results', 'wheel'];

  reset() {
    super.reset();
    this.votes = new Map(); // voterId -> targetId
    this.tally = [];
    this.roundVotes = new Map(); // playerId -> votes received this round
    this.wheel = null;
  }

  onDisconnect() {
    if (this.phase === 'question') this.maybeEndQuestion();
  }

  questionCount() {
    return this.rounds * PER_ROUND;
  }

  start() {
    this.challenges = CHALLENGES;
    // The first wheel is a full round away, so this runs alongside the questions; classics if it fails.
    if (this.phase === 'lobby' && this.source === 'ia' && this.settings.includes('source')) {
      generateChallenges(this.intensity)
        .then((c) => { this.challenges = c; })
        .catch((err) => console.error('AI challenges failed:', err.message));
    }
    return super.start();
  }

  begin() {
    this.nextQuestion();
  }

  nextQuestion() {
    this.phase = 'question';
    this.question = this.deck[this.asked % this.deck.length];
    this.asked++;
    this.votes = new Map();
    this.timed('question', QUESTION_MS, () => this.endQuestion());
    this.changed();
  }

  vote(voterId, targetId) {
    if (this.phase !== 'question' || !this.players.has(voterId) || !this.players.has(targetId)) return;
    if (this.votes.has(voterId)) return;
    this.votes.set(voterId, targetId);
    if (!this.maybeEndQuestion()) this.changed();
  }

  maybeEndQuestion() {
    const online = this.connected();
    if (online.length && online.every((p) => this.votes.has(p.id))) {
      this.endQuestion();
      return true;
    }
    return false;
  }

  endQuestion() {
    if (this.phase !== 'question') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const counts = new Map();
    for (const t of this.votes.values()) counts.set(t, (counts.get(t) || 0) + 1);
    for (const [id, n] of counts) {
      this.totals.set(id, (this.totals.get(id) || 0) + n);
      this.roundVotes.set(id, (this.roundVotes.get(id) || 0) + n);
    }
    this.tally = [...this.players.values()]
      .map((p) => ({ id: p.id, name: p.name, count: counts.get(p.id) || 0 }))
      .sort((a, b) => b.count - a.count);
    this.phase = 'results';
    this.nexts = new Set();
    this.changed();
  }

  advance() {
    if (!this.advancePhases.includes(this.phase)) return;
    this.nexts = new Set();
    if (this.phase === 'results') {
      if (this.asked % PER_ROUND === 0) return this.spinWheel();
      return this.nextQuestion();
    }
    if (this.asked >= this.questionCount()) return this.finish();
    return this.nextQuestion();
  }

  victim() {
    const ids = [...this.players.keys()];
    const max = Math.max(0, ...ids.map((id) => this.roundVotes.get(id) || 0));
    return pick(ids.filter((id) => (this.roundVotes.get(id) || 0) === max));
  }

  spinWheel() {
    const victimId = this.victim();
    this.wheel = {
      id: crypto.randomUUID(),
      victimId,
      victimName: this.players.get(victimId).name,
      challengeIndex: Math.floor(Math.random() * this.challenges.length)
    };
    this.roundVotes = new Map();
    this.phase = 'wheel';
    this.changed();
  }

  snapshot() {
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.questionCount(),
      round: Math.ceil(this.asked / PER_ROUND),
      voted: [...this.votes.keys()],
      tally: this.tally,
      wheel: this.wheel,
      challenges: this.challenges || CHALLENGES
    };
  }
}

module.exports = { BaseRoom, Room, QUESTION_MS, PER_ROUND, shuffle };
