// Retrato hablado: each player draws a secretly assigned friend from memory; then every drawing goes up
// anonymously and the rest guess who it is.
const { BaseRoom, shuffle } = require('./game');

const SKETCH_MS = 90_000;
const GUESS_MS = 25_000;
const CORRECT_POINTS = 100; // per correct guess
const ARTIST_POINTS = 50; // to the artist, per correct guess
const MAX_IMAGE = 400_000; // data URL length
const IMAGE_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;

class SketchRoom extends BaseRoom {
  kind = 'sketch';
  minPlayers = 3;
  bank = null;
  settings = ['rounds'];
  advancePhases = ['witness'];

  reset() {
    super.reset();
    this.subjectOf = new Map(); // artistId -> subjectId
    this.drawings = new Map(); // artistId -> data URL
    this.queue = [];
    this.idx = 0;
    this.guesses = new Map(); // voterId -> targetId
    this.reveal = null;
  }

  onDisconnect() {
    if (this.phase === 'sketch') this.maybeEndSketch();
    if (this.phase === 'lineup') this.maybeEndLineup();
  }

  questionCount() {
    return this.rounds;
  }

  begin() {
    this.nextRound();
  }

  nextRound() {
    this.asked++;
    // Everyone draws the next player in a shuffled circle: random, and never yourself.
    const ids = shuffle(this.connected().map((p) => p.id));
    this.subjectOf = new Map(ids.map((id, i) => [id, ids[(i + 1) % ids.length]]));
    this.drawings = new Map();
    this.timed('sketch', SKETCH_MS, () => this.endSketch());
    this.changed();
  }

  answer(playerId, image) {
    if (this.phase !== 'sketch' || !this.subjectOf.has(playerId) || this.drawings.has(playerId)) return;
    if (typeof image !== 'string' || image.length > MAX_IMAGE || !IMAGE_RE.test(image)) return;
    this.drawings.set(playerId, image);
    if (!this.maybeEndSketch()) this.changed();
  }

  maybeEndSketch() {
    const artists = this.connected().filter((p) => this.subjectOf.has(p.id));
    if (!artists.length || !artists.every((p) => this.drawings.has(p.id))) return false;
    this.endSketch();
    return true;
  }

  endSketch() {
    if (this.phase !== 'sketch') return;
    this.queue = shuffle([...this.drawings.keys()]);
    this.idx = 0;
    if (!this.queue.length) return this.afterRound();
    this.startLineup();
  }

  artist() {
    return this.queue[this.idx];
  }

  voters() {
    return this.connected().filter((p) => p.id !== this.artist());
  }

  startLineup() {
    this.guesses = new Map();
    this.reveal = null;
    this.timed('lineup', GUESS_MS, () => this.endLineup());
    if (!this.maybeEndLineup()) this.changed();
  }

  // Anyone can be the answer, yourself included: the artist is anonymous too.
  guess(voterId, targetId) {
    if (this.phase !== 'lineup' || voterId === this.artist() || this.guesses.has(voterId)) return;
    if (!this.players.has(voterId) || !this.players.has(targetId)) return;
    this.guesses.set(voterId, targetId);
    if (!this.maybeEndLineup()) this.changed();
  }

  maybeEndLineup() {
    if (!this.voters().every((p) => this.guesses.has(p.id))) return false;
    this.endLineup();
    return true;
  }

  endLineup() {
    if (this.phase !== 'lineup') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const artistId = this.artist(), subjectId = this.subjectOf.get(artistId);
    const add = (id, n) => this.totals.set(id, (this.totals.get(id) || 0) + n);
    const counts = new Map(), correct = [];
    for (const [voter, target] of this.guesses) {
      counts.set(target, (counts.get(target) || 0) + 1);
      if (target === subjectId) correct.push(voter);
    }
    correct.forEach((id) => add(id, CORRECT_POINTS));
    add(artistId, correct.length * ARTIST_POINTS);
    this.reveal = {
      artistId,
      artistName: this.players.get(artistId).name,
      subjectId,
      subjectName: this.players.get(subjectId).name,
      correct,
      guesses: Object.fromEntries(this.guesses),
      tally: [...this.players.values()].map((p) => ({ id: p.id, count: counts.get(p.id) || 0 }))
    };
    this.phase = 'witness';
    this.nexts = new Set();
    this.changed();
  }

  afterRound() {
    if (this.asked >= this.rounds) return this.finish();
    this.nextRound();
  }

  advance() {
    if (this.phase !== 'witness') return;
    this.nexts = new Set();
    this.idx++;
    if (this.idx < this.queue.length) return this.startLineup();
    this.afterRound();
  }

  // Per viewer: only your own subject; the artist and subject stay hidden until the reveal.
  snapshot(viewerId) {
    const showing = ['lineup', 'witness'].includes(this.phase) && this.artist();
    const subject = this.phase === 'sketch' && this.subjectOf.get(viewerId);
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      durationMs: this.phase === 'sketch' ? SKETCH_MS : GUESS_MS,
      drawn: this.phase === 'sketch' ? [...this.drawings.keys()] : [],
      artists: this.subjectOf.size,
      mySubject: subject ? this.players.get(subject).name : null,
      mySketchSent: this.drawings.has(viewerId),
      sketch: showing ? {
        image: this.drawings.get(this.artist()),
        index: this.idx + 1,
        total: this.queue.length,
        mine: this.artist() === viewerId
      } : null,
      guessed: this.phase === 'lineup' ? [...this.guesses.keys()] : [],
      voters: this.phase === 'lineup' ? this.voters().length : 0,
      myGuess: this.guesses.get(viewerId) || null,
      reveal: this.phase === 'witness' ? this.reveal : null,
      points: { correct: CORRECT_POINTS, artist: ARTIST_POINTS }
    };
  }
}

module.exports = { SketchRoom, MAX_IMAGE };
