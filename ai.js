// AI question mode: asks OpenAI for a fresh deck. Needs OPENAI_API_KEY (OPENAI_MODEL optional).
const { INTENSITIES, CHALLENGES } = require('./content');

const MODEL = process.env.OPENAI_MODEL || 'gpt-5-mini';

const PROMPTS = {
  probable: (n) => `Escribe ${n} frases para el juego de fiesta "¿Quién es más probable?". Cada frase completa "¿Quién es más probable que ___?": empieza con un verbo en subjuntivo y en minúscula, sin "que" al inicio, sin signos de interrogación, máximo 14 palabras. Ejemplos: "se quede dormido en su propia fiesta", "mande un mensaje al grupo equivocado".`,
  census: (n) => `Escribe ${n} preguntas abiertas para el juego de fiesta "Censo de amigos": cada jugador responde en secreto desde su celular y luego los demás adivinan quién escribió cada respuesta. Preguntas personales que provoquen respuestas distintas, chistosas o reveladoras, que se contesten en una frase corta. Ejemplos: "¿Qué es lo más tonto en lo que has gastado dinero?", "¿Cuál fue tu apodo más vergonzoso?".`,
  duel: (n) => `Escribe ${n} frases para el juego de fiesta "Duelo de ingenio": dos jugadores completan la misma frase con la respuesta más chistosa y el resto vota. Frases cortas tipo título, sin signos de interrogación, que inviten a respuestas creativas y absurdas. Ejemplos: "Lo peor que puedes escuchar en una entrevista de trabajo", "Un superpoder completamente inútil".`,
  excuse: (n) => `Escribe ${n} situaciones incómodas para el juego de fiesta "Generador de excusas": todos reciben la misma situación y deben inventar una excusa. En segunda persona y pasado, sin signos de interrogación, máximo 16 palabras. Ejemplos: "Llegaste tres horas tarde a tu propia boda", "Le diste like a una foto de tu ex de 2018".`,
  worst: (n) => `Escribe ${n} mensajes de chat para el juego de fiesta "La peor respuesta": los jugadores escriben la peor respuesta posible. Formato exacto "Remitente: mensaje" (máximo 120 caracteres), con el remitente en segunda persona o un rol. Mezcla parejas, entrevistas de trabajo, servicio al cliente, primeras citas, papás. Ejemplos: "Tu pareja: Tenemos que hablar de nuestra relación", "Reclutador: ¿Por qué deberíamos contratarte?".`,
  opinion: (n) => `Escribe ${n} temas para el juego de fiesta "Opinión impopular": cada jugador escribe en secreto una opinión impopular sobre el tema. Completa "Una opinión impopular sobre ___": en minúscula, con artículo, máximo 6 palabras. Ejemplos: "la comida", "los audios de WhatsApp".`,
  redflag: (n) => `Escribe ${n} personajes para el juego de fiesta "Red Flag": cada jugador inventa un perfil de citas para el personaje y otro le agrega una red flag. Completa "Crea el perfil de citas de ___": en minúscula, con artículo, máximo 8 palabras. Ejemplos: "un vampiro de 600 años", "un coach de vida".`
  ,apology: (n) => `Escribe ${n} escándalos absurdos y cotidianos para el juego de fiesta "Video de disculpa": un influencer fue expuesto y debe grabar un video de disculpa. Una oración en segunda persona y pasado ("Te expusieron por…", "Se filtró que…", "Te cacharon…"), cómica y nada grave, máximo 18 palabras. Ejemplos: "Te expusieron por calentar café de especialidad en el microondas", "Se supo que dejas en visto a tu mamá pero le contestas a la pizzería".`
  ,challenges: () => `Escribe ${CHALLENGES.length} castigos para la ruleta del juego de fiesta "¿Quién es más probable?": el jugador más votado de la ronda debe cumplirlo ahí mismo. Uno por categoría, exactamente en este orden: ${CHALLENGES.map((c) => `"${c.label}"`).join(', ')}. En imperativo, segunda persona, sin signos de interrogación, máximo 14 palabras, que se pueda hacer en la sala sin material. Ejemplos: ${CHALLENGES.slice(0, 3).map((c) => `${c.label}: "${c.text}"`).join(', ')}.`
};

// Model output is untrusted: keep non-empty, unique, short strings in the shape each game expects.
function clean(game, list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .filter((q) => typeof q === 'string')
    .map((q) => q.trim())
    .filter((q) => q.length <= 200) // drop over-long ones instead of cutting mid-sentence
    .map((q) => game === 'probable'
      ? q.replace(/^¿?\s*(quién es más probable\s+)?que\s+/i, '').replace(/[?¿.\s]+$/, '')
      : q)
    .filter((q) => game !== 'worst' || /^[^:]{1,40}:\s*\S/.test(q)) // needs "Who: message"
    .filter((q) => q && !seen.has(q.toLowerCase()) && seen.add(q.toLowerCase()));
}

// One AI text per fixed wheel category; any missing slot keeps the classic text.
// ponytail: maps by index, so a dropped duplicate could shift texts onto the wrong label; rare enough.
async function generateChallenges(intensity) {
  const texts = await generateQuestions('challenges', intensity, CHALLENGES.length);
  return CHALLENGES.map((c, i) => ({ label: c.label, text: texts[i] || c.text }));
}

async function generateQuestions(game, intensity, count) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  const level = INTENSITIES.find((l) => l.id === intensity);
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(45_000),
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: 'Eres un guionista de juegos de fiesta para grupos de amigos. Escribes en español latinoamericano, natural y chistoso. Nada ofensivo hacia grupos de personas.' },
        { role: 'user', content: `${PROMPTS[game](count)} Intensidad "${level.label}": ${level.hint}. Que no se repitan entre sí.` }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'questions',
          strict: true,
          schema: {
            type: 'object',
            properties: { questions: { type: 'array', items: { type: 'string' } } },
            required: ['questions'],
            additionalProperties: false
          }
        }
      }
    })
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const questions = clean(game, JSON.parse(data.choices?.[0]?.message?.content || '{}').questions);
  if (!questions.length) throw new Error('OpenAI returned no usable questions');
  return questions.slice(0, count); // fewer than asked is fine: decks cycle
}

// A full multiple-choice quiz on any topic, in the shape quiz.js's parseQuiz validates.
async function generateQuiz(topic, count = 10) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: 'Eres un creador de cuestionarios tipo Kahoot. Escribes en español, con datos verdaderos y verificables. Cada pregunta tiene exactamente 4 opciones y una sola correcta; varía la posición de la correcta.' },
        { role: 'user', content: `Crea un cuestionario de ${count} preguntas sobre: ${topic}. Mezcla fáciles y difíciles. "answer" es el índice (desde 0) de la opción correcta.` }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'quiz',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { question: { type: 'string' }, options: { type: 'array', items: { type: 'string' } }, answer: { type: 'integer' } },
                  required: ['question', 'options', 'answer'],
                  additionalProperties: false
                }
              }
            },
            required: ['title', 'questions'],
            additionalProperties: false
          }
        }
      }
    })
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return JSON.parse((await res.json()).choices?.[0]?.message?.content || '{}');
}

module.exports = { generateQuiz, generateQuestions, generateChallenges, clean };
