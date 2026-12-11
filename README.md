# juegos six seven

A hub of party games: **Quiz** (Kahoot-style multiple choice; questions and correct answers come from JSON files in `quizzes/`), **¿Quién es más probable?**, **Censo de amigos** (everyone answers in secret, then guesses who wrote each answer), **Duelo de ingenio** (two anonymous answers to a prompt face off; the rest vote), **Generador de excusas** (everyone excuses themselves from the same awkward situation) and **La peor respuesta** (write the worst reply to a chat message), **Impostor** (everyone shares a secret word except one; describe it and vote someone out), **Opinión impopular** (guess who wrote each anonymous opinion and whether you agree), **Red Flag** (invent dating profiles, flag someone else's, defend your own), **Retrato hablado** (draw a secretly assigned friend on your phone; the rest guess who it is) and **Video de disculpa** (a wheel picks who delivers a YouTuber apology with mandatory phrases; the rest forgive or cancel from their phones; scandals can be AI-generated). **Cadáver exquisito** (each player continues a story seeing only the previous line; read aloud and vote the funniest). Two solo pages need no room: **Fábrica ociosa** (`/fabrica.html`, tap and upgrade, saved locally) and **Palabra del día** (`/palabra.html`, a daily 5-letter word against a 2-minute clock with 2 hints). Any game can be quit early to the game picker without disconnecting anyone. One shared screen hosts, and everyone plays from their phone over WebSockets.

## Local

```bash
npm install
npm start      # http://localhost:3000
npm test
```

Phones on the same Wi-Fi can join at `http://<your-computer-ip>:3000` (the QR code uses whatever host you opened the hub with).

## Deploy (Railway)

Vercel can't hold long-lived WebSocket connections, so this runs as one always-on Node process on Railway.

1. Push this repo to GitHub.
2. In Railway, go to **New Project → Deploy from GitHub repo** and pick it. Railway detects Node, runs `npm start` and injects `PORT`.
3. Go to **Settings → Networking → Generate Domain**. That URL is the hub. The QR code automatically points at `https://<domain>/play.html`.

No database. Rooms live in memory, so a redeploy ends games in progress.

## AI questions (optional)

Put `OPENAI_API_KEY=...` in a `.env` file (or a Railway variable) and the lobby's **IA** option generates a fresh deck per game with OpenAI. `OPENAI_MODEL` overrides the default model (`gpt-5-mini`). Without a key the option is disabled. The same key powers **Generar con IA** in the Quiz lobby: type a topic and OpenAI writes a 10-question quiz, validated like an uploaded file and kept in memory for that room.

## Quiz JSON

Drop a `.json` file in `quizzes/` and it shows up in the Quiz lobby (new files appear when the room returns to the lobby; edits to an existing file apply when the game starts). Invalid files are skipped and the reason is logged.

```json
{
  "title": "Cultura general",
  "questions": [
    { "question": "¿Capital de Francia?", "options": ["Roma", "París", "Madrid", "Berlín"], "answer": 1, "time": 20, "points": 1000 }
  ]
}
```

The host can also click **Cargar .json** in the Quiz lobby to load a file straight from their computer (kept in memory for that room only; no need to touch `quizzes/`).

Don't want to write JSON by hand? Open `/builder.html` (also linked from the hub): build the quiz, hit **Descargar .json**, and save the file in `quizzes/`. The builder can also import an existing file to edit it, and keeps an unfinished draft in the browser. Bundled samples: Cultura general, Geografía, Ciencia, Cine y series, Historia, Memes e internet, Música, Deportes, Videojuegos, Animales, Comida, Tecnología, Matemáticas, Mitología, El espacio, Harry Potter. Questions are asked in random order each game.

`options`: 2 to 4 strings. `answer`: 0-based index of the correct option, or its exact text. `time` (seconds, 5-120, default 20) and `points` (default 1000) are optional. A correct answer scores between 50% and 100% of `points`, the faster the more.

## Edit content

Questions and prompts for every game and the 8 wheel challenges live in `content.js`.
