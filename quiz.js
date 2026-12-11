// Quiz estilo Kahoot: el anfitrión elige un .json de quizzes/, todos responden desde su celular
// y las respuestas correctas y rápidas dan más puntos.
//
// quizzes/<id>.json:
// { "title": "Cultura general",
//   "questions": [{ "question": "¿Capital de Francia?", "options": ["Roma", "París", "Madrid"], "answer": 1, "time": 20, "points": 1000 }] }
// `answer` = índice (desde 0) de la opción correcta, o el texto exacto de esa opción. `time` (5-120 s) y `points` son opcionales.
const fs = require('fs');
const path = require('path');
const { BaseRoom } = require('./game');
const { generateQuiz } = require('./ai');

const DIR = path.join(__dirname, 'quizzes');
const DEFAULT_SECONDS = 20;
const DEFAULT_POINTS = 1000;

function parseQuiz(data) {
  if (typeof data?.title !== 'string' || !Array.isArray(data.questions) || !data.questions.length) {
    throw new Error('needs a "title" and a non-empty "questions" array');
  }
  const questions = data.questions.map((q, n) => {
    const at = `question ${n + 1}`;
    if (typeof q?.question !== 'string' || !q.question.trim()) throw new Error(`${at}: missing "question" text`);
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4 || !q.options.every((o) => typeof o === 'string' && o.trim())) {
      throw new Error(`${at}: "options" must be 2-4 non-empty strings`);
    }
    const answer = typeof q.answer === 'string' ? q.options.indexOf(q.answer) : q.answer;
    if (!Number.isInteger(answer) || answer < 0 || answer >= q.options.length) {
      throw new Error(`${at}: "answer" must be a 0-based option index or the exact text of an option`);
    }
    const time = q.time ?? DEFAULT_SECONDS;
    const points = q.points ?? DEFAULT_POINTS;
    if (!(time >= 5 && time <= 120) || !(points > 0)) throw new Error(`${at}: "time" must be 5-120 and "points" > 0`);
    return { question: q.question.trim(), options: q.options.map((o) => o.trim()), answer, time, points };
  });
  return { title: data.title.trim(), questions };
}

// Fisher-Yates on a copy.
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Invalid files are skipped with a console message instead of breaking the lobby.
function loadQuizzes() {
  let files = [];
  try { files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort(); } catch {}
  return files.flatMap((f) => {
    try { return [{ id: f.slice(0, -5), ...parseQuiz(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))) }]; }
    catch (err) { console.error(`quizzes/${f} skipped: ${err.message}`); return []; }
  });
}

class QuizRoom extends BaseRoom {
  kind = 'quiz';
  minPlayers = 1;
  settings = ['quiz']; // lobby control: which JSON
  advancePhases = ['solution'];

  reset() {
    super.reset();
    this.uploaded ||= []; // quizzes the host loaded from a file in the lobby; they live with the room
    this.quizzes = [...loadQuizzes(), ...this.uploaded];
    if (!this.quizzes.some((q) => q.id === this.quizId)) this.quizId = this.quizzes[0]?.id;
    this.quiz = null;
    this.current = null;
    this.choices = new Map(); // playerId -> { i, ms }
    this.last = new Map(); // playerId -> { i, correct, points } for the question just closed
  }

  setQuiz(id) {
    if (this.phase === 'lobby' && this.quizzes.some((q) => q.id === id)) this.quizId = id;
    this.error = null;
    this.changed();
  }

  // Host asks OpenAI for a quiz on a topic; the result goes through the same validation as an uploaded file.
  async aiQuiz(topic) {
    topic = String(topic || '').trim().slice(0, 100);
    if (this.phase !== 'lobby' || this.generatingQuiz) return;
    if (!topic) { this.error = 'Escribe un tema para el cuestionario.'; return this.changed(); }
    this.generatingQuiz = true;
    this.error = null;
    this.changed();
    try {
      this.addQuiz(await generateQuiz(topic), true);
    } catch (err) {
      console.error('AI quiz failed:', err.message);
      this.error = 'No se pudo generar el cuestionario con IA. Intenta de nuevo.';
    }
    this.generatingQuiz = false;
    this.changed();
  }

  // Host loads a quiz JSON in the lobby: validated like the files, kept in memory for this room only.
  addQuiz(data, fromAi) {
    if (this.phase !== 'lobby') return;
    try {
      if (this.uploaded.length >= 10) throw new Error('too many uploaded quizzes (max 10)');
      const quiz = { id: `${fromAi ? 'ia' : 'subido'}-${Date.now()}`, ...parseQuiz(data) };
      this.uploaded.push(quiz);
      this.quizzes.push(quiz);
      this.quizId = quiz.id;
      this.error = null;
    } catch (err) {
      this.error = `${fromAi ? 'Cuestionario de IA inválido' : 'Archivo inválido'}: ${err.message}`;
    }
    this.changed();
  }

  onDisconnect() {
    if (this.phase === 'ask') this.maybeEndQuestion();
  }

  begin() {
    const quiz = [...loadQuizzes(), ...this.uploaded].find((q) => q.id === this.quizId); // re-read: edits to the JSON apply without a restart
    if (quiz) this.quiz = { ...quiz, questions: shuffled(quiz.questions) }; // random order every game
    else this.quiz = null;
    if (!this.quiz) {
      this.error = 'No hay cuestionarios. Agrega un archivo .json en la carpeta quizzes/.';
      return this.changed();
    }
    this.nextQuestion();
  }

  nextQuestion() {
    const q = this.quiz.questions[this.asked++];
    this.current = q;
    this.question = q.question;
    this.choices = new Map();
    this.timed('ask', q.time * 1000, () => this.endQuestion());
    this.startedAt = Date.now();
    this.changed();
  }

  choose(playerId, i) {
    const q = this.current;
    if (this.phase !== 'ask' || !this.players.has(playerId) || this.choices.has(playerId)) return;
    if (!Number.isInteger(i) || i < 0 || i >= q.options.length) return;
    this.choices.set(playerId, { i, ms: Date.now() - this.startedAt });
    if (!this.maybeEndQuestion()) this.changed();
  }

  maybeEndQuestion() {
    const online = this.connected();
    if (online.length && online.every((p) => this.choices.has(p.id))) {
      this.endQuestion();
      return true;
    }
    return false;
  }

  // Correct = between 50% and 100% of the points, the faster the more.
  endQuestion() {
    if (this.phase !== 'ask') return;
    clearTimeout(this.timer);
    this.deadline = 0;
    const q = this.current;
    this.last = new Map();
    for (const [id, { i, ms }] of this.choices) {
      const correct = i === q.answer;
      const points = correct ? Math.round(q.points * (1 - Math.min(ms / (q.time * 1000), 1) / 2)) : 0;
      this.totals.set(id, (this.totals.get(id) || 0) + points);
      this.last.set(id, { i, correct, points });
    }
    this.phase = 'solution';
    this.nexts = new Set();
    this.changed();
  }

  advance() {
    if (this.phase !== 'solution') return;
    this.nexts = new Set();
    if (this.asked >= this.quiz.questions.length) return this.finish();
    this.nextQuestion();
  }

  standings() {
    return [...this.players.values()]
      .map((p) => ({ id: p.id, name: p.name, score: this.totals.get(p.id) || 0, gained: this.last.get(p.id)?.points || 0 }))
      .sort((a, b) => b.score - a.score);
  }

  // The correct answer only leaves the server once the question is closed.
  snapshot(viewerId) {
    const q = this.current;
    const solved = this.phase === 'solution';
    const board = solved ? this.standings() : [];
    const rank = board.findIndex((p) => p.id === viewerId);
    return {
      ...super.snapshot(),
      quizzes: this.phase === 'lobby' ? this.quizzes.map(({ id, title, questions }) => ({ id, title, count: questions.length })) : [],
      quizId: this.quizId,
      generatingQuiz: Boolean(this.generatingQuiz),
      questionNumber: this.asked,
      totalQuestions: this.quiz?.questions.length || 0,
      durationMs: q ? q.time * 1000 : 0,
      options: q && this.phase !== 'lobby' ? q.options : [],
      answered: this.phase === 'ask' ? [...this.choices.keys()] : [],
      myChoice: this.choices.get(viewerId)?.i ?? null,
      correct: solved ? q.answer : null,
      counts: solved ? q.options.map((_, k) => [...this.choices.values()].filter((c) => c.i === k).length) : [],
      board: board.slice(0, 5),
      mine: solved && rank >= 0 ? { i: null, correct: false, points: 0, ...this.last.get(viewerId), rank: rank + 1, score: board[rank].score } : null
    };
  }
}

module.exports = { QuizRoom, parseQuiz, loadQuizzes };
