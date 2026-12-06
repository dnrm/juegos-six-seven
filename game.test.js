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
