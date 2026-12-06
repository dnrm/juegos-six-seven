// Impostor: everyone gets the same secret word except one player, who gets a similar one (and doesn't know it).
// Describe it out loud in any order and tap "Ya pasé"; once everyone has, vote someone out.
// Catch the impostor before only two players are left.
const { BaseRoom, shuffle } = require('./game');
const { WORD_PAIRS } = require('./content');

const ACCUSE_MS = 45_000;
const CIVIL_POINTS = 100; // every non-impostor, when the impostor is caught
const IMPOSTOR_POINTS = 300; // the impostor, when they survive

class ImpostorRoom extends BaseRoom {
  kind = 'impostor';
  minPlayers = 3;
  bank = WORD_PAIRS;
  settings = ['rounds'];
  advancePhases = ['kicked'];

  reset() {
    super.reset();
    this.cast = new Set(); // playing this word
    this.alive = new Set();
    this.passed = new Set();
    this.votes = new Map(); // voterId -> targetId
    this.kicked = null;
  }

  onDisconnect() {
    if (this.phase === 'describe') this.maybeAccuse();
    if (this.phase === 'accuse') this.maybeKick();
  }

  questionCount() {
    return this.rounds;
  }

  begin() {
    this.nextWord();
  }

  nextWord() {
    const [civil, impostor] = shuffle(this.deck[this.asked % this.deck.length]);
    this.asked++;
    this.words = { civil, impostor };
    const ids = this.connected().map((p) => p.id);
    this.cast = new Set(ids);
    this.alive = new Set(ids);
    this.impostorId = ids[Math.floor(Math.random() * ids.length)];
    this.describe();
  }

  describe() {
    this.phase = 'describe';
    this.deadline = 0;
    this.passed = new Set();
    this.votes = new Map();
    this.kicked = null;
    this.changed();
  }

  living() {
    return this.connected().filter((p) => this.alive.has(p.id));
  }

  pass(playerId) {
    if (this.phase !== 'describe' || !this.alive.has(playerId) || this.passed.has(playerId)) return;
    this.passed.add(playerId);
    if (!this.maybeAccuse()) this.changed();
  }

  maybeAccuse() {
    const living = this.living();
    if (!living.length || !living.every((p) => this.passed.has(p.id))) return false;
    this.timed('accuse', ACCUSE_MS, () => this.kick());
    this.changed();
    return true;
  }

  vote(voterId, targetId) {
    if (this.phase !== 'accuse' || voterId === targetId || this.votes.has(voterId)) return;
    if (!this.alive.has(voterId) || !this.alive.has(targetId)) return;
    this.votes.set(voterId, targetId);
    if (!this.maybeKick()) this.changed();
  }

  maybeKick() {
    if (!this.living().every((p) => this.votes.has(p.id))) return false;
    this.kick();
    return true;
  }

  kick() {
    if (this.phase !== 'accuse') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const counts = new Map();
    for (const t of this.votes.values()) counts.set(t, (counts.get(t) || 0) + 1);
    const top = Math.max(0, ...counts.values());
    const leaders = [...counts].filter(([, n]) => n === top).map(([id]) => id);
    const outId = leaders.length === 1 ? leaders[0] : null; // tie or no votes: nobody leaves
    if (outId) this.alive.delete(outId);
    const caught = outId === this.impostorId;
    const over = caught || this.alive.size <= 2;
    if (over) {
      const add = (id, n) => this.totals.set(id, (this.totals.get(id) || 0) + n);
      if (caught) this.cast.forEach((id) => id !== this.impostorId && add(id, CIVIL_POINTS));
      else add(this.impostorId, IMPOSTOR_POINTS);
    }
    const name = (id) => this.players.get(id)?.name || '';
    this.kicked = {
      id: outId,
      name: outId ? name(outId) : null,
      impostor: caught,
      tally: [...counts].map(([id, count]) => ({ id, name: name(id), count })).sort((a, b) => b.count - a.count),
      over,
      winner: over ? (caught ? 'civil' : 'impostor') : null,
      ...(over ? { words: this.words, impostorId: this.impostorId, impostorName: name(this.impostorId) } : {})
    };
    this.phase = 'kicked';
    this.nexts = new Set();
    this.changed();
  }

  advance() {
    if (this.phase !== 'kicked') return;
    this.nexts = new Set();
    if (!this.kicked.over) return this.describe();
    if (this.asked >= this.rounds) return this.finish();
    this.nextWord();
  }

  // Per viewer: only your own word; who the impostor is stays secret until the word ends.
  snapshot(viewerId) {
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      durationMs: ACCUSE_MS,
      myWord: this.cast.has(viewerId) ? (viewerId === this.impostorId ? this.words.impostor : this.words.civil) : null,
      alive: [...this.alive],
      passed: [...this.passed],
      voted: this.phase === 'accuse' ? [...this.votes.keys()] : [],
      voters: this.living().length,
      myVote: this.votes.get(viewerId) || null,
      kicked: this.phase === 'kicked' ? this.kicked : null,
      points: { civil: CIVIL_POINTS, impostor: IMPOSTOR_POINTS }
    };
  }
}

module.exports = { ImpostorRoom, ACCUSE_MS };
