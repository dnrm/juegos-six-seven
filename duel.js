// Duelo de ingenio: everyone writes funny answers to two prompts, then each prompt's two answers face off and the rest vote.
const { BaseRoom, shuffle } = require('./game');
const { DUEL_PROMPTS } = require('./content');

const WRITE_MS = 90_000;
const VOTE_MS = 20_000;
const MATCH_POINTS = 1000; // split between the two answers by vote share
const SWEEP_BONUS = 250; // every vote went to one answer
const MAX_ANSWER = 80;

class DuelRoom extends BaseRoom {
  kind = 'duel';
  minPlayers = 3;
  bank = DUEL_PROMPTS;
  advancePhases = ['verdict'];

  reset() {
    super.reset();
    this.matchups = []; // [{ prompt, authors: [idA, idB], answers: [textA, textB] }]
    this.idx = 0;
    this.votes = new Map(); // voterId -> 0 | 1
    this.verdict = null;
  }

  onDisconnect() {
    if (this.phase === 'write') this.maybeEndWrite();
    if (this.phase === 'battle') this.maybeEndBattle();
  }

  // AI deck size; the deck cycles if a bigger group shows up.
  questionCount() {
    return this.rounds * Math.max(this.players.size, 3);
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

  // One prompt per player, each answered by two neighbours: everyone writes exactly two answers.
  nextRound() {
    this.asked++;
    const ids = shuffle(this.connected().map((p) => p.id));
    this.matchups = ids.map((id, i) => {
      const prompt = this.deck[this.drawn++ % this.deck.length];
      return { prompt, authors: [id, ids[(i + 1) % ids.length]], answers: [null, null] };
    });
    this.timed('write', WRITE_MS, () => this.endWrite());
    this.changed();
  }

  // Slots ([matchup, side]) a player still has to fill, in order.
  pending(playerId) {
    const out = [];
    this.matchups.forEach((m, i) => m.authors.forEach((a, side) => {
      if (a === playerId && m.answers[side] === null) out.push([i, side]);
    }));
    return out;
  }

  answer(playerId, text) {
    text = String(text || '').trim().slice(0, MAX_ANSWER);
    const [slot] = this.pending(playerId);
    if (this.phase !== 'write' || !text || !slot) return;
    this.matchups[slot[0]].answers[slot[1]] = text;
    if (!this.maybeEndWrite()) this.changed();
  }

  maybeEndWrite() {
    const online = this.connected();
    if (online.length && online.every((p) => !this.pending(p.id).length)) {
      this.endWrite();
      return true;
    }
    return false;
  }

  endWrite() {
    if (this.phase !== 'write') return;
    this.matchups = this.matchups.filter((m) => m.answers.some((a) => a !== null));
    this.idx = 0;
    if (!this.matchups.length) return this.afterLastMatchup();
    this.startBattle();
  }

  current() {
    return this.matchups[this.idx];
  }

  voters() {
    return this.connected().filter((p) => !this.current().authors.includes(p.id));
  }

  startBattle() {
    this.votes = new Map();
    this.verdict = null;
    this.timed('battle', VOTE_MS, () => this.endBattle());
    if (!this.maybeEndBattle()) this.changed();
  }

  vote(voterId, side) {
    if (this.phase !== 'battle' || ![0, 1].includes(side) || !this.players.has(voterId)) return;
    if (this.current().authors.includes(voterId) || this.votes.has(voterId)) return;
    this.votes.set(voterId, side);
    if (!this.maybeEndBattle()) this.changed();
  }

  maybeEndBattle() {
    if (this.voters().every((p) => this.votes.has(p.id))) {
      this.endBattle();
      return true;
    }
    return false;
  }

  endBattle() {
    if (this.phase !== 'battle') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const m = this.current();
    const counts = [0, 0];
    for (const side of this.votes.values()) counts[side]++;
    const total = counts[0] + counts[1];
    const sweep = total > 0 && counts.includes(0) ? counts.indexOf(total) : -1;
    const points = counts.map((c, side) =>
      (total ? Math.round((MATCH_POINTS * c) / total) : 0) + (side === sweep ? SWEEP_BONUS : 0));
    m.authors.forEach((id, side) => this.totals.set(id, (this.totals.get(id) || 0) + points[side]));
    this.verdict = {
      names: m.authors.map((id) => this.players.get(id).name),
      authors: m.authors,
      counts,
      points,
      sweep,
      voters: Object.fromEntries(this.votes)
    };
    this.phase = 'verdict';
    this.nexts = new Set();
    this.changed();
  }

  afterLastMatchup() {
    if (this.asked >= this.rounds) return this.finish();
    this.nextRound();
  }

  advance() {
    if (this.phase !== 'verdict') return;
    this.nexts = new Set();
    this.idx++;
    if (this.idx < this.matchups.length) return this.startBattle();
    this.afterLastMatchup();
  }

  start() {
    this.drawn = 0;
    return super.start();
  }

  // Per viewer: authors stay hidden until the verdict; only you learn which duel is yours.
  snapshot(viewerId) {
    const m = this.current();
    const showing = ['battle', 'verdict'].includes(this.phase) && m;
    const next = this.phase === 'write' ? this.pending(viewerId)[0] : null;
    const mySlots = this.matchups.flatMap((x) => x.authors).filter((a) => a === viewerId).length;
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      durationMs: this.phase === 'write' ? WRITE_MS : VOTE_MS,
      written: this.phase === 'write' ? this.connected().filter((p) => !this.pending(p.id).length).map((p) => p.id) : [],
      myPrompt: next ? { text: this.matchups[next[0]].prompt, n: mySlots - this.pending(viewerId).length + 1, of: mySlots } : null,
      matchup: showing ? {
        prompt: m.prompt,
        answers: m.answers,
        index: this.idx + 1,
        total: this.matchups.length,
        mine: m.authors.includes(viewerId)
      } : null,
      voted: this.phase === 'battle' ? [...this.votes.keys()] : [],
      voters: this.phase === 'battle' ? this.voters().length : 0,
      myVote: this.votes.get(viewerId) ?? null,
      verdict: this.phase === 'verdict' ? this.verdict : null,
      points: { match: MATCH_POINTS, sweep: SWEEP_BONUS }
    };
  }
}

module.exports = { DuelRoom, WRITE_MS, VOTE_MS, MAX_ANSWER };
