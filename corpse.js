// Cadáver exquisito: every player starts a story and passes it on; each turn you see only the previous line.
// Then the stories are read aloud and everyone votes the funniest. Each author of a story earns its votes.
const { BaseRoom, shuffle } = require('./game');

const LINE_MS = 60_000;
const VOTE_MS = 40_000;
const VOTE_POINTS = 100; // per vote, to every author of the story
const MAX_LINE = 140;

class CorpseRoom extends BaseRoom {
  kind = 'corpse';
  minPlayers = 3;
  settings = []; // rounds only: sentences per story
  advancePhases = ['story', 'scores'];

  reset() {
    super.reset();
    this.order = []; // player ids; story i starts with order[i]
    this.stories = []; // [{ lines: [text], authors: [playerId] }]
    this.step = 0;
    this.steps = 0;
    this.lines = new Map(); // playerId -> line written this step
    this.votes = new Map(); // voterId -> story index
    this.tally = null;
  }

  onDisconnect() {
    if (this.phase === 'chain') this.maybeEndStep();
    if (this.phase === 'rank') this.maybeEndVote();
  }

  begin() {
    this.order = shuffle(this.connected().map((p) => p.id));
    this.stories = this.order.map(() => ({ lines: [], authors: [] }));
    this.steps = Math.min(this.rounds, this.order.length);
    this.step = 0;
    this.startStep();
  }

  // Player i continues story (i + step) mod n, so nobody writes twice on the same story.
  storyOf(playerId) {
    const i = this.order.indexOf(playerId);
    return i < 0 ? null : this.stories[(i + this.step) % this.order.length];
  }

  startStep() {
    this.lines = new Map();
    this.timed('chain', LINE_MS, () => this.endStep());
    this.changed();
  }

  answer(playerId, text) {
    text = String(text || '').trim().slice(0, MAX_LINE);
    if (this.phase !== 'chain' || !this.storyOf(playerId) || !text || this.lines.has(playerId)) return;
    this.lines.set(playerId, text);
    if (!this.maybeEndStep()) this.changed();
  }

  maybeEndStep() {
    const online = this.connected().filter((p) => this.order.includes(p.id));
    if (online.length && online.every((p) => this.lines.has(p.id))) {
      this.endStep();
      return true;
    }
    return false;
  }

  endStep() {
    if (this.phase !== 'chain') return;
    for (const [id, text] of this.lines) {
      const story = this.storyOf(id);
      story.lines.push(text);
      story.authors.push(id);
    }
    if (++this.step < this.steps) return this.startStep();
    this.stories = this.stories.filter((s) => s.lines.length); // everyone skipped a story: nothing to read
    if (!this.stories.length) return this.finish();
    clearTimeout(this.timer);
    this.deadline = 0;
    this.phase = 'story';
    this.nexts = new Set();
    this.changed();
  }

  startVote() {
    this.votes = new Map();
    this.timed('rank', VOTE_MS, () => this.endVote());
    if (!this.maybeEndVote()) this.changed();
  }

  // ponytail: you may vote for a story you wrote on; with few players everyone has touched every story.
  vote(voterId, index) {
    if (this.phase !== 'rank' || !this.players.has(voterId) || !this.stories[index] || this.votes.has(voterId)) return;
    this.votes.set(voterId, index);
    if (!this.maybeEndVote()) this.changed();
  }

  maybeEndVote() {
    if (this.connected().every((p) => this.votes.has(p.id))) {
      this.endVote();
      return true;
    }
    return false;
  }

  endVote() {
    if (this.phase !== 'rank') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const counts = this.stories.map(() => 0);
    for (const i of this.votes.values()) counts[i]++;
    const top = Math.max(...counts);
    this.stories.forEach((s, i) => s.authors.forEach((id) =>
      this.totals.set(id, (this.totals.get(id) || 0) + counts[i] * VOTE_POINTS)));
    this.tally = counts.map((votes) => ({ votes, points: votes * VOTE_POINTS, top: top > 0 && votes === top }));
    this.phase = 'scores';
    this.nexts = new Set();
    this.changed();
  }

  advance() {
    if (this.phase === 'story') { this.nexts = new Set(); return this.startVote(); }
    if (this.phase !== 'scores') return;
    this.finish();
  }

  snapshot(viewerId) {
    const mine = this.phase === 'chain' ? this.storyOf(viewerId) : null;
    const reading = ['story', 'rank', 'scores'].includes(this.phase);
    return {
      ...super.snapshot(),
      questionNumber: this.phase === 'chain' ? this.step + 1 : 0,
      totalQuestions: this.steps,
      round: this.step + 1,
      durationMs: this.phase === 'chain' ? LINE_MS : VOTE_MS,
      previous: mine?.lines.at(-1) ?? null, // the only line a writer sees
      first: this.step === 0,
      myAnswer: this.lines.get(viewerId) || null,
      written: this.phase === 'chain' ? [...this.lines.keys()] : [],
      writers: this.connected().filter((p) => this.order.includes(p.id)).length,
      stories: reading ? this.stories.map((s, i) => ({
        lines: s.lines,
        ...(this.phase === 'scores' ? { ...this.tally[i], names: s.authors.map((id) => this.players.get(id).name) } : {})
      })) : [],
      voted: this.phase === 'rank' ? [...this.votes.keys()] : [],
      myVote: this.votes.get(viewerId) ?? null,
      points: { vote: VOTE_POINTS }
    };
  }
}

module.exports = { CorpseRoom, LINE_MS, VOTE_MS };
