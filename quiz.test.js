const test = require('node:test');
const assert = require('node:assert');
const { QuizRoom, parseQuiz, loadQuizzes } = require('./quiz');

test('parseQuiz accepts index or text answers and rejects bad data', () => {
  const ok = parseQuiz({ title: 't', questions: [{ question: 'q', options: ['a', 'b'], answer: 'b' }] });
  assert.deepStrictEqual(ok.questions[0], { question: 'q', options: ['a', 'b'], answer: 1, time: 20, points: 1000 });
  for (const bad of [
    { title: 't', questions: [] },
    { title: 't', questions: [{ question: 'q', options: ['a'], answer: 0 }] },
    { title: 't', questions: [{ question: 'q', options: ['a', 'b'], answer: 2 }] },
    { title: 't', questions: [{ question: 'q', options: ['a', 'b'], answer: 'c' }] },
    { title: 't', questions: [{ question: 'q', options: ['a', 'b'], answer: 0, time: 1 }] }
  ]) assert.throws(() => parseQuiz(bad));
});

test('bundled quizzes are valid', () => {
  assert.ok(loadQuizzes().length >= 6);
});

test('host can load a quiz file in the lobby', () => {
  const room = new QuizRoom('1234');
  room.join('Ana');
  room.addQuiz({ title: 'Mío', questions: [{ question: 'q', options: ['a', 'b'], answer: 'a' }] });
  assert.strictEqual(room.snapshot().quizzes.at(-1).title, 'Mío');
  assert.strictEqual(room.quizId, room.quizzes.at(-1).id, 'new quiz is selected');
  room.addQuiz({ title: 'Roto', questions: [] });
  assert.match(room.error, /inválido/);
  room.start();
  assert.strictEqual(room.question, 'q');
  room.toLobby();
  assert.ok(room.quizzes.some((q) => q.title === 'Mío'), 'kept after returning to the lobby');
  room.close();
});

test('full game: speed scoring, hidden answer, podium', () => {
  const room = new QuizRoom('1234');
  const [a, b] = ['Ana', 'Beto'].map((n) => room.join(n).player.id);
  room.setQuiz('geografia');
  room.start();
  assert.strictEqual(room.phase, 'ask');
  assert.strictEqual(room.snapshot(a).correct, null, 'answer hidden while open');
  const answer = room.current.answer;
  room.choose(a, answer);
  room.choose(a, (answer + 1) % 4); // second answer ignored
  assert.strictEqual(room.phase, 'ask');
  room.choose(b, (answer + 1) % 4);
  assert.strictEqual(room.phase, 'solution', 'everyone answered');
  const s = room.snapshot(a);
  assert.strictEqual(s.correct, answer);
  assert.ok(s.mine.correct && s.mine.points >= 500 && s.mine.points <= 1000 && s.mine.rank === 1);
  assert.strictEqual(room.snapshot(b).mine.points, 0);
  for (let q = 1; q < room.quiz.questions.length; q++) { room.advance(); room.endQuestion(); }
  room.advance();
  assert.strictEqual(room.phase, 'podium');
  assert.strictEqual(room.podium()[0].name, 'Ana');
  room.close();
});
