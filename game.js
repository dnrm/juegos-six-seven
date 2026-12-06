const crypto = require('crypto');
const { QUESTIONS, INTENSITIES, CHALLENGES } = require('./content');

const QUESTION_MS = 30_000;
const PER_ROUND = 3;
const ROUND_OPTIONS = [3, 5, 10];

const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

class Room {
  constructor(code, onChange = () => {}) {
    this.code = code;
    this.onChange = onChange;
    this.players = new Map(); // id -> { id, name, connected }
    this.rounds = 5;
    this.intensity = 'medio';
    this.reset();
  }

  reset() {
    clearTimeout(this.timer);
    this.phase = 'lobby';
    this.asked = 0;
    this.question = null;
    this.deadline = 0;
    this.votes = new Map(); // voterId -> targetId
    this.tally = [];
    this.totals = new Map(); // playerId -> votes received all game
    this.roundVotes = new Map(); // playerId -> votes received this round
    this.nexts = new Set();
    this.wheel = null;
  }

  connected() {
    return [...this.players.values()].filter((p) => p.connected);
  }

  join(name, playerId) {
    name = String(name || '').trim().slice(0, 20);
    if (!name) return { error: 'Escribe tu nombre' };
    const existing = this.players.get(playerId) ||
      [...this.players.values()].find((p) => !p.connected && p.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      existing.connected = true;
      this.changed();
      return { player: existing };
    }
    if (this.phase !== 'lobby') return { error: 'El juego ya empezó' };
    if ([...this.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return { error: 'Ese nombre ya está en uso' };
    }
    const player = { id: crypto.randomUUID(), name, connected: true };
    this.players.set(player.id, player);
    this.changed();
    return { player };
  }

  disconnect(playerId) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.connected = false;
    if (this.phase === 'question') this.maybeEndQuestion();
    else if (this.phase === 'results' || this.phase === 'wheel') this.maybeAdvance();
    this.changed();
  }

  setIntensity(id) {
    if (this.phase === 'lobby' && QUESTIONS[id]) this.intensity = id;
    this.changed();
  }

  setRounds(n) {
    if (this.phase === 'lobby' && ROUND_OPTIONS.includes(n)) this.rounds = n;
    this.changed();
  }

  totalQuestions() {
    return this.rounds * PER_ROUND;
  }

  start() {
    if (this.phase !== 'lobby') return;
    for (const p of this.players.values()) if (!p.connected) this.players.delete(p.id);
    if (this.players.size < 2) return;
    this.deck = shuffle(QUESTIONS[this.intensity]);
    this.nextQuestion();
  }

  nextQuestion() {
    this.phase = 'question';
    this.question = this.deck[this.asked % this.deck.length];
    this.asked++;
    this.votes = new Map();
    this.deadline = Date.now() + QUESTION_MS;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.endQuestion(), QUESTION_MS);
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

  needed() {
    return Math.max(1, Math.min(3, this.connected().length));
  }

  pressNext(playerId) {
    if (!['results', 'wheel'].includes(this.phase) || !this.players.has(playerId)) return;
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

  advance() {
    this.nexts = new Set();
    if (this.phase === 'results') {
      if (this.asked % PER_ROUND === 0) return this.spinWheel();
      return this.nextQuestion();
    }
    if (this.phase === 'wheel') {
      if (this.asked >= this.totalQuestions()) return this.finish();
      return this.nextQuestion();
    }
  }

  victim() {
    const ids = [...this.players.keys()];
    const max = Math.max(0, ...ids.map((id) => this.roundVotes.get(id) || 0));
    return pick(ids.filter((id) => (this.roundVotes.get(id) || 0) === max));
  }

  spinWheel() {
    const victimId = this.victim();
    const challengeIndex = Math.floor(Math.random() * CHALLENGES.length);
    this.wheel = {
      id: crypto.randomUUID(),
      victimId,
      victimName: this.players.get(victimId).name,
      challengeIndex
    };
    this.roundVotes = new Map();
    this.phase = 'wheel';
    this.changed();
  }

  podium() {
    return [...this.players.values()]
      .map((p) => ({ id: p.id, name: p.name, votes: this.totals.get(p.id) || 0 }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 5);
  }

  finish() {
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
  }

  changed() {
    this.onChange(this);
  }

  snapshot() {
    return {
      code: this.code,
      phase: this.phase,
      rounds: this.rounds,
      intensity: this.intensity,
      intensities: INTENSITIES,
      roundOptions: ROUND_OPTIONS,
      players: [...this.players.values()],
      questionNumber: this.asked,
      totalQuestions: this.totalQuestions(),
      round: Math.ceil(this.asked / PER_ROUND),
      question: this.question,
      remainingMs: this.phase === 'question' ? Math.max(0, this.deadline - Date.now()) : 0,
      voted: [...this.votes.keys()],
      tally: this.tally,
      nexts: [...this.nexts],
      needed: this.needed(),
      wheel: this.wheel,
      challenges: CHALLENGES,
      podium: this.phase === 'podium' ? this.podium() : []
    };
  }
}

module.exports = { Room, QUESTION_MS, PER_ROUND };
