const test = require('node:test');
const assert = require('node:assert');
const { Room } = require('./game');

function setup(names = ['Ana', 'Beto', 'Caro', 'Dani']) {
  const room = new Room('1234');
  const ids = names.map((n) => room.join(n).player.id);
  return { room, ids };
}
const allVote = (room, ids, target) => ids.forEach((id) => room.vote(id, target));
const allNext = (room, ids) => ids.forEach((id) => room.pressNext(id));

test('join rules', () => {
  const { room, ids } = setup(['Ana']);
  assert.ok(room.join('ana').error, 'duplicate name rejected');
  room.disconnect(ids[0]);
  assert.strictEqual(room.join('Ana').player.id, ids[0], 'reclaims disconnected name');
  assert.ok(room.join('').error);
});

test('needs 2 players to start', () => {
  const { room } = setup(['Ana']);
  room.start();
  assert.strictEqual(room.phase, 'lobby');
});

test('everyone voting ends the question early; tally counts', () => {
  const { room, ids } = setup();
  room.start();
  assert.strictEqual(room.phase, 'question');
  room.vote(ids[0], ids[1]);
  room.vote(ids[0], ids[2]); // second vote ignored
  assert.strictEqual(room.phase, 'question');
  ids.slice(1).forEach((id) => room.vote(id, ids[1]));
  assert.strictEqual(room.phase, 'results');
  assert.deepStrictEqual(room.tally[0], { id: ids[1], name: 'Beto', count: 4 });
  room.close();
});

test('timeout ends the question with partial votes', () => {
  const { room, ids } = setup();
  room.start();
  room.vote(ids[0], ids[3]);
  room.endQuestion(); // what the 30s timer calls
  assert.strictEqual(room.phase, 'results');
  assert.strictEqual(room.tally[0].count, 1);
});

test('next needs min(3, players) presses', () => {
  const { room, ids } = setup();
  room.start();
  allVote(room, ids, ids[0]);
  room.pressNext(ids[0]);
  room.pressNext(ids[0]);
  room.pressNext(ids[1]);
  assert.strictEqual(room.phase, 'results');
  room.pressNext(ids[2]);
  assert.strictEqual(room.phase, 'question');
  room.close();

  const two = setup(['Ana', 'Beto']);
  two.room.start();
  allVote(two.room, two.ids, two.ids[0]);
  assert.strictEqual(two.room.needed(), 2);
  allNext(two.room, two.ids);
  assert.strictEqual(two.room.phase, 'question');
  two.room.close();
});

test('wheel every 3 questions, victim = most votes that round, podium after rounds*3', () => {
  const { room, ids } = setup();
  room.setRounds(3);
  room.start();
  const seenVictims = [];
  for (let q = 1; q <= 9; q++) {
    assert.strictEqual(room.phase, 'question', `q${q}`);
    const target = ids[Math.ceil(q / 3) % ids.length]; // same target all round
    allVote(room, ids, target);
    allNext(room, ids);
    if (q % 3 === 0) {
      assert.strictEqual(room.phase, 'wheel');
      assert.strictEqual(room.wheel.victimId, target);
      seenVictims.push(target);
      allNext(room, ids);
    }
  }
  assert.strictEqual(room.phase, 'podium');
  const podium = room.podium();
  assert.strictEqual(podium.length, 4);
  assert.ok(podium.every((p, i) => i === 0 || podium[i - 1].votes >= p.votes));
  assert.strictEqual(podium[0].votes, 12);

  room.playAgain();
  assert.strictEqual(room.phase, 'lobby');
  assert.strictEqual(room.players.size, 4, 'players kept');
  assert.strictEqual(room.podium()[0].votes, 0, 'scores reset');
});

test('wheel tie breaks randomly among tied players only', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const { room, ids } = setup();
    room.roundVotes = new Map([[ids[0], 3], [ids[1], 3], [ids[2], 1]]);
    seen.add(room.players.get(room.victim()).name);
  }
  assert.strictEqual(seen.size, 2);
});

test('intensity picks the question deck; only changeable in the lobby', () => {
  const { QUESTIONS } = require('./content');
  const { room, ids } = setup();
  room.setIntensity('nope');
  assert.strictEqual(room.intensity, 'medio', 'unknown level ignored');
  room.setIntensity('picante');
  room.start();
  assert.ok(QUESTIONS.picante.includes(room.question));
  room.setIntensity('suave');
  assert.strictEqual(room.intensity, 'picante', 'locked once started');
  room.close();
});

const { CensusRoom } = require('./census');
const { clean } = require('./ai');

function census(names = ['Ana', 'Beto', 'Caro', 'Dani']) {
  const room = new CensusRoom('5678');
  const ids = names.map((n) => room.join(n).player.id);
  return { room, ids };
}

test('census: needs 3 players, answers then one guess phase per answer', () => {
  const two = census(['Ana', 'Beto']);
  two.room.start();
  assert.strictEqual(two.room.phase, 'lobby');

  const { room, ids } = census();
  room.setRounds(3);
  room.start();
  assert.strictEqual(room.phase, 'answer');
  room.answer(ids[0], '   ');
  assert.strictEqual(room.answers.size, 0, 'blank ignored');
  ids.forEach((id, i) => room.answer(id, `respuesta ${i}`));
  assert.strictEqual(room.phase, 'guess');
  assert.strictEqual(room.queue.length, 4);
  room.close();
});

test('census: scoring, author can not vote, anonymity until reveal', () => {
  const { room, ids } = census();
  room.start();
  ids.forEach((id, i) => room.answer(id, `r${i}`));
  const author = room.author();
  const others = ids.filter((id) => id !== author);

  const before = room.snapshot(others[0]);
  assert.ok(!JSON.stringify(before).includes('"authorId"'), 'author hidden while guessing');
  assert.strictEqual(room.snapshot(author).answer.mine, true);
  assert.strictEqual(before.answer.mine, false);

  room.guess(author, others[0]); // author can't vote
  room.guess(others[0], others[0]); // nor pick themselves
  assert.strictEqual(room.guesses.size, 0);
  room.guess(others[0], author); // right
  room.guess(others[1], author); // right
  room.guess(others[2], others[0]); // wrong
  assert.strictEqual(room.phase, 'reveal');
  assert.strictEqual(room.totals.get(others[0]), 100);
  assert.strictEqual(room.totals.get(others[2]) || 0, 0);
  assert.strictEqual(room.totals.get(author), 50, '50 per player fooled');
  assert.strictEqual(room.snapshot().reveal.authorId, author);

  // three more answers, then the next round
  for (let i = 0; i < 3; i++) {
    ids.forEach((id) => room.pressNext(id));
    assert.strictEqual(room.phase, 'guess');
    room.endGuess();
  }
  room.advance(); // host
  assert.strictEqual(room.phase, 'answer');
  assert.strictEqual(room.asked, 2);
  room.close();
});

test('census: no answers skips to next round, podium after last round', () => {
  const { room, ids } = census();
  room.setRounds(3);
  room.start();
  room.endAnswer();
  assert.strictEqual(room.phase, 'answer');
  room.endAnswer();
  room.endAnswer();
  assert.strictEqual(room.phase, 'podium');
  assert.strictEqual(room.podium().length, ids.length);
});

test('ai: cleans model output into each game shape', () => {
  assert.deepStrictEqual(
    clean('probable', ['¿Quién es más probable que se duerma en el cine?', 'que baile solo.', 'baile solo', '', 3]),
    ['se duerma en el cine', 'baile solo']
  );
  assert.deepStrictEqual(clean('census', 'nope'), []);
});

test('toLobby resets a running game; leave drops a player', () => {
  const { room, ids } = setup();
  room.start();
  room.vote(ids[0], ids[1]);
  room.toLobby();
  assert.strictEqual(room.phase, 'lobby');
  assert.strictEqual(room.players.size, 4, 'players kept');
  assert.strictEqual(room.votes.size, 0);
  room.leave(ids[3]);
  assert.strictEqual(room.players.size, 3, 'lobby leave removes the player');
  room.start();
  room.leave(ids[2]);
  assert.strictEqual(room.players.size, 3, 'mid-game leave only disconnects');
  assert.strictEqual(room.players.get(ids[2]).connected, false);
  room.close();
});

const { DuelRoom } = require('./duel');

test('duel: two answers each, head-to-head votes, share + sweep scoring', () => {
  const room = new DuelRoom('9999');
  room.rounds = 3;
  const ids = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'write');
  assert.strictEqual(room.matchups.length, 4);
  for (const id of ids) {
    assert.strictEqual(room.pending(id).length, 2);
    assert.ok(room.snapshot(id).myPrompt);
    room.answer(id, `uno ${id}`);
    room.answer(id, `dos ${id}`);
  }
  assert.strictEqual(room.phase, 'battle');
  const m = room.current();
  const snap = room.snapshot(ids[0]);
  assert.strictEqual(JSON.stringify(snap).includes('"authors"'), false); // authors hidden mid-vote
  room.vote(m.authors[0], 1); // authors can't vote
  assert.strictEqual(room.votes.size, 0);
  const voters = ids.filter((id) => !m.authors.includes(id));
  voters.forEach((id) => room.vote(id, 0));
  assert.strictEqual(room.phase, 'verdict');
  assert.deepStrictEqual(room.verdict.points, [1000 + 250, 0]);
  assert.strictEqual(room.totals.get(m.authors[0]), 1250);
  // Play through: 4 matchups per round, 3 rounds, then podium.
  for (let r = 0; r < 3; r++) {
    while (room.phase === 'verdict' || room.phase === 'battle') {
      if (room.phase === 'battle') room.endBattle();
      room.advance();
    }
    if (room.phase === 'write') room.endWrite(); // nobody answers: round skipped
  }
  assert.strictEqual(room.phase, 'podium');
});

const { ExcuseRoom, WorstRoom } = require('./ballot');

test('excuse/worst: one answer each, one ballot, 100 per vote, criterion rotates', () => {
  const room = new ExcuseRoom('9998');
  room.rounds = 3;
  const ids = ['Ana', 'Beto', 'Caro'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'pitch');
  assert.strictEqual(room.snapshot(ids[0]).criterion, 'más creativa');
  ids.forEach((id) => room.answer(id, `excusa ${id}`));
  assert.strictEqual(room.phase, 'ballot');
  const snap = room.snapshot(ids[0]);
  assert.strictEqual(snap.entries.length, 3);
  assert.strictEqual(JSON.stringify(snap.entries).includes("authorId"), false); // authors hidden mid-vote
  const own = room.entries.findIndex((e) => e.authorId === ids[0]);
  room.vote(ids[0], own); // can't vote for yourself
  assert.strictEqual(room.votes.size, 0);
  const target = room.entries.findIndex((e) => e.authorId === ids[2]);
  room.vote(ids[0], target);
  room.vote(ids[1], target);
  room.vote(ids[2], room.entries.findIndex((e) => e.authorId === ids[0]));
  assert.strictEqual(room.phase, 'tally');
  assert.strictEqual(room.totals.get(ids[2]), 200);
  assert.strictEqual(room.snapshot(ids[2]).entries.find((e) => e.mine).top, true);
  room.advance();
  assert.strictEqual(room.snapshot(ids[0]).criterion, 'más chistosa');
  room.endPitch(); // nobody wrote: round skipped
  room.endPitch();
  assert.strictEqual(room.phase, 'podium');
  assert.strictEqual(new WorstRoom('1').bank.medio[0].includes(':'), true);
});

const { ImpostorRoom } = require('./impostor');

test('impostor: pass, vote, ties keep everyone, catching the impostor ends the word', () => {
  const room = new ImpostorRoom('9997');
  room.rounds = 3;
  room.source = 'ia'; // ignored: impostor only uses its word bank
  const ids = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'describe');
  const imp = room.impostorId, civ = ids.filter((id) => id !== imp);
  assert.notStrictEqual(room.snapshot(imp).myWord, room.snapshot(civ[0]).myWord);
  assert.strictEqual(room.snapshot().myWord, null); // host never sees a word
  assert.strictEqual(JSON.stringify(room.snapshot(civ[0])).includes(imp), true); // ids are public…
  assert.strictEqual(room.snapshot(civ[0]).kicked, null); // …but not who the impostor is
  ids.forEach((id) => room.pass(id));
  assert.strictEqual(room.phase, 'accuse');
  // 2-2 tie: nobody leaves
  room.vote(ids[0], ids[1]); room.vote(ids[1], ids[0]); room.vote(ids[2], ids[1]); room.vote(ids[3], ids[0]);
  assert.strictEqual(room.phase, 'kicked');
  assert.strictEqual(room.kicked.id, null);
  room.advance();
  assert.strictEqual(room.phase, 'describe');
  ids.forEach((id) => room.pass(id));
  civ.forEach((id) => room.vote(id, imp));
  room.vote(imp, civ[0]);
  assert.strictEqual(room.kicked.impostor, true);
  assert.strictEqual(room.kicked.winner, 'civil');
  civ.forEach((id) => assert.strictEqual(room.totals.get(id), 100));
  room.advance();
  assert.strictEqual(room.asked, 2);
  // Impostor survives down to two players
  const imp2 = room.impostorId, civ2 = ids.filter((id) => id !== imp2);
  for (const victim of civ2.slice(0, 2)) {
    [...room.alive].forEach((id) => room.pass(id));
    [...room.alive].forEach((id) => room.vote(id, id === victim ? imp2 : victim));
    if (!room.kicked.over) room.advance();
  }
  assert.strictEqual(room.kicked.winner, 'impostor');
  assert.ok(room.totals.get(imp2) >= 300);
});

const { OpinionRoom } = require('./census');

test('opinion: guess author + agree; author scores per disagree', () => {
  const room = new OpinionRoom('9996');
  room.rounds = 3;
  const ids = ['Ana', 'Beto', 'Caro'].map((n) => room.join(n).player.id);
  room.start();
  ids.forEach((id) => room.answer(id, `opinión ${id}`));
  assert.strictEqual(room.phase, 'guess');
  const author = room.author(), others = ids.filter((id) => id !== author);
  others.forEach((id) => room.guess(id, author));
  assert.strictEqual(room.phase, 'guess'); // still waiting for agree votes
  room.agree(author, true); // author can't
  others.forEach((id) => room.agree(id, false));
  assert.strictEqual(room.phase, 'reveal');
  assert.deepStrictEqual(room.reveal.agree, { yes: 0, no: 2 });
  assert.strictEqual(room.totals.get(author), 100); // 2 "no" × 50, nobody fooled
});

const { RedFlagRoom } = require('./redflag');

test('redflag: profiles, flags on someone else, defend, swipe scoring', () => {
  const room = new RedFlagRoom('9995');
  room.rounds = 3;
  const ids = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'profile');
  ids.forEach((id) => room.answer(id, `perfil ${id}`));
  assert.strictEqual(room.phase, 'flag');
  for (const [w, a] of room.flagFor) assert.notStrictEqual(w, a);
  ids.forEach((id) => room.answer(id, `flag de ${id}`));
  assert.strictEqual(room.phase, 'defend');
  const author = room.author(), flagger = room.flagger();
  assert.strictEqual(room.snapshot(author).date.mine, true);
  assert.strictEqual(JSON.stringify(room.snapshot()).includes(flagger), true); // player list has ids
  assert.strictEqual(room.snapshot().date.flaggedByMe, false);
  room.pass(flagger); // only the author ends the defense
  assert.strictEqual(room.phase, 'defend');
  room.pass(author);
  assert.strictEqual(room.phase, 'swipe');
  const voters = ids.filter((id) => id !== author && id !== flagger);
  room.vote(author, true); // author can't swipe
  room.vote(voters[0], true);
  room.vote(voters[1], false);
  assert.strictEqual(room.phase, 'match');
  assert.strictEqual(room.totals.get(author), 100);
  assert.strictEqual(room.totals.get(flagger), 100);
});

const { SketchRoom } = require('./sketch');

test('sketch: draw an assigned friend, guess the subject, artist scores per correct guess', () => {
  const room = new SketchRoom('9994');
  room.rounds = 3;
  const ids = ['Ana', 'Beto', 'Caro'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'sketch');
  for (const [a, s] of room.subjectOf) assert.notStrictEqual(a, s);
  room.answer(ids[0], 'javascript:alert(1)'); // rejected
  assert.strictEqual(room.drawings.size, 0);
  ids.forEach((id) => room.answer(id, 'data:image/png;base64,AAAA'));
  assert.strictEqual(room.phase, 'lineup');
  const artist = room.artist(), subject = room.subjectOf.get(artist);
  ids.filter((id) => id !== artist).forEach((id) => room.guess(id, subject));
  assert.strictEqual(room.phase, 'witness');
  assert.strictEqual(room.totals.get(artist), 100); // 2 correct × 50
  assert.strictEqual(room.reveal.subjectId, subject);
});

const { ApologyRoom } = require('./apology');

test('apology: wheel, phrases, judges vote on phones, tie cancels, victim scores', async () => {
  const room = new ApologyRoom('9996');
  room.rounds = 2;
  const ids = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'spin');
  assert.strictEqual(room.snapshot(ids[0]).question, null); // scandal hidden until the wheel stops
  const v = room.victimId, judges = ids.filter((id) => id !== v);
  room.startPrep();
  assert.strictEqual(room.snapshot(v).phrases.length, 2); // third one comes from a judge
  const s0 = room.suggesterId;
  assert.ok(judges.includes(s0));
  room.answer(v, 'no soy yo'); // only the suggester writes
  room.answer(s0, '  Mi abuelita no me educó así  ');
  room.answer(s0, 'otra'); // only once
  assert.deepStrictEqual(room.phrases.slice(2), ['Mi abuelita no me educó así']);
  const q0 = room.question;
  await room.reroll(judges.find((id) => id !== s0), false); // judges can't reroll
  assert.strictEqual(room.question, q0);
  await room.reroll(v, false);
  assert.notStrictEqual(room.question, q0);
  assert.strictEqual(room.phase, 'prep');
  room.advance(); // host: recording
  room.tick(0); room.tick(1);
  room.advance(); // host: internet decides
  assert.strictEqual(room.phase, 'judge');
  room.vote(v, 'f'); // victim can't vote
  assert.strictEqual(room.votes.size, 0);
  room.vote(judges[0], 'f'); room.vote(judges[1], 'c'); room.vote(judges[2], 'x');
  assert.strictEqual(room.phase, 'judge');
  room.vote(judges[2], 'f');
  assert.strictEqual(room.phase, 'result');
  assert.strictEqual(room.result.forgiven, true);
  assert.strictEqual(room.totals.get(v), 2 * 100 + 2 * 50);
  room.advance();
  assert.notStrictEqual(room.victimId, v); // nobody twice in a row
  room.startPrep(); room.advance(); // nobody suggested: backup phrase fills in
  assert.strictEqual(room.phrases.length, 3);
  room.advance();
  room.endJudge(); // nobody voted: tie cancels
  assert.strictEqual(room.result.forgiven, false);
  room.advance();
  assert.strictEqual(room.phase, 'podium');
});

test('corpse: each writer sees only the previous line, stories rotate, votes pay every author', () => {
  const { CorpseRoom } = require('./corpse');
  const room = new CorpseRoom('9995');
  room.rounds = 3;
  const ids = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => room.join(n).player.id);
  room.start();
  assert.strictEqual(room.phase, 'chain');
  assert.strictEqual(room.snapshot(ids[0]).previous, null);
  ids.forEach((id, i) => room.answer(id, `uno${i}`));
  room.answer(ids[0], 'otra'); // ignored: new step, but already counted below
  assert.strictEqual(room.step, 1);
  const prevs = ids.map((id) => room.snapshot(id).previous);
  assert.deepStrictEqual([...prevs].sort(), ['uno0', 'uno1', 'uno2', 'uno3']); // everyone got someone else's line
  assert.ok(prevs.every((p, i) => p !== `uno${i}`));
  ids.forEach((id) => room.answer(id, 'dos'));
  ids.forEach((id) => room.answer(id, 'tres'));
  assert.strictEqual(room.phase, 'story');
  assert.strictEqual(room.snapshot(ids[0]).stories.length, 4);
  assert.strictEqual(room.snapshot(ids[0]).stories[0].names, undefined); // authors hidden
  room.advance();
  assert.strictEqual(room.phase, 'rank');
  ids.forEach((id) => room.vote(id, 0));
  assert.strictEqual(room.phase, 'scores');
  const authors = room.stories[0].authors;
  assert.strictEqual(authors.length, 3);
  authors.forEach((id) => assert.strictEqual(room.totals.get(id), 400));
  room.advance();
  assert.strictEqual(room.phase, 'podium');
});

test('host skip ends the running timed phase', () => {
  const room = new Room('1234', () => {});
  room.join('Ana'); room.join('Beto');
  room.start();
  assert.equal(room.phase, 'question');
  room.skip();
  assert.equal(room.phase, 'results');
  room.skip(); // untimed phase: no-op
  assert.equal(room.phase, 'results');
  room.close();
});

test('join keeps a valid avatar, ignores unknown ones, and rejoin by id can change it', () => {
  const room = new Room('1234', () => {});
  const a = room.join('Ana', undefined, '🦊').player;
  assert.equal(a.emoji, '🦊');
  assert.equal(room.join('Beto', undefined, '<script>').player.emoji, null);
  room.disconnect(a.id);
  assert.equal(room.join('Ana', a.id, '🐙').player.emoji, '🐙');
  room.close();
});
