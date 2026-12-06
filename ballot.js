// Same situation for everyone: each player writes one answer, then all answers go on one ballot and the rest vote.
// Generador de excusas (best excuse, criterion rotates by round) and La peor respuesta (worst reply to a chat).
const { BaseRoom, shuffle } = require('./game');
const { EXCUSES, WORST_CHATS } = require('./content');

const PITCH_MS = 75_000;
const BALLOT_MS = 30_000;
const VOTE_POINTS = 100; // per vote received
const MAX_ANSWER = 120;

class BallotRoom extends BaseRoom {
  minPlayers = 3;
  advancePhases = ['tally'];

  reset() {
    super.reset();
    this.answers = new Map(); // playerId -> text
    this.entries = []; // [{ authorId, text }] shuffled ballot
    this.votes = new Map(); // voterId -> entry index
    this.tally = null;
  }

  onDisconnect() {
    if (this.phase === 'pitch') this.maybeEndPitch();
    if (this.phase === 'ballot') this.maybeEndBallot();
  }

  questionCount() {
    return this.rounds;
  }

  begin() {
    this.nextRound();
  }

  timed(phase, ms, end) {
    this.phase = phase;
    this.deadline = Date.now() + ms;
    clearTimeout(this.timer);
    this.timer = setTimeout(end, ms);
  }

  criterion() {
    return this.criteria[(this.asked - 1) % this.criteria.length];
  }

  nextRound() {
    this.question = this.deck[this.asked % this.deck.length];
    this.asked++;
    this.answers = new Map();
    this.timed('pitch', PITCH_MS, () => this.endPitch());
    this.changed();
  }

  answer(playerId, text) {
    text = String(text || '').trim().slice(0, MAX_ANSWER);
    if (this.phase !== 'pitch' || !this.players.has(playerId) || !text || this.answers.has(playerId)) return;
    this.answers.set(playerId, text);
    if (!this.maybeEndPitch()) this.changed();
  }

  maybeEndPitch() {
    const online = this.connected();
    if (online.length && online.every((p) => this.answers.has(p.id))) {
      this.endPitch();
      return true;
    }
    return false;
  }

  endPitch() {
    if (this.phase !== 'pitch') return;
    this.entries = shuffle([...this.answers].map(([authorId, text]) => ({ authorId, text })));
    if (!this.entries.length) return this.afterRound();
    this.votes = new Map();
    this.timed('ballot', BALLOT_MS, () => this.endBallot());
    if (!this.maybeEndBallot()) this.changed();
  }

  // Connected players with at least one answer that isn't theirs.
  voters() {
    return this.connected().filter((p) => this.entries.some((e) => e.authorId !== p.id));
  }

  vote(voterId, index) {
    const entry = this.entries[index];
    if (this.phase !== 'ballot' || !entry || !this.players.has(voterId)) return;
    if (entry.authorId === voterId || this.votes.has(voterId)) return;
    this.votes.set(voterId, index);
    if (!this.maybeEndBallot()) this.changed();
  }

  maybeEndBallot() {
    if (this.voters().every((p) => this.votes.has(p.id))) {
      this.endBallot();
      return true;
    }
    return false;
  }

  endBallot() {
    if (this.phase !== 'ballot') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const counts = this.entries.map(() => 0);
    for (const i of this.votes.values()) counts[i]++;
    this.entries.forEach((e, i) => this.totals.set(e.authorId, (this.totals.get(e.authorId) || 0) + counts[i] * VOTE_POINTS));
    const top = Math.max(...counts);
    this.tally = this.entries.map((e, i) => ({
      authorId: e.authorId,
      name: this.players.get(e.authorId).name,
      votes: counts[i],
      points: counts[i] * VOTE_POINTS,
      top: top > 0 && counts[i] === top
    }));
    this.phase = 'tally';
    this.nexts = new Set();
    this.changed();
  }

  afterRound() {
    if (this.asked >= this.rounds) return this.finish();
    this.nextRound();
  }

  advance() {
    if (this.phase !== 'tally') return;
    this.nexts = new Set();
    this.afterRound();
  }

  // Per viewer: authors stay hidden until the tally; you only learn which entry is yours.
  snapshot(viewerId) {
    const showing = ['ballot', 'tally'].includes(this.phase);
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      criterion: this.asked ? this.criterion() : null,
      durationMs: this.phase === 'pitch' ? PITCH_MS : BALLOT_MS,
      answered: this.phase === 'pitch' ? [...this.answers.keys()] : [],
      myAnswer: this.answers.get(viewerId) || null,
      entries: showing ? this.entries.map((e, i) => ({
        text: e.text,
        mine: e.authorId === viewerId,
        ...(this.phase === 'tally' ? this.tally[i] : {})
      })) : [],
      voted: this.phase === 'ballot' ? [...this.votes.keys()] : [],
      voters: this.phase === 'ballot' ? this.voters().length : 0,
      myVote: this.votes.get(viewerId) ?? null,
      points: { vote: VOTE_POINTS }
    };
  }
}

class ExcuseRoom extends BallotRoom {
  kind = 'excuse';
  bank = EXCUSES;
  criteria = ['más creativa', 'más chistosa', 'más creíble'];
}

class WorstRoom extends BallotRoom {
  kind = 'worst';
  bank = WORST_CHATS;
  criteria = ['peor'];
}

module.exports = { ExcuseRoom, WorstRoom, PITCH_MS, BALLOT_MS, MAX_ANSWER };
