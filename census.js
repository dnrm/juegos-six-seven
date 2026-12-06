// Censo de amigos: everyone answers in secret, then each answer is shown and the rest guess the author.
const { BaseRoom, shuffle } = require('./game');
const { CENSUS_QUESTIONS, OPINION_TOPICS } = require('./content');

const ANSWER_MS = 60_000;
const GUESS_MS = 20_000;
const CORRECT_POINTS = 100; // per correct guess
const FOOL_POINTS = 50; // to the author, per wrong guess
const MAX_ANSWER = 120;
const UNPOPULAR_POINTS = 50; // opinion author, per player who disagrees

class CensusRoom extends BaseRoom {
  kind = 'census';
  minPlayers = 3;
  bank = CENSUS_QUESTIONS;
  advancePhases = ['reveal'];

  reset() {
    super.reset();
    this.answers = new Map(); // playerId -> text
    this.queue = []; // [{ authorId, text }] shuffled answers to reveal
    this.idx = 0;
    this.guesses = new Map(); // voterId -> targetId
    this.reveal = null;
  }

  onDisconnect() {
    if (this.phase === 'answer') this.maybeEndAnswer();
    if (this.phase === 'guess') this.maybeEndGuess();
  }

  questionCount() {
    return this.rounds;
  }

  begin() {
    this.nextRound();
  }


  nextRound() {
    this.question = this.deck[this.asked % this.deck.length];
    this.asked++;
    this.answers = new Map();
    this.timed('answer', ANSWER_MS, () => this.endAnswer());
    this.changed();
  }

  answer(playerId, text) {
    text = String(text || '').trim().slice(0, MAX_ANSWER);
    if (this.phase !== 'answer' || !this.players.has(playerId) || !text || this.answers.has(playerId)) return;
    this.answers.set(playerId, text);
    if (!this.maybeEndAnswer()) this.changed();
  }

  maybeEndAnswer() {
    const online = this.connected();
    if (online.length && online.every((p) => this.answers.has(p.id))) {
      this.endAnswer();
      return true;
    }
    return false;
  }

  endAnswer() {
    if (this.phase !== 'answer') return;
    this.queue = shuffle([...this.answers].map(([authorId, text]) => ({ authorId, text })));
    this.idx = 0;
    if (!this.queue.length) return this.afterLastAnswer();
    this.startGuess();
  }

  author() {
    return this.queue[this.idx]?.authorId;
  }

  // Connected players who still have a say on the current answer.
  voters() {
    return this.connected().filter((p) => p.id !== this.author());
  }

  startGuess() {
    this.guesses = new Map();
    this.reveal = null;
    this.timed('guess', GUESS_MS, () => this.endGuess());
    if (!this.maybeEndGuess()) this.changed();
  }

  guess(voterId, targetId) {
    if (this.phase !== 'guess' || voterId === this.author() || voterId === targetId) return;
    if (!this.players.has(voterId) || !this.players.has(targetId) || this.guesses.has(voterId)) return;
    this.guesses.set(voterId, targetId);
    if (!this.maybeEndGuess()) this.changed();
  }

  done(voterId) {
    return this.guesses.has(voterId);
  }

  maybeEndGuess() {
    if (this.voters().every((p) => this.done(p.id))) {
      this.endGuess();
      return true;
    }
    return false;
  }

  endGuess() {
    if (this.phase !== 'guess') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const authorId = this.author();
    const add = (id, n) => this.totals.set(id, (this.totals.get(id) || 0) + n);
    const correct = [], counts = new Map();
    for (const [voter, target] of this.guesses) {
      counts.set(target, (counts.get(target) || 0) + 1);
      if (target === authorId) correct.push(voter);
    }
    correct.forEach((id) => add(id, CORRECT_POINTS));
    const fooled = this.guesses.size - correct.length;
    add(authorId, fooled * FOOL_POINTS);
    this.reveal = {
      authorId,
      authorName: this.players.get(authorId).name,
      correct,
      fooled,
      guesses: Object.fromEntries(this.guesses),
      tally: [...this.players.values()].map((p) => ({ id: p.id, count: counts.get(p.id) || 0 }))
    };
    this.revealExtra?.(this.reveal, add);
    this.phase = 'reveal';
    this.nexts = new Set();
    this.changed();
  }

  afterLastAnswer() {
    if (this.asked >= this.questionCount()) return this.finish();
    this.nextRound();
  }

  advance() {
    if (this.phase !== 'reveal') return;
    this.nexts = new Set();
    this.idx++;
    if (this.idx < this.queue.length) return this.startGuess();
    this.afterLastAnswer();
  }

  // Per viewer: the author stays hidden until the reveal, and only you learn it's your answer.
  snapshot(viewerId) {
    const current = this.queue[this.idx];
    const showing = ['guess', 'reveal'].includes(this.phase) && current;
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      durationMs: this.phase === 'answer' ? ANSWER_MS : GUESS_MS,
      answered: [...this.answers.keys()],
      myAnswer: this.answers.get(viewerId) || null,
      answer: showing ? { text: current.text, index: this.idx + 1, total: this.queue.length, mine: current.authorId === viewerId } : null,
      guessed: this.phase === 'guess' ? [...this.guesses.keys()] : [],
      voters: this.phase === 'guess' ? this.voters().length : 0,
      myGuess: this.guesses.get(viewerId) || null,
      reveal: this.phase === 'reveal' ? this.reveal : null,
      points: { correct: CORRECT_POINTS, fool: FOOL_POINTS }
    };
  }
}

// Opinión impopular: same loop, plus everyone says whether they agree. The author scores for every "no".
class OpinionRoom extends CensusRoom {
  kind = 'opinion';
  bank = OPINION_TOPICS;

  startGuess() {
    this.agrees = new Map(); // voterId -> bool
    super.startGuess();
  }

  done(voterId) {
    return this.guesses.has(voterId) && this.agrees.has(voterId);
  }

  agree(voterId, value) {
    if (this.phase !== 'guess' || voterId === this.author() || !this.players.has(voterId) || this.agrees.has(voterId)) return;
    this.agrees.set(voterId, value === true);
    if (!this.maybeEndGuess()) this.changed();
  }

  revealExtra(reveal, add) {
    const yes = [...this.agrees.values()].filter(Boolean).length, no = this.agrees.size - yes;
    add(reveal.authorId, no * UNPOPULAR_POINTS);
    reveal.agree = { yes, no };
  }

  snapshot(viewerId) {
    const s = super.snapshot(viewerId);
    return { ...s, myAgree: this.agrees?.get(viewerId) ?? null, points: { ...s.points, unpopular: UNPOPULAR_POINTS } };
  }
}

module.exports = { CensusRoom, OpinionRoom, ANSWER_MS, GUESS_MS, MAX_ANSWER };
