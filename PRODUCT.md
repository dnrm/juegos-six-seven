# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Node 20 + `ws` WebSockets, vanilla HTML/CSS/JS with no build step, deployed on Railway (Vercel can't hold WebSockets). Delegated to Claude, approved by the user in the plan.

## Users

Groups of friends at a party, in one room. One person opens the hub on a shared screen (TV or laptop): the **host screen**, which is display-only. Everyone, the host person included, joins on their own phone by scanning a QR code or typing a 4-digit code. Phones are used in quick glances between laughing and talking; the host screen is read from across the room.

## Product Purpose

"juegos six seven" is a hub of party games. Its first game is **¿Quién es más probable?**:
- Questions appear one at a time and everyone votes on their phone for a person in the room.
- Voting ends when everyone has voted or 30 s pass. Results show on every screen.
- The game moves on when 3 phones press "Siguiente" or the host does.
- Every 3 questions, a challenge wheel picks one of 8 dares for the person voted most that round.
- After 3, 5 or 10 rounds, a celebratory podium crowns whoever was voted most; the top 3 get medals.
- From there the group can play again (everyone stays connected) or return to the hub.

Success means the group laughs, nobody gets confused about what to do on their phone, and the end feels like a big celebration.

## Terminology

All UI copy is in Spanish (Latin American). "Sala" = room, "anfitrión" = host, "ronda" = 3 questions + 1 wheel spin, "reto" = wheel challenge.

## Brand commitments

- Name: "juegos six seven" (lowercase).
- The user-chosen visual direction (2026-12-06): dark theme, pastel colors, serif **Source Serif 4** + sans **Plus Jakarta Sans**, modeled on a premium dark fintech mobile UI reference. The podium must keep "a ton of celebration": sprinkles, sparkles, color.

## Accessibility

Text must stay readable from across a room on the host screen. Tap targets on phones are large. Respect reduced-motion for the confetti and looping animations.
