// Video de disculpa: a wheel picks who was exposed, they apologize with mandatory phrases, everyone else votes forgive/cancel.
const { BaseRoom, shuffle } = require('./game');
const { CONTROVERSIES, APOLOGY_PHRASES } = require('./content');

const SPIN_MS = 7_000; // wheel animation (5.2s) plus a beat
const PREP_MS = 45_000;
const VOTE_MS = 30_000;
const FORGIVE_POINTS = 100; // per forgive vote
const PHRASE_POINTS = 50; // per mandatory phrase said
const PHRASES = 3;

class ApologyRoom extends BaseRoom {
  kind = 'apology';
  minPlayers = 3;
  settings = ['rounds', 'source'];
  bank = CONTROVERSIES;
  advancePhases = ['result'];

  reset() {
    super.reset();
    this.victimId = null;
    this.lastVictimId = null;
    this.phrases = [];
    this.ticked = new Set(); // phrase indexes said out loud
    this.votes = new Map(); // judgeId -> 'f' | 'c'
    this.result = null;
  }

  onDisconnect() {
    if (this.phase === 'judge') this.maybeEndJudge();
  }

  questionCount() {
    return this.rounds;
  }

  begin() {
    this.nextRound();
  }

  nextRound() {
    this.asked++;
    this.question = this.deck[(this.asked - 1) % this.deck.length];
    const online = this.connected().map((p) => p.id);
    const pool = online.filter((id) => id !== this.lastVictimId);
    const ids = pool.length ? pool : online; // nobody apologizes twice in a row
    this.victimId = this.lastVictimId = ids[Math.floor(Math.random() * ids.length)];
    this.phrases = shuffle(APOLOGY_PHRASES).slice(0, PHRASES);
    this.ticked = new Set();
    this.votes = new Map();
    this.result = null;
    this.timed('spin', SPIN_MS, () => this.startPrep());
    this.changed();
  }

  startPrep() {
    if (this.phase !== 'spin') return;
    this.timed('prep', PREP_MS, () => this.startLive());
    this.changed();
  }

  startLive() {
    if (this.phase !== 'prep') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    this.phase = 'live';
    this.changed();
  }

  startJudge() {
    if (this.phase !== 'live') return;
    this.timed('judge', VOTE_MS, () => this.endJudge());
    if (!this.maybeEndJudge()) this.changed();
  }

  tick(i) {
    if (this.phase !== 'live' || !Number.isInteger(i) || i < 0 || i >= this.phrases.length) return;
    if (!this.ticked.delete(i)) this.ticked.add(i);
    this.changed();
  }

  judges() {
    return this.connected().filter((p) => p.id !== this.victimId);
  }

  vote(voterId, value) {
    if (this.phase !== 'judge' || !['f', 'c'].includes(value) || !this.players.has(voterId)) return;
    if (voterId === this.victimId || this.votes.has(voterId)) return;
    this.votes.set(voterId, value);
    if (!this.maybeEndJudge()) this.changed();
  }

  maybeEndJudge() {
    if (this.judges().every((p) => this.votes.has(p.id))) {
      this.endJudge();
      return true;
    }
    return false;
  }

  endJudge() {
    if (this.phase !== 'judge') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const forgive = [...this.votes.values()].filter((v) => v === 'f').length;
    const cancel = this.votes.size - forgive;
    const points = forgive * FORGIVE_POINTS + this.ticked.size * PHRASE_POINTS;
    this.totals.set(this.victimId, (this.totals.get(this.victimId) || 0) + points);
    // ponytail: a tie cancels, the internet is not kind
    this.result = { forgiven: forgive > cancel, forgive, cancel, points, missed: this.phrases.filter((_, i) => !this.ticked.has(i)) };
    this.phase = 'result';
    this.nexts = new Set();
    this.changed();
  }

  // Host button: prep -> live -> verdict, then the next round.
  advance() {
    if (this.phase === 'prep') return this.startLive();
    if (this.phase === 'live') return this.startJudge();
    if (this.phase !== 'result') return;
    this.nexts = new Set();
    if (this.asked >= this.rounds) return this.finish();
    this.nextRound();
  }

  snapshot(viewerId) {
    const shown = ['prep', 'live', 'judge', 'result'].includes(this.phase);
    const victim = this.players.get(this.victimId);
    return {
      ...super.snapshot(),
      question: shown ? this.question : null, // the scandal stays secret until the wheel stops
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      durationMs: this.phase === 'prep' ? PREP_MS : VOTE_MS,
      victimId: this.victimId,
      victimName: victim?.name || '',
      phrases: shown ? this.phrases : [],
      ticked: [...this.ticked],
      voted: this.phase === 'judge' ? [...this.votes.keys()] : [],
      judges: this.judges().map((p) => p.id),
      myVote: this.votes.get(viewerId) ?? null,
      result: this.result,
      // wheel.js-style fields: one slice per player, spinning to the victim
      wheel: victim ? { victimId: victim.id, victimName: victim.name, challengeIndex: [...this.players.keys()].indexOf(victim.id) } : null,
      challenges: [...this.players.values()].map((p) => ({ label: p.name, text: 'Prepara tu video de disculpa. El resto: ustedes son el internet.' })),
      points: { forgive: FORGIVE_POINTS, phrase: PHRASE_POINTS }
    };
  }
}

module.exports = { ApologyRoom, SPIN_MS, PREP_MS, VOTE_MS };
