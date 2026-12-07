# juegos six seven

A hub of party games: **¿Quién es más probable?**, **Censo de amigos** (everyone answers in secret, then guesses who wrote each answer), **Duelo de ingenio** (two anonymous answers to a prompt face off; the rest vote), **Generador de excusas** (everyone excuses themselves from the same awkward situation) and **La peor respuesta** (write the worst reply to a chat message), **Impostor** (everyone shares a secret word except one; describe it and vote someone out), **Opinión impopular** (guess who wrote each anonymous opinion and whether you agree), **Red Flag** (invent dating profiles, flag someone else's, defend your own), **Retrato hablado** (draw a secretly assigned friend on your phone; the rest guess who it is) and **Video de disculpa** (a wheel picks who delivers a YouTuber apology with mandatory phrases; the rest forgive or cancel from their phones; scandals can be AI-generated). **Cadáver exquisito** (each player continues a story seeing only the previous line; read aloud and vote the funniest). Two solo pages need no room: **Fábrica ociosa** (`/fabrica.html`, tap and upgrade, saved locally) and **Palabra del día** (`/palabra.html`, a daily 5-letter word against a 2-minute clock with 2 hints). Any game can be quit early to the game picker without disconnecting anyone. One shared screen hosts, and everyone plays from their phone over WebSockets.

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

Put `OPENAI_API_KEY=...` in a `.env` file (or a Railway variable) and the lobby's **IA** option generates a fresh deck per game with OpenAI. `OPENAI_MODEL` overrides the default model (`gpt-5-mini`). Without a key the option is disabled.

## Edit content

Questions and prompts for every game and the 8 wheel challenges live in `content.js`.
