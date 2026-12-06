# juegos six seven

A hub of party games. The first game is **¿Quién es más probable?**: one shared screen hosts, and everyone plays from their phone over WebSockets.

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

No env vars, no database. Rooms live in memory, so a redeploy ends games in progress.

## Edit content

Questions and the 8 wheel challenges live in `content.js`.
