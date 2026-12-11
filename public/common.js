// Shared by the host screen (index.html) and phones (play.html).
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PASTELS = ['#c9b8f2', '#d2e8b0', '#b9d6f2', '#f5c9a9', '#f2b9c8', '#f0e2a2', '#b2e2cf', '#ddd0fa'];
const colorOf = (players, id) => PASTELS[Math.max(0, players.findIndex((p) => p.id === id)) % PASTELS.length];
const AVATARS = ['😀','😎','🤪','🥳','🤠','👻','🦄','🐸','🐼','🦊','🐙','🍕']; // keep in sync with game.js
// Avatar content: the emoji the player picked, else the first letter of their name.
const face = (players, p) => esc(players.find((x) => x.id === p.id)?.emoji || [...p.name.trim()][0]?.toUpperCase() || '?');

// Line icons (Lucide-style paths, 24px grid) + the four-point sparkle mark.
const ICONS = {
  sparkle: '<path class="fill" d="M12 1.5c.5 5.6 4.9 10 10.5 10.5-5.6.5-10 4.9-10.5 10.5C11.5 16.9 7.1 12.5 1.5 12 7.1 11.5 11.5 7.1 12 1.5z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  again: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.8 3 2.5 3.5 5.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  muted: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  face: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.6 2.2 2.2 3.5 2.2s2.5-.6 3.5-2.2M9 9.5h.01M15 9.5h.01"/>'
};
const icon = (name) => {
  const svg = ICONS[name];
  const filled = svg.includes('class="fill"');
  return `<svg class="icon${filled ? ' fill' : ''}" viewBox="0 0 24 24" aria-hidden="true">${svg.replace(' class="fill"', '')}</svg>`;
};

// Static markup: <span data-icon="name"></span> becomes the svg.
document.querySelectorAll('[data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });

// WebSocket with auto-reconnect; onOpen runs on every (re)connect so callers can rejoin.
function connect(onOpen, onMsg) {
  let ws;
  const api = { send: (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m)) };
  (function open() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => onOpen(api);
    ws.onmessage = (e) => onMsg(JSON.parse(e.data), api);
    ws.onclose = () => setTimeout(open, 1000);
  })();
  return api;
}

// Full re-render only when `key` changes; otherwise refresh the [data-part] slots.
// Keeps animations (wheel spin, bars) from restarting on every vote/next press.
let lastKey = null;
function renderView(view, key, full, parts = {}) {
  const fresh = key !== lastKey;
  if (fresh) {
    view.innerHTML = full;
    lastKey = key;
  }
  for (const [name, html] of Object.entries(parts)) {
    const el = view.querySelector(`[data-part="${name}"]`);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  }
  return fresh;
}
const forceRerender = () => { lastKey = null; };

// Light/dark theme, remembered per device (default dark). A button in the corner on every page.
function themeButton() {
  const root = document.documentElement, b = document.createElement('button');
  b.className = 'outline mute theme-toggle';
  b.dataset.label = 'Tema';
  const paint = () => {
    const light = root.dataset.theme === 'light';
    b.innerHTML = icon(light ? 'moon' : 'sun');
    b.setAttribute('aria-label', light ? 'Modo oscuro' : 'Modo claro');
  };
  b.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', root.dataset.theme);
    paint();
  });
  paint();
  document.body.appendChild(b);
}
themeButton();

// Sound effects, synthesized with Web Audio (no files). Browsers unlock audio on the first tap.
let audioCtx, muted = localStorage.getItem('muted') === '1';
// Host screen only (players use their phone's volume): a corner button outside the re-rendered view.
function muteButton() {
  const b = document.createElement('button');
  b.className = 'outline mute';
  b.dataset.label = 'Sonido';
  const paint = () => {
    b.innerHTML = icon(muted ? 'muted' : 'sound');
    b.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
    b.setAttribute('aria-pressed', muted);
  };
  b.addEventListener('click', () => { muted = !muted; localStorage.setItem('muted', muted ? '1' : '0'); paint(); });
  paint();
  document.body.appendChild(b);
  clubButton();
}

// Celebration mode (host screen): the podium party dims the room and adds nightclub lights.
function clubButton() {
  const root = document.documentElement, b = document.createElement('button');
  b.className = 'outline mute club-toggle';
  b.dataset.label = 'Celebrar';
  b.innerHTML = icon('sparkle');
  b.setAttribute('aria-label', 'Modo celebración');
  const paint = () => {
    const on = localStorage.getItem('club') === '1';
    root.classList.toggle('club', on);
    b.setAttribute('aria-pressed', on);
    b.title = on ? 'Modo celebración: activado' : 'Modo celebración: apagado';
  };
  b.addEventListener('click', () => { localStorage.setItem('club', root.classList.contains('club') ? '0' : '1'); paint(); });
  paint();
  const lights = document.createElement('div');
  lights.className = 'club-lights';
  lights.setAttribute('aria-hidden', 'true');
  lights.innerHTML = '<i></i><i></i><i></i><b></b>';
  document.body.append(b, lights);
  brainrotButton();
}

// Brainrot mode (host screen): Italian-brainrot characters spin and bounce around the podium party.
const BRAINROT = ['/brainrot/tung.png', '/brainrot/tralalero.webp'];
function brainrotButton() {
  const root = document.documentElement, b = document.createElement('button');
  b.className = 'outline mute brainrot-toggle';
  b.dataset.label = 'Brainrot';
  b.innerHTML = icon('face');
  b.setAttribute('aria-label', 'Modo brainrot');
  const paint = () => {
    const on = localStorage.getItem('brainrot') === '1';
    root.classList.toggle('brainrot', on);
    b.setAttribute('aria-pressed', on);
    b.title = on ? 'Modo brainrot: activado' : 'Modo brainrot: apagado';
  };
  b.addEventListener('click', () => { localStorage.setItem('brainrot', root.classList.contains('brainrot') ? '0' : '1'); paint(); });
  paint();
  const wrap = document.createElement('div');
  wrap.className = 'brainrot-crew';
  wrap.setAttribute('aria-hidden', 'true');
  const r = (a, z) => a + Math.random() * (z - a);
  // 10 of each, every one with its own size, speed, start point and spin direction
  wrap.innerHTML = BRAINROT.flatMap((src) => Array.from({ length: 10 }, () =>
    `<div class="dancer" style="--w:${r(70, 170).toFixed()}px"><div><img src="${src}" alt="" style="animation-duration:${r(1, 3).toFixed(1)}s;animation-direction:${Math.random() < 0.5 ? 'reverse' : 'normal'}"></div></div>`)).join('');
  document.body.append(b, wrap);
  // Physics: everyone drops in from above the screen (staggered), bounces off the floor and walls.
  const ds = [...wrap.children].map((el) => ({ el, img: el.querySelector('img'), w: parseFloat(el.style.getPropertyValue('--w')) }));
  let active = false, last = 0;
  const drop = (d) => { d.h = d.w; d.x = r(0, innerWidth - d.w); d.y = -d.w - r(0, 1500); d.vx = r(-300, 300); d.vy = 0; };
  (function tick(t) {
    requestAnimationFrame(tick);
    const on = document.body.classList.contains('party') && root.classList.contains('brainrot');
    if (on !== active) { active = on; last = t; if (on) ds.forEach(drop); }
    if (!on) return;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    for (const d of ds) {
      d.h = d.w * (d.img.naturalHeight / d.img.naturalWidth || 1);
      d.vy += 1800 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > innerHeight - d.h) { d.y = innerHeight - d.h; d.vy = -d.vy * 0.8; if (d.vy > -200) d.vy = -r(900, 1500); } // ponytail: never settles, re-kicked so the party stays lively
      if (d.x < 0 || d.x > innerWidth - d.w) { d.x = Math.min(Math.max(d.x, 0), innerWidth - d.w); d.vx = -d.vx; }
      d.el.style.transform = `translate(${d.x}px,${d.y}px)`;
    }
  })(0);
}
function tone(freq, { at = 0, dur = 0.08, type = 'sine', vol = 0.15, to } = {}) {
  if (muted || !audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime + at, o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audioCtx.destination);
  o.start(t);
  o.stop(t + dur);
}
const sfx = {
  click: () => tone(520, { dur: 0.05, type: 'triangle', vol: 0.12, to: 380 }),
  countdown: () => tone(880, { dur: 0.09, type: 'triangle', vol: 0.12 }),
  // Wheel: one tick per slice passed, following the CSS ease-out (≈cubic) over `ms`.
  spin(ms, ticks) {
    for (let k = 1; k <= ticks; k++) tone(1200, { at: (1 - Math.cbrt(1 - k / ticks)) * ms / 1000, dur: 0.025, type: 'square', vol: 0.06 });
  },
  reveal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.25, type: 'triangle', vol: 0.12 })),
  // Podium sound: only the host screen has the mute button, so phones stay silent.
  fanfare() {
    if (muted || !document.querySelector('.mute')) return;
    celebration.currentTime = 0;
    celebration.play().catch(() => {}); // autoplay blocked until the first tap
  }
};
const celebration = new Audio('/celebration.mp3');
addEventListener('pointerdown', (e) => {
  audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume().then(() => e.target.closest?.('button') && sfx.click());
  else if (e.target.closest?.('button')) sfx.click();
}, true);

// Countdown, driven by the server's remainingMs (avoids clock skew between devices).
let timerInt;
const ringtone = new Audio('/ringtone.mp3');
const stopRingtone = () => ringtone.pause();
// Safari/iOS only let an <audio> play later if it was started once during a tap: do a silent play on the first one.
addEventListener('pointerdown', () => [celebration, ringtone].forEach((a) => {
  a.muted = true;
  a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; });
}), { once: true });
function startTimer(remainingMs, total = 30000) {
  clearInterval(timerInt);
  stopRingtone();
  const end = Date.now() + remainingMs;
  const tick = () => {
    const left = Math.max(0, end - Date.now());
    const t = $('.timer'), f = $('.bar-fill');
    if (t) {
      const sec = Math.ceil(left / 1000);
      if (left && left < 6000 && t.textContent !== String(sec)) sfx.countdown();
      t.textContent = sec;
      t.classList.toggle('low', left < 6000);
      f?.parentElement.classList.toggle('low-bar', left < 6000);
    }
    if (f) f.style.transform = `scaleX(${left / total})`;
    // Host screen only (the mute button marks it): ringtone for the last 10 s.
    if (left && left <= 10000 && ringtone.paused && !muted && document.querySelector('.mute')) { ringtone.currentTime = 0; ringtone.play().catch(() => {}); }
    if (!left) { clearInterval(timerInt); stopRingtone(); }
  };
  tick();
  timerInt = setInterval(tick, 200);
}
const stopTimer = () => { clearInterval(timerInt); stopRingtone(); };

// "¿Quién es más probable" in sans, the rest in pastel serif: the reference's mixed heading.
const questionHTML = (s) => `<h1 class="q-title">¿Quién es más probable <span class="serif">que ${esc(s.question)}?</span></h1>`;
const levelOf = (s) => s.intensities.find((l) => l.id === s.intensity);
const levelPill = (s) => `<span class="pill level lvl-${s.intensity}">${esc(levelOf(s).label)}</span>`;
const quitHTML = (s) => s.phase === 'podium' ? '' : s.phase === 'lobby'
  ? `<button class="outline quit" data-act="close">${icon('home')} Inicio</button>`
  : `<button class="outline quit" data-act="lobby">${icon('again')} Volver al lobby</button><button class="outline quit" data-act="hub">${icon('users')} Cambiar de juego</button><button class="outline quit" data-act="close">${icon('home')} Salir</button>`;
const topbar = (s, extra = '') => `<div class="topbar">
    <span class="brandmark">${icon('sparkle')} juegos six seven</span>
    <span class="row">${extra}${s.remainingMs ? `<button class="outline quit" data-act="skip">Saltar</button>` : ''}${quitHTML(s)}${s.questionNumber ? `${s.settings.includes('intensity') ? levelPill(s) : ''}${s.game === 'quiz' ? '' : `<span class="pill">Ronda <span class="num">${s.round}/${s.rounds}</span></span>`}
      ${s.game === 'census' || s.game === 'opinion'
        ? (s.answer ? `<span class="pill">${s.game === 'opinion' ? 'Opinión' : 'Respuesta'} <span class="num">${s.answer.index}/${s.answer.total}</span></span>` : '')
        : s.game === 'redflag' ? (s.date ? `<span class="pill">Cita <span class="num">${s.date.index}/${s.date.total}</span></span>` : '')
        : s.game === 'sketch' ? (s.sketch ? `<span class="pill">Retrato <span class="num">${s.sketch.index}/${s.sketch.total}</span></span>` : '')
        : ['excuse', 'worst', 'impostor', 'apology', 'corpse'].includes(s.game) ? ''
        : s.game === 'duel'
        ? (s.matchup ? `<span class="pill">Duelo <span class="num">${s.matchup.index}/${s.matchup.total}</span></span>` : '')
        : `<span class="pill">Pregunta <span class="num">${s.questionNumber}/${s.totalQuestions}</span></span>`}` : ''}</span>
  </div>`;

// Lobby control: classic question bank or a fresh AI-generated deck.
const sourceHTML = (s) => [['clasicas', 'Clásicas'], ['ia', `${icon('sparkle')} IA`]].map(([id, label]) => {
  const off = id === 'ia' && !s.aiAvailable;
  return `<button data-act="source" data-id="${id}" class="${id === s.source ? 'on' : ''}" aria-pressed="${id === s.source}" ${off ? 'disabled title="Agrega OPENAI_API_KEY al archivo .env"' : ''}>${label}</button>`;
}).join('');
const sourceHint = (s) => !s.aiAvailable ? 'Agrega OPENAI_API_KEY en .env para usar IA'
  : s.source === 'ia' ? 'Preguntas nuevas cada partida, generadas con IA' : 'Preguntas escritas por nosotros';
const generatingHTML = () => `<h1 class="title" style="margin-top:6vh">Generando <span class="serif tint-lavender">preguntas con IA</span></h1>
  <p class="waiting" style="margin-top:20px">${icon('sparkle')} <span class="phrase"></span><span class="dots"></span></p>`;

const playersHTML = (s, done = [], out = [], kick = false) => s.players.map((p) =>
  `<span ${kick ? `data-act="kick" data-id="${p.id}" title="Expulsar a ${esc(p.name)}"` : ''} class="${kick ? 'kickable ' : ''}player ${p.connected ? '' : 'off'} ${done.includes(p.id) ? 'done' : ''} ${out.includes(p.id) ? 'out' : ''}">
    <span class="avatar" style="--c:${colorOf(s.players, p.id)}">${face(s.players, p)}</span>${esc(p.name)}<span class="check">${icon('check')}</span>
  </span>`).join('');

function resultsHTML(s) {
  const max = Math.max(1, ...s.tally.map((r) => r.count));
  return `<div class="results">${s.tally.map((r, i) => {
    const top = i === 0 && r.count > (s.tally[1]?.count ?? 0); // no crown on a tie
    return `<div class="res ${top ? 'top' : ''}" style="animation-delay:${i * 0.08}s">
      ${top ? `<span class="lead-tag">${icon('crown')} El más votado</span>` : ''}
      <span class="avatar" style="--c:${colorOf(s.players, r.id)}">${face(s.players, r)}</span>
      <span class="name">${esc(r.name)}</span>
      <span class="count num">${r.count}</span>
      <span class="line"><i style="--w:${(r.count / max) * 100}%;--c:${colorOf(s.players, r.id)}"></i></span>
    </div>`;
  }).join('')}</div>`;
}

const advanceHTML = (s, button) => `<div class="advance">${button}
  <p class="muted" data-part="nexts">${nextsText(s)}</p></div>`;
const nextsText = (s) => `${s.nexts.length} de ${s.needed} listos para seguir`;

function wheelHTML(s) {
  const n = s.challenges.length, slice = 360 / n;
  const grad = s.challenges.map((_, i) => `${PASTELS[i % PASTELS.length]} ${i * slice}deg ${(i + 1) * slice}deg`).join(',');
  const labels = s.challenges.map((c, i) =>
    `<div class="label" style="--a:${i * slice + slice / 2}deg"><span>${esc(c.label)}</span></div>`).join('');
  return `<div class="wheel-wrap">
      <svg class="pointer" viewBox="0 0 28 34" aria-hidden="true"><path d="M2 2h24L14 32z" fill="currentColor" style="stroke:var(--bg)" stroke-width="2" stroke-linejoin="round"/></svg>
      <div class="wheel" style="background:conic-gradient(${grad})">${labels}</div>
      <div class="hub-dot">${icon('sparkle')}</div>
    </div>`;
}

const challengePending = () => `<div class="card challenge waiting-card">
    <p class="waiting">Girando<span class="dots"></span></p>
  </div>`;
const challengeCard = (s) => {
  const c = s.challenges[s.wheel.challengeIndex];
  return `<div class="card pastel pistachio challenge reveal-in">
    <p class="who"><span class="who-lead">Reto para</span> <span class="num">${esc(s.wheel.victimName)}</span></p>
    <p class="what">${esc(c.text)}</p>
  </div>`;
};

// Every screen spins to the same server-chosen slice, then reveals the challenge.
function spinWheel(s, slot) {
  const n = s.challenges.length, slice = 360 / n, i = s.wheel.challengeIndex;
  const wheel = $('.wheel');
  const target = 360 * 6 + (360 - (i * slice + slice / 2));
  requestAnimationFrame(() => requestAnimationFrame(() => { wheel.style.transform = `rotate(${target}deg)`; }));
  sfx.spin(5000, Math.round(target / slice));
  setTimeout(() => {
    const el = $(slot);
    if (!el) return;
    el.innerHTML = challengeCard(s);
    const h = $('h1[data-reveal]');
    if (h) h.innerHTML = h.dataset.reveal;
    burst();
    sfx.reveal();
    sparkles(16);
  }, 5200);
}

// Pastel "metals": disc and ribbon contrast with the step behind them; ink numerals.
const MEDALS = { 1: ['#f0e2a2', '#f2b9c8'], 2: ['#e4e1ee', '#c9b8f2'], 3: ['#f5c9a9', '#b2e2cf'] };
const medal = (place) => {
  const [disc, ribbon] = MEDALS[place];
  return `<svg class="medal" viewBox="0 0 64 72" aria-label="Medalla de ${place}° lugar" role="img">
  <path d="M18 2h12l6 22H24zM34 2h12l-6 22h-12z" fill="${ribbon}" stroke="#151515" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="32" cy="44" r="24" fill="${disc}" stroke="#151515" stroke-width="1.5"/>
  <circle cx="32" cy="44" r="18" fill="none" stroke="#151515" stroke-opacity=".35" stroke-width="1.5"/>
  <text x="32" y="52.5" text-anchor="middle" font-family="Source Serif 4, Georgia, serif" font-size="24" font-weight="400" fill="#151515">${place}</text>
</svg>`;
};

// Video de disculpa: mandatory phrases (tick = said out loud) and the judges' ballot.
const phrasesHTML = (s, tick) => `<div class="stack" style="gap:10px">${s.phrases.map((p, i) =>
  `<button class="phrase" ${tick ? `data-act="tick" data-i="${i}"` : 'disabled style="opacity:1"'} aria-pressed="${s.ticked.includes(i)}"><span class="box">${icon('check')}</span>${esc(p)}</button>`).join('')}${
  s.phrases.length < s.phrasesNeeded ? `<p class="phrase muted" style="opacity:0.7">${esc(s.suggesterName)} está escribiendo una frase<span class="dots"></span></p>` : ''}</div>`;
const apologyResultHTML = (s) => {
  const r = s.result;
  return `<p class="who" style="font-size:clamp(1.6rem,3vw,2.4rem);font-weight:600">${esc(s.victimName)} fue…</p>
    <p class="verdict-word" style="color:var(--${r.forgiven ? 'pistachio' : 'rose'})">${r.forgiven ? 'Perdonado' : 'Cancelado'}</p>
    <p class="lede"><span class="num">${r.forgive}</span> perdonaron · <span class="num">${r.cancel}</span> cancelaron · <span class="num">+${r.points}</span> puntos</p>
    <p class="muted">${r.missed.length ? `Le faltó decir: ${r.missed.map((m) => `“${esc(m)}”`).join(' ')}` : 'Dijo todas las frases obligatorias. Todo un profesional.'}</p>`;
};

function podiumHTML(s) {
  const [a, b, c, ...rest] = s.podium;
  const plural = (n) => `${s.game === 'probable' ? 'voto' : 'punto'}${n === 1 ? '' : 's'}`;
  const crown = { probable: 'es <span class="serif tint-lavender">el más probable!</span>', census: 'es quien <span class="serif tint-lavender">mejor conoce al grupo!</span>', duel: 'tiene <span class="serif tint-lavender">el mejor ingenio!</span>', excuse: 'tiene <span class="serif tint-lavender">las mejores excusas!</span>', worst: 'dio <span class="serif tint-lavender">las peores respuestas!</span>', impostor: 'tiene <span class="serif tint-lavender">el mejor olfato!</span>', opinion: 'tiene <span class="serif tint-lavender">las opiniones más polémicas!</span>', redflag: 'es <span class="serif tint-lavender">el mejor partido!</span>', sketch: 'es <span class="serif tint-lavender">el mejor retratista!</span>', apology: 'es <span class="serif tint-lavender">el rey de las disculpas!</span>', corpse: 'es <span class="serif tint-lavender">el mejor narrador!</span>', quiz: 'es <span class="serif tint-lavender">el más sabio!</span>' };
  const step = (p, cls, place) => p ? `<div class="step ${cls}">
      ${medal(place)}
      <div><div class="pname">${esc(p.name)}</div></div>
      <div class="votes">${p.votes}<small>${plural(p.votes)}</small></div>
    </div>` : '';
  return `<div class="podium-head">
      <h1 class="title">¡${esc(a?.name || '')} ${crown[s.game]}</h1>
    </div>
    <div class="podium">${step(b, 'p2', 2)}${step(a, 'p1', 1)}${step(c, 'p3', 3)}</div>
    <ol class="rest">${rest.map((p, i) => `<li><span class="place">${i + 4}</span>
      <span class="avatar" style="--c:${colorOf(s.players, p.id)}">${face(s.players, p)}</span>
      <span class="grow">${esc(p.name)}</span><span class="num">${p.votes}</span></li>`).join('')}</ol>`;
}

// Celebration (canvas-confetti is window.confetti), all in the pastel palette.
const confettiOpts = { colors: PASTELS, disableForReducedMotion: true };
function burst(opts = {}) {
  window.confetti?.({ particleCount: 120, spread: 90, origin: { y: 0.6 }, ...confettiOpts, ...opts });
}
let sparkleTimers = [];
function sparkles(count = 30) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < count; i++) {
    sparkleTimers.push(setTimeout(() => {
      const el = document.createElement('span');
      el.className = 'sparkle';
      el.innerHTML = icon('sparkle');
      el.style.left = Math.random() * 96 + 'vw';
      el.style.top = Math.random() * 90 + 'vh';
      el.style.setProperty('--s', 14 + Math.random() * 34 + 'px');
      el.style.setProperty('--d', 1.1 + Math.random() * 1.4 + 's');
      el.style.setProperty('--c', PASTELS[i % PASTELS.length]);
      document.body.appendChild(el);
      el.addEventListener('animationend', () => el.remove());
    }, i * 80));
  }
}
let partyInt;
// 8s barrage, then an ambient loop for as long as the podium stays up.
function celebrate() {
  document.body.classList.add('party');
  sfx.fanfare();
  const end = Date.now() + 8000;
  let lastAmbient = 0;
  clearInterval(partyInt);
  partyInt = setInterval(() => {
    const c = window.confetti;
    if (!c) return;
    if (Date.now() > end) {
      if (Date.now() - lastAmbient < 1500) return;
      lastAmbient = Date.now();
      sparkles(6);
      return c({ particleCount: 40, spread: 360, startVelocity: 22, origin: { x: 0.1 + Math.random() * 0.8, y: Math.random() * 0.4 }, shapes: ['star'], ...confettiOpts });
    }
    c({ particleCount: 10, angle: 60, spread: 65, origin: { x: 0, y: 0.75 }, ...confettiOpts });
    c({ particleCount: 10, angle: 120, spread: 65, origin: { x: 1, y: 0.75 }, ...confettiOpts });
    if (Math.random() < 0.12) c({ particleCount: 70, spread: 360, startVelocity: 30, origin: { x: Math.random(), y: Math.random() * 0.45 }, shapes: ['star'], ...confettiOpts });
  }, 130);
  sparkles(50);
}
function stopParty() {
  if (!document.body.classList.contains('party')) return; // only tear down a running podium party
  clearInterval(partyInt);
  celebration.pause();
  window.confetti?.reset();
  sparkleTimers.forEach(clearTimeout);
  sparkleTimers = [];
  document.querySelectorAll('.sparkle').forEach((el) => el.remove());
  document.body.classList.remove('party');
}

// ---------- Quiz (JSON) ----------
const QUIZ_SHAPES = ['▲', '◆', '●', '■'], QUIZ_COLORS = ['var(--rose)', 'var(--sky)', 'var(--butter)', 'var(--mint)'];
// Host: plain tiles. Phone (`pick`): buttons. After the question closes the right one is marked and each shows how many chose it.
function quizOptionsHTML(s, { pick = false, mine = null } = {}) {
  const solved = s.correct !== null;
  const tag = pick ? 'button' : 'div';
  return `<div class="quiz-opts">${s.options.map((o, i) =>
    `<${tag} class="quiz-opt ${solved ? (i === s.correct ? 'right' : 'dim') : ''} ${mine === i ? 'mine' : ''}" style="--c:${QUIZ_COLORS[i]}" ${pick ? `data-act="choose" data-i="${i}"` : ''}>
      <span class="shape" aria-hidden="true">${QUIZ_SHAPES[i]}</span><span class="grow">${esc(o)}</span>${solved ? `<span class="cnt num">${s.counts[i]}</span>` : ''}
    </${tag}>`).join('')}</div>`;
}
const quizBoardHTML = (s) => `<ol class="rest">${s.board.map((p, i) => `<li><span class="place">${i + 1}</span>
  <span class="avatar" style="--c:${colorOf(s.players, p.id)}">${face(s.players, p)}</span>
  <span class="grow">${esc(p.name)}</span>${p.gained ? `<span class="muted">+${p.gained}</span>` : ''}<span class="num">${p.score}</span></li>`).join('')}</ol>`;
const quizTitleHTML = (s) => `<div class="q-small"><h1 class="q-title"><span class="serif">${esc(s.question)}</span></h1></div>`;

// ---------- Censo de amigos ----------
const censusQuestionHTML = (s) => s.game === 'opinion'
  ? `<h1 class="q-title">Una opinión impopular sobre <span class="serif">${esc(s.question)}</span></h1>`
  : `<h1 class="q-title"><span class="serif">${esc(s.question)}</span></h1>`;

// The anonymous answer; after the reveal the same card turns pastel and names the author.
const anonHTML = (s) => s.reveal
  ? `<div class="card pastel lavender anon reveal-in">
      <p class="anon-label">Lo escribió</p>
      <p class="anon-author num">${esc(s.reveal.authorName)}</p>
      <p class="anon-text">“${esc(s.answer.text)}”</p>
    </div>`
  : `<div class="card anon">
      <p class="anon-label muted">${s.game === 'opinion' ? 'Opinión' : 'Respuesta'} anónima</p>
      <p class="anon-text">${esc(s.answer.text)}</p>
    </div>`;

// Name grid: the options on the guess screen, guess counts on the reveal.
function tilesHTML(s, hit = s.reveal?.authorId) {
  const r = s.reveal;
  return `<div class="tiles">${s.players.map((p) => {
    const count = r?.tally.find((t) => t.id === p.id)?.count ?? 0;
    return `<div class="tile ${r && p.id === hit ? 'author' : ''}">
      <span class="avatar" style="--c:${colorOf(s.players, p.id)}">${face(s.players, p)}</span>
      <span class="grow">${esc(p.name)}</span>${r ? `<span class="num tile-count">${count}</span>` : ''}
    </div>`;
  }).join('')}</div>`;
}

const guessedText = (s) => `<span class="num">${s.guessed.length}</span> de <span class="num">${s.voters}</span> jugadores votaron`;

function revealSummary(s) {
  const r = s.reveal, name = (id) => esc(s.players.find((p) => p.id === id)?.name || '');
  const right = r.correct.length
    ? `<span class="pill gain">${icon('check')} ${r.correct.map(name).join(', ')} <span class="num">+${s.points.correct}</span></span>`
    : `<span class="pill">Nadie adivinó</span>`;
  const fooled = r.fooled ? `<span class="pill gain">${esc(r.authorName)} engañó a <span class="num">${r.fooled}</span> <span class="num">+${r.fooled * s.points.fool}</span></span>` : '';
  const agree = r.agree ? `<span class="pill"><span class="num">${r.agree.yes}</span> de acuerdo · <span class="num">${r.agree.no}</span> en desacuerdo${r.agree.no ? ` <span class="num">+${r.agree.no * s.points.unpopular}</span>` : ''}</span>` : '';
  return `<div class="row center reveal-sum">${right}${fooled}${agree}</div>`;
}

// ---------- Duelo de ingenio ----------
const duelPromptHTML = (text) => `<h1 class="q-title"><span class="serif">${esc(text)}</span></h1>`;

// The two answers side by side. pick: phone buttons to vote; after the verdict, authors, votes and points.
function duelHTML(s, { pick = false, me = null } = {}) {
  const v = s.verdict, total = v ? v.counts[0] + v.counts[1] : 0;
  return `<div class="duel">${s.matchup.answers.map((text, side) => {
    const body = text === null ? '<span class="muted">Sin respuesta</span>' : esc(text);
    const won = v && v.counts[side] > v.counts[1 - side];
    const meta = v ? `<div class="duel-meta">
        <span class="duel-author">${esc(v.names[side])}${v.authors[side] === me ? ' (tú)' : ''}</span>
        <span class="num duel-votes">${total ? Math.round((v.counts[side] / total) * 100) : 0}%</span>
        <span class="muted">${v.counts[side]} voto${v.counts[side] === 1 ? '' : 's'} · <span class="num">+${v.points[side]}</span></span>
        ${v.sweep === side ? `<span class="pill gain">${icon('crown')} ¡Arrasó! +${s.points.sweep}</span>` : ''}
      </div>` : '';
    const tag = pick ? 'button' : 'div';
    return `<${tag} class="card pastel duel-card side-${side} ${won ? 'won' : ''} ${v && !won ? 'lost' : ''}" ${pick ? `data-act="pick" data-side="${side}"` : ''} style="animation-delay:${side * 0.1}s">
      <p class="duel-text">${body}</p>${meta}</${tag}>`;
  }).join('<span class="vs serif">vs</span>')}</div>`;
}

// ---------- Generador de excusas / La peor respuesta ----------
// Excuse: the situation as a title. Worst: "Who: message" as an incoming chat bubble.
function scenarioHTML(s) {
  if (s.game !== 'worst') return `<h1 class="q-title"><span class="serif">${esc(s.question)}</span></h1>`;
  const at = s.question.indexOf(':');
  const [who, msg] = at > 0 ? [s.question.slice(0, at), s.question.slice(at + 1)] : ['Alguien', s.question];
  return `<div class="chat"><span class="chat-who">${esc(who.trim())}</span><p class="bubble in">${esc(msg.trim())}</p></div>`;
}

const ballotAsk = (s) => s.game === 'worst' ? 'la peor respuesta' : `la excusa ${s.criterion}`;

// Every answer on one ballot. pick: phone buttons (own answer disabled); after the tally, authors and votes.
function ballotHTML(s, { pick = false } = {}) {
  return `<div class="ballot">${s.entries.map((e, i) => {
    const text = s.game === 'worst' ? `<span class="bubble out">${esc(e.text)}</span>` : esc(e.text);
    const meta = e.name ? `<div class="duel-meta">
        <span class="duel-author">${esc(e.name)}${e.mine ? ' (tú)' : ''}</span>
        <span class="muted"><span class="num">${e.votes}</span> voto${e.votes === 1 ? '' : 's'} · <span class="num">+${e.points}</span></span>
        ${e.top ? `<span class="pill gain">${icon('crown')} La ${s.game === 'worst' ? 'peor' : 'mejor'}</span>` : ''}
      </div>` : e.mine ? '<span class="muted">Tu respuesta</span>' : '';
    const tag = pick ? 'button' : 'div';
    const cls = e.name ? (e.top ? 'won' : 'lost') : '';
    return `<${tag} class="card pastel ballot-card ${cls}" style="--c:${PASTELS[i % PASTELS.length]};animation-delay:${i * 0.06}s" ${pick ? `data-act="pick" data-side="${i}" ${e.mine ? 'disabled' : ''}` : ''}>
      <p class="duel-text">${text}</p>${meta}</${tag}>`;
  }).join('')}</div>`;
}

// ---------- Impostor ----------
const wordCardHTML = (word) => `<div class="card word-card">
    <p class="muted">Tu palabra secreta</p>
    <p class="word">${esc(word)}</p>
  </div>`;

function kickedHTML(s) {
  const k = s.kicked;
  const head = k.id
    ? `<p class="anon-author num">${esc(k.name)}</p><p class="anon-label">${k.impostor ? 'era el impostor' : 'no era el impostor'}</p>`
    : `<p class="anon-author num">Empate</p><p class="anon-label">Nadie sale esta vez</p>`;
  const end = k.over ? `<div class="card pastel ${k.winner === 'civil' ? 'pistachio' : 'rose'} anon reveal-in" style="margin-top:12px">
      <p class="anon-author num">${k.winner === 'civil' ? '¡Ganaron los civiles!' : `¡Ganó ${esc(k.impostorName)}!`}</p>
      <p class="anon-label">Palabra: <strong>${esc(k.words.civil)}</strong> · Impostor${k.winner === 'civil' ? ` (${esc(k.impostorName)})` : ''}: <strong>${esc(k.words.impostor)}</strong></p>
    </div>` : '';
  const tally = k.tally.length ? `<div class="row center reveal-sum">${k.tally.map((t) =>
    `<span class="pill">${esc(t.name)} <span class="num">${t.count}</span></span>`).join('')}</div>` : '';
  return `<div class="card anon reveal-in">${head}</div>${end}${tally}`;
}

// ---------- Red Flag ----------
function dateHTML(s) {
  const d = s.date;
  return `<div class="card pastel lavender profile-card">
      <p class="anon-label">La cita de ${esc(d.authorName)}${d.mine ? ' (tú)' : ''}</p>
      <p class="profile-text">${esc(d.profile)}</p>
      ${d.flag ? `<p class="flag-line">${icon('flag')} <span>${esc(d.flag)}</span></p>` : '<p class="muted">Nadie le encontró red flags… sospechoso.</p>'}
    </div>`;
}

function matchHTML(s) {
  const r = s.result, total = r.yes + r.no;
  return `<div class="row center reveal-sum">
      <span class="pill ${r.match ? 'gain' : ''}">${r.match ? `${icon('check')} ¡Match!` : 'Sin match'}</span>
      <span class="pill"><span class="num">${r.yes}</span> sí · <span class="num">${r.no}</span> no</span>
      ${total ? `<span class="pill">${esc(s.date.authorName)} <span class="num">+${r.yes * s.points.match}</span></span>` : ''}
      ${r.flaggerName ? `<span class="pill">${icon('flag')} Red flag de ${esc(r.flaggerName)} <span class="num">+${r.no * s.points.flag}</span></span>` : ''}
    </div>`;
}

// ---------- Retrato hablado ----------
const sketchImgHTML = (s) => `<img class="sketch-img" src="${esc(s.sketch.image)}" alt="Retrato anónimo ${s.sketch.index} de ${s.sketch.total}">`;

// ---------- Cadáver exquisito ----------
// Finished stories. pick: phone buttons to vote; after the tally, authors, votes and points per author.
function storiesHTML(s, { pick = false } = {}) {
  return `<div class="ballot">${s.stories.map((st, i) => {
    const meta = st.names ? `<div class="duel-meta">
        <span class="duel-author">${st.names.map(esc).join(' → ')}</span>
        <span class="muted"><span class="num">${st.votes}</span> voto${st.votes === 1 ? '' : 's'} · <span class="num">+${st.points}</span> a cada autor</span>
        ${st.top ? `<span class="pill gain">${icon('crown')} La más chistosa</span>` : ''}
      </div>` : '';
    const tag = pick ? 'button' : 'div';
    const cls = st.names ? (st.top ? 'won' : 'lost') : '';
    return `<${tag} class="card pastel ballot-card ${cls}" style="--c:${PASTELS[i % PASTELS.length]};animation-delay:${i * 0.06}s" ${pick ? `data-act="pick" data-side="${i}"` : ''}>
      <p class="duel-text">${st.lines.map(esc).join(' ')}</p>${meta}</${tag}>`;
  }).join('')}</div>`;
}

// Fake satire ads (host setting: off / tiernos / picantes). Same banner on the TV and every phone.
const ADS = {
  tiernos: [
    ['🐹', 'Hámster Motivacional™', 'Te mira fijo mientras haces tus tareas. No juzga. (Sí juzga.)'],
    ['🧦', 'Calcetines Gemelos', 'Garantizamos que nunca se separan. Ni en la lavadora. Ni en la muerte.'],
    ['🍞', 'Pan Abrazable', 'Esponjoso, tibio y no te deja en visto.'],
    ['🐌', 'Caracol Express', 'Entregas en 6 a 7 semanas. Con mucho cariño.'],
    ['☁️', 'Nube Personal', 'Sombra portátil para tus días de drama. Llueve solo si tú lloras.'],
    ['🦆', 'Pato de Hule Terapeuta', 'Escucha tus problemas por $0. Responde "cuac". Igual que tu ex.'],
    ['🧸', 'Osito Contador', 'Lleva la cuenta de cuántos abrazos debes. Vas en negativo.'],
    ['🌱', 'Plantita Que No Se Muere', 'Es de plástico. Pero tú no lo sabías y estabas orgulloso.']
  ],
  picantes: [
    ['🍆', 'Berenjenas Orgánicas Premium', 'Tamaño "dice que no importa". Envío discreto en caja de cereal.'],
    ['🍑', 'Duraznos Firmes S.A.', 'Apretables. Jugosos. 100% legales en 49 estados.'],
    ['🕯️', 'Velas "Ya Llegó Mi Roomie"', 'Aroma a sábanas recién cambiadas y excusas rápidas.'],
    ['💋', 'Labial a Prueba de Cuello', 'Para que tu mamá no pregunte en la cena del domingo.'],
    ['🛏️', 'Colchón Anti-Rechinido™', 'Tus vecinos ya saben demasiado. Ya no más.'],
    ['🔥', 'Tinder para Ex', 'Solo te muestra gente que ya te bloqueó. Revive la decepción.'],
    ['🍌', 'Plátanos Curvos Bio', 'Ergonómicos. Preguntados por tu tía. Recomendados por ninguna nutrióloga.'],
    ['📵', 'Modo Avión Emocional', 'Apaga el celular a las 2 a.m. antes de mandarle "¿despierta?" a quien no debes.'],
    ['🧴', 'Loción "Huele a Que Sí"', 'Notas de vainilla, cuero y malas decisiones.'],
    ['🥵', 'Clases de Baile Sensual para Papás', 'Avergüenza a tus hijos en cualquier boda. Primera clase gratis.']
  ]
};
let adEl, adTimer, adLevel, adToggle;
function showAds(s, onCycle) {
  const level = s?.ads && s.ads !== 'off' ? s.ads : null;
  if (onCycle && s) {
    if (!adToggle) {
      adToggle = document.createElement('button');
      adToggle.className = 'outline mute ads-toggle';
      adToggle.addEventListener('click', () => adToggle.onCycle());
      document.body.appendChild(adToggle);
    }
    adToggle.onCycle = onCycle;
    adToggle.textContent = { off: 'Anuncios: no', tiernos: 'Anuncios: 🧸', picantes: 'Anuncios: 🌶️' }[s.ads];
    adToggle.setAttribute('aria-label', 'Cambiar anuncios falsos');
  }
  if (adToggle) adToggle.hidden = !s;
  if (level === adLevel) return;
  adLevel = level;
  clearInterval(adTimer);
  adEl?.remove();
  adEl = null;
  if (!level) return;
  // "picantes" mixes in the cute ones so it ranges from tierno to spicy.
  const pool = level === 'picantes' ? [...ADS.tiernos, ...ADS.picantes] : ADS.tiernos;
  adEl = document.createElement('aside');
  adEl.className = 'fake-ad';
  document.body.appendChild(adEl);
  const paint = () => {
    const [emoji, brand, copy] = pool[Math.floor(Math.random() * pool.length)];
    adEl.innerHTML = `<span class="ad-tag">Anuncio</span><span class="ad-emoji">${emoji}</span><span><b>${esc(brand)}</b><br>${esc(copy)}</span><button class="ad-x" aria-label="Cerrar anuncio">×</button>`;
    adEl.classList.remove('hide');
  };
  adEl.addEventListener('click', (e) => { if (e.target.closest('.ad-x')) adEl.classList.add('hide'); }); // comes back with the next ad
  paint();
  adTimer = setInterval(paint, 15_000);
}
