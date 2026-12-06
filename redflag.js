// Red Flag: everyone writes a dating profile for the round's character, then a red flag for someone else's.
// One by one, each author defends their date out loud and the rest swipe: would you go out with them?
const { BaseRoom, shuffle } = require('./game');
const { DATING_THEMES } = require('./content');

const PROFILE_MS = 75_000;
const FLAG_MS = 60_000;
const DEFEND_MS = 60_000;
const SWIPE_MS = 20_000;
const MATCH_POINTS = 100; // to the author, per "sí"
const FLAG_POINTS = 100; // to the red flag's writer, per "no"
const MAX_TEXT = 120;

class RedFlagRoom extends BaseRoom {
  kind = 'redflag';
  minPlayers = 3;
  bank = DATING_THEMES;
  advancePhases = ['match'];

  reset() {
    super.reset();
    this.profiles = new Map(); // authorId -> text
    this.flagFor = new Map(); // writerId -> authorId whose profile they flag
    this.flags = new Map(); // authorId -> { text, by }
    this.queue = [];
    this.idx = 0;
    this.swipes = new Map(); // voterId -> bool
    this.result = null;
  }

  onDisconnect() {
    if (this.phase === 'profile') this.maybeEndProfile();
    if (this.phase === 'flag') this.maybeEndFlag();
    if (this.phase === 'defend' && !this.players.get(this.author())?.connected) this.startSwipe();
    if (this.phase === 'swipe') this.maybeEndSwipe();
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
    this.profiles = new Map();
    this.flags = new Map();
    this.flagFor = new Map();
    this.timed('profile', PROFILE_MS, () => this.endProfile());
    this.changed();
  }

  answer(playerId, text) {
    text = String(text || '').trim().slice(0, MAX_TEXT);
    if (!text || !this.players.has(playerId)) return;
    if (this.phase === 'profile' && !this.profiles.has(playerId)) {
      this.profiles.set(playerId, text);
      if (!this.maybeEndProfile()) this.changed();
    } else if (this.phase === 'flag' && this.flagFor.has(playerId) && !this.flags.has(this.flagFor.get(playerId))) {
      this.flags.set(this.flagFor.get(playerId), { text, by: playerId });
      if (!this.maybeEndFlag()) this.changed();
    }
  }

  maybeEndProfile() {
    const online = this.connected();
    if (!online.length || !online.every((p) => this.profiles.has(p.id))) return false;
    this.endProfile();
    return true;
  }

  endProfile() {
    if (this.phase !== 'profile') return;
    const authors = shuffle([...this.profiles.keys()]);
    if (!authors.length) return this.afterRound();
    // Each author flags the one before them in a shuffled circle: nobody gets their own.
    this.flagFor = new Map(authors.length > 1 ? authors.map((id, i) => [authors[(i + 1) % authors.length], id]) : []);
    this.queue = authors;
    this.timed('flag', FLAG_MS, () => this.endFlag());
    if (!this.maybeEndFlag()) this.changed();
  }

  writers() {
    return this.connected().filter((p) => this.flagFor.has(p.id));
  }

  maybeEndFlag() {
    if (!this.writers().every((p) => this.flags.has(this.flagFor.get(p.id)))) return false;
    this.endFlag();
    return true;
  }

  endFlag() {
    if (this.phase !== 'flag') return;
    this.queue = shuffle(this.queue);
    this.idx = 0;
    this.startDefend();
  }

  author() {
    return this.queue[this.idx];
  }

  flagger() {
    return this.flags.get(this.author())?.by;
  }

  startDefend() {
    this.swipes = new Map();
    this.result = null;
    this.timed('defend', DEFEND_MS, () => this.startSwipe());
    this.changed();
  }

  // The author ends their own defense ("pass"), or the clock does.
  pass(playerId) {
    if (this.phase === 'defend' && playerId === this.author()) this.startSwipe();
  }

  voters() {
    return this.connected().filter((p) => p.id !== this.author() && p.id !== this.flagger());
  }

  startSwipe() {
    if (this.phase !== 'defend') return;
    this.timed('swipe', SWIPE_MS, () => this.endSwipe());
    if (!this.maybeEndSwipe()) this.changed();
  }

  vote(voterId, yes) {
    if (this.phase !== 'swipe' || this.swipes.has(voterId) || !this.voters().some((p) => p.id === voterId)) return;
    this.swipes.set(voterId, yes === true);
    if (!this.maybeEndSwipe()) this.changed();
  }

  maybeEndSwipe() {
    if (!this.voters().every((p) => this.swipes.has(p.id))) return false;
    this.endSwipe();
    return true;
  }

  endSwipe() {
    if (this.phase !== 'swipe') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const add = (id, n) => this.totals.set(id, (this.totals.get(id) || 0) + n);
    const yes = [...this.swipes.values()].filter(Boolean).length, no = this.swipes.size - yes;
    const authorId = this.author(), flaggerId = this.flagger();
    add(authorId, yes * MATCH_POINTS);
    if (flaggerId) add(flaggerId, no * FLAG_POINTS);
    this.result = { yes, no, match: yes > no, flaggerId: flaggerId || null, flaggerName: flaggerId ? this.players.get(flaggerId).name : null };
    this.phase = 'match';
    this.nexts = new Set();
    this.changed();
  }

  afterRound() {
    if (this.asked >= this.rounds) return this.finish();
    this.nextRound();
  }

  advance() {
    if (this.phase !== 'match') return;
    this.nexts = new Set();
    this.idx++;
    if (this.idx < this.queue.length) return this.startDefend();
    this.afterRound();
  }

  // Per viewer: the author is named once the defense starts; who wrote the red flag stays secret until the match.
  snapshot(viewerId) {
    const id = this.author();
    const showing = ['defend', 'swipe', 'match'].includes(this.phase) && id;
    const target = this.phase === 'flag' ? this.flagFor.get(viewerId) : null;
    const flag = this.flags.get(id);
    return {
      ...super.snapshot(),
      questionNumber: this.asked,
      totalQuestions: this.rounds,
      round: this.asked,
      durationMs: { profile: PROFILE_MS, flag: FLAG_MS, defend: DEFEND_MS, swipe: SWIPE_MS }[this.phase] || 0,
      written: this.phase === 'profile' ? [...this.profiles.keys()]
        : this.phase === 'flag' ? [...this.flagFor].filter(([, a]) => this.flags.has(a)).map(([w]) => w) : [],
      writers: this.phase === 'flag' ? this.writers().length : this.connected().length,
      myProfile: this.profiles.get(viewerId) || null,
      flagTarget: target ? this.profiles.get(target) : null,
      myFlag: target ? this.flags.get(target)?.text || null : null,
      date: showing ? {
        profile: this.profiles.get(id),
        flag: flag?.text || null,
        authorId: id,
        authorName: this.players.get(id).name,
        index: this.idx + 1,
        total: this.queue.length,
        mine: id === viewerId,
        flaggedByMe: Boolean(viewerId) && flag?.by === viewerId
      } : null,
      swiped: this.phase === 'swipe' ? [...this.swipes.keys()] : [],
      voters: this.phase === 'swipe' ? this.voters().length : 0,
      mySwipe: this.swipes.get(viewerId) ?? null,
      result: this.phase === 'match' ? this.result : null,
      points: { match: MATCH_POINTS, flag: FLAG_POINTS }
    };
  }
}

module.exports = { RedFlagRoom, MAX_TEXT };
