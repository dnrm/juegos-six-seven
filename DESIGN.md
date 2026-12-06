---
name: juegos six seven
description: A party-game hub dressed like a premium dark fintech app; pastel fills carry state, serif numerals carry the count.
colors:
  ground: "#0f0f0f"
  charcoal-card: "#1d1d1d"
  charcoal-raised: "#272727"
  hairline: "rgba(255, 255, 255, 0.09)"
  bone-text: "#f3f1ec"
  ash-muted: "#a6a39c"
  ink: "#151515"
  lavender: "#c9b8f2"
  lilac: "#ddd0fa"
  pistachio: "#d2e8b0"
  sky: "#b9d6f2"
  peach: "#f5c9a9"
  rose: "#f2b9c8"
  butter: "#f0e2a2"
  mint: "#b2e2cf"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(3.4rem, 13vw, 10rem)"
    fontWeight: 600
    lineHeight: 0.92
    letterSpacing: "-0.05em"
  headline:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 5.4vw, 4rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  headline-serif:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontWeight: 300
    letterSpacing: "-0.02em"
  question:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 5vw, 4.2rem)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  numeral:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontWeight: 300
    letterSpacing: "-0.02em"
    fontFeature: "tnum, lnum"
  room-code:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(5rem, 15vw, 9.5rem)"
    fontWeight: 300
    lineHeight: 0.9
    letterSpacing: "0.04em"
  challenge:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(1.4rem, 3vw, 2rem)"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  lede:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  pill: "999px"
  card: "24px"
  row: "20px"
  tile: "18px"
  field: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "40px"
components:
  button-default:
    backgroundColor: "{colors.bone-text}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "48px"
  button-primary:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.lilac}"
  button-big:
    rounded: "{rounded.pill}"
    padding: "16px 32px"
    height: "60px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
    height: "48px"
  input:
    backgroundColor: "{colors.charcoal-raised}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.field}"
    padding: "14px 18px"
    height: "56px"
  card:
    backgroundColor: "{colors.charcoal-card}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.card}"
    padding: "clamp(18px, 3vw, 28px)"
  card-pastel-lavender:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  card-pastel-pistachio:
    backgroundColor: "{colors.pistachio}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  pill:
    backgroundColor: "transparent"
    textColor: "{colors.bone-text}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "7px 14px"
  pill-level-suave:
    backgroundColor: "{colors.pistachio}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  pill-level-medio:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  pill-level-picante:
    backgroundColor: "{colors.rose}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  track:
    backgroundColor: "{colors.charcoal-raised}"
    rounded: "{rounded.pill}"
    padding: "4px"
  track-option:
    backgroundColor: "transparent"
    textColor: "{colors.ash-muted}"
    rounded: "{rounded.pill}"
    padding: "8px 22px"
    height: "44px"
  track-option-selected:
    backgroundColor: "{colors.bone-text}"
    textColor: "{colors.ink}"
  vote-option:
    backgroundColor: "{colors.charcoal-card}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.row}"
    padding: "12px 18px 12px 12px"
    height: "68px"
  vote-option-hover:
    backgroundColor: "{colors.charcoal-raised}"
  result-row:
    backgroundColor: "{colors.charcoal-card}"
    textColor: "{colors.bone-text}"
    rounded: "{rounded.row}"
    padding: "14px 18px"
  result-row-leader:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.ink}"
    rounded: "{rounded.row}"
    padding: "20px"
  avatar:
    textColor: "{colors.ink}"
    rounded: "50%"
    size: "30px"
---

# Design System: juegos six seven

## Overview

**Creative North Star: "The Pastel Ledger After Dark"**

A party game wearing the clothes of a premium dark banking app. The room is a near-black ground with charcoal cards laid on it like account tiles; nothing glows, nothing is neon. Color arrives only as soft pastel fills, and when it arrives it means something: the leader of a vote, the revealed challenge, the selected setting, the player's own identity dot. The calm is deliberate, so the podium's confetti and sparkles land as a real payoff instead of more noise.

Two voices share every heading. A Plus Jakarta Sans semibold line states the plain part; a Source Serif 4 light line, tinted pastel, finishes the thought. Every number that matters (room code, timer, vote counts, round and question counters, podium votes) is set in serif light with tabular lining figures, the way a statement shows a balance.

The same stylesheet serves two very different distances. The host screen (TV, read from across the room) scales its root font size with the viewport and enlarges question, timer and counts; the phone narrows to a 520px column with one large action at a time.

**Key Characteristics:**
- Near-black ground, charcoal cards at a generous 24px radius, hairline borders only where an edge must read.
- Pastel fills always take ink-dark text; pastel never appears as a thin line or as text on pastel.
- Mixed headings: sans semibold line, then serif light line in lavender or pistachio.
- Serif light, tabular numerals for every count.
- Pill geometry for every control: buttons, chips, tracks, player tags, progress bars.
- Drawn line icons on a 24px grid plus one filled four-point sparkle mark; no emoji in the chrome.
- Motion is soft and out-expo; celebration is pastel-only and switches off under reduced motion.

## Colors

A charcoal-and-bone neutral base with a family of eight equal-weight pastels that carry state and identity.

### Primary
- **Lavender** (`lavender`): the system's voice. Primary buttons, the leader row in results, the first podium step, the lobby QR card, the timer bar at rest, focus rings, selection and caret, and the serif line of most headings.
- **Lilac** (`lilac`): lavender's lighter step, used only as the primary button hover.

### Secondary
- **Pistachio** (`pistachio`): the "done / yours / go" color. The revealed challenge card, vote-sent tick, player check marks, the hub wordmark's serif line and game art, the serif line of "dentro" / "de retos" headings, and the Suave intensity.

### Tertiary
- **Rose** (`rose`): urgency and heat. The timer and its bar under six seconds, form errors, and the Picante intensity.
- **Sky** (`sky`) and **Peach** (`peach`): the second and third podium steps.
- **Butter** (`butter`) and **Mint** (`mint`): carried in the player-identity and wheel cycle only (with the five above), and in the medal discs and ribbons.

### Neutral
- **Ground** (`ground`): page background, wheel hub dot, theme color.
- **Charcoal Card** (`charcoal-card`): cards, vote options, result rows, the remaining-places list, the wheel's rim.
- **Charcoal Raised** (`charcoal-raised`): one step up from the card: inputs, segmented tracks, player tags, progress-bar troughs, hover on vote options.
- **Hairline** (`hairline`): 1px borders on pills and inputs. Outline buttons use a stronger white at 28%.
- **Bone** (`bone-text`): body text and the default (non-primary) button fill; the selected segment in a track.
- **Ash** (`ash-muted`): secondary copy, hints, placeholders, unselected track options.
- **Ink** (`ink`): text and strokes on every pastel fill, including medal outlines. Muted text on pastel is ink at 66%.

### Named Rules
**The Fill Means Something Rule.** A pastel fill marks state or identity (leader, selected, revealed, intensity, player). Never use a pastel fill as decoration on a surface that carries no meaning.

**The Ink On Pastel Rule.** Text on any pastel is ink, never white or bone. Pastels on the dark ground appear as fills, icon tints and serif heading lines, never as small body text.

**The Identity Cycle Rule.** Players and wheel slices take pastels in a fixed order: lavender, pistachio, sky, peach, rose, butter, mint, lilac. A player keeps the same color everywhere: avatar, result bar, vote option.

## Typography

**Display Font:** Plus Jakarta Sans (with system-ui, sans-serif), weights 400 to 700
**Serif Font:** Source Serif 4 (with Georgia, serif), light 300 and regular 400, optical sizes 8 to 60

**Character:** A crisp geometric sans does the talking and a soft light serif does the feeling and the counting. The contrast between a dense semibold line and an airy light line is the signature.

### Hierarchy
- **Display** (sans 600, clamp(3.4rem, 13vw, 10rem), line-height 0.92, -0.05em): the hub wordmark only; its serif half is pistachio.
- **Headline** (sans 600, clamp(2.2rem, 5.4vw, 4rem), line-height 1.04, -0.03em, balanced wrap): screen headings. The second line breaks to the serif light at -0.02em, tinted lavender or pistachio. Podium headline grows to clamp(2.4rem, 7vw, 5.4rem).
- **Question** (sans 600, clamp(1.9rem, 5vw, 4.2rem), line-height 1.06, max 22ch): the question; "¿Quién es más probable" in sans, the rest in lavender serif on its own line. On the host screen it rises to clamp(2.4rem, 5.4vw, 6rem); a reduced form recaps it above results.
- **Numerals** (serif 300, tabular lining figures): room code at clamp(5rem, 15vw, 9.5rem) with +0.04em tracking; timer at clamp(3rem, 8vw, 5.5rem), up to 12rem on the TV; counts, votes and counters inherit the context size.
- **Challenge text** (serif 400, clamp(1.4rem, 3vw, 2rem), line-height 1.2): the dare on the challenge card.
- **Body** (sans 400, 1rem, line-height 1.5): running copy. Ledes are 1.05rem in ash, max 46ch.
- **Label** (sans 500, 0.9rem): pills, field labels. Buttons are sans 600 at 1rem (1.125rem when big). Track options for rounds use serif 400 at 1.2rem; intensity options use sans 600 at 1rem.

### Named Rules
**The Two Voice Heading Rule.** A screen heading is a sans semibold phrase followed by a serif light phrase in a pastel tint. Do not set an entire heading in serif, and do not tint the sans half.

**The Ledger Numeral Rule.** Any number a player reads as a score, count, code or countdown is serif light with tabular lining figures.

## Layout

A single centered column, max 1120px with 20px side padding and 64px bottom padding. The host screen (`html.tv`) sets the root size to clamp(16px, 0.9vw + 6px, 26px), widens the column to 72rem, and lays results out two-up with the leader spanning both columns. The phone (`body.phone`) narrows to 520px and stacks everything.

Two-column splits exist where the host needs them: lobby (QR card at minmax(280px, 400px) beside the controls) and wheel (wheel beside a 280 to 420px panel). Both collapse to one column at 820px. The hub's game grid is auto-fill with a 420px minimum track.

Spacing runs on 4 / 8 / 12 / 16 / 24 / 40px with 10, 14, 20 and 28px used for row internals and section gaps. Gaps grow with viewport through clamps (20px to 48px between lobby columns).

## Elevation & Depth

Flat by default. Depth comes from tonal layering: ground, then charcoal card, then charcoal raised for things set into a card. There are no card shadows. Two objects get a shadow because they are physical: the wheel floats, and its pointer sits on top of it.

### Shadow Vocabulary
- **Wheel lift** (`box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.8)`): the challenge wheel only.
- **Pointer drop** (`filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.5))`): the wheel pointer only.

### Named Rules
**The Tonal Step Rule.** To set something apart, step it one tone up (card to raised) or give it a pastel fill. Do not add a shadow to a card or a row.

**The Party Glow Exception.** Only the podium (`body.party`) gets atmosphere: three soft radial washes of lavender, pistachio and peach at 16 to 22% opacity that drift and hue-shift on a 9s loop behind the content.

## Shapes

Everything is rounded and soft. Interactive controls and tags are full pills (999px): buttons, pills, segmented tracks, player tags, progress bars. Containers step down by size: cards 24px, vote and result rows 20px, the QR tile and remaining-places rows 18px, inputs 16px. Avatars, the vote tick and the wheel are circles. Podium steps round their tops (22px) and nearly square their feet (8px) so they sit on the floor. Borders are 1px hairlines; the wheel's rim is a 10px charcoal ring.

## Components

### Buttons
Tactile, plump pills that press in.
- **Shape:** full pill (999px), min-height 48px, padding 12px 24px; big variant 60px tall, 16px 32px, 1.125rem.
- **Default:** bone fill with ink text; hover goes pure white.
- **Primary:** lavender fill with ink text; hover lilac. The single forward action on a screen (Crear sala, Empezar, Siguiente, Entrar, Jugar otra vez).
- **Outline:** transparent with bone text and a white-28% border; hover adds a white-6% wash. Inside a pastel card it flips to ink text and ink-35% border.
- **States:** press scales to 0.97 over 0.15s on the out-expo curve; disabled drops to 38% opacity with no press. Focus is the global 2px lavender outline at 3px offset.
- **Content:** label then a trailing arrow icon for forward moves; a leading icon for "again" and "home".

### Pills
- **Style:** hairline border, bone text, sans 500 at 0.9rem, 7px 14px. Counters inside are serif numerals ("Ronda 2/5", "Sala 7700").
- **Level pill:** borderless, ink text, sans 600, filled by intensity: pistachio for Suave, lavender for Medio, rose for Picante. Appears in the host top bar during play and in the phone lobby.

### Segmented Track
The lobby's settings control. A charcoal-raised pill trough with 4px padding holding transparent pill options in ash; hover lifts the text to bone; the selected option is a bone pill with ink text. Rounds options are serif numerals. Intensity options are sans semibold and the selected one takes its level color (Suave pistachio, Medio lavender, Picante rose) instead of bone; a muted hint to the right describes the chosen level. Options use `aria-pressed`.

### Cards / Containers
- **Corner Style:** 24px.
- **Background:** charcoal card; pastel variants (lavender, pistachio) switch text to ink and muted text to ink at 66%.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** none.
- **Internal Padding:** clamp(18px, 3vw, 28px).

### Inputs / Fields
- **Style:** charcoal-raised fill, hairline border, 16px radius, 56px tall, 14px 18px, sans 500 at 1.1rem; placeholder in ash; caret lavender.
- **Code field:** serif light at 2.4rem, centered, +0.3em tracking, left padding compensated for the tracking.
- **Focus:** border turns lavender (no outline).
- **Error:** rose text, sans 500 at 0.95rem, with reserved line height so the layout does not jump.

### Navigation
A top bar, not a nav: the brandmark (lavender sparkle plus "juegos six seven" in sans 600; on the phone, the player's name) on the left, status pills on the right. It spaces itself from content by clamp(20px, 4vw, 40px).

### Player Tags and Avatars
Charcoal-raised pills (5px 14px 5px 5px) with a 30px circular avatar in the player's identity pastel showing the ink initial in sans 700. They enter with a rise-and-settle; disconnected players fade to 40%; players who have voted show a pistachio check.

### Vote Options (phone)
Full-width 68px charcoal rows at 20px radius: 42px avatar, name in sans 500 at 1.1rem, "(tú)" in ash, trailing chevron in ash. Hover steps to charcoal raised. After voting, a 56px pistachio tick circle replaces the list.

### Results Rows
Charcoal rows at 20px radius: avatar, name (sans 600), serif count, and a 4px pill bar below filled in the player's color, growing from the left over 1s. The outright leader (never on a tie) becomes a lavender row with ink text, an inverted ink avatar, ink bar, a larger count, and a crown line "El más votado". Rows stagger in 80ms apart.

### Timer
Serif light countdown beside "segundos", over a 6px lavender bar that shrinks from the left. Under six seconds both turn rose.

### Challenge Wheel
A conic-gradient disc of identity pastels with ink labels, a 10px charcoal rim, the wheel lift shadow, a bone triangular pointer at the top and a ground-colored hub dot holding the lavender sparkle. It spins for 5s on a long-tail curve (`cubic-bezier(0.12, 0.7, 0.1, 1)`), then the challenge card reveals: a pistachio card with "Reto para" in sans and the name in serif light, the dare in serif 400, rising out of a 6px blur. While spinning, the card is charcoal with ash "Girando..." dots.

### Podium
Three pastel steps (lavender first place, sky second, peach third) with ink text, rising from 40% below in reverse order (third, second, first). Each carries an SVG medal: a pastel disc and two-tone ribbon outlined in 1.5px ink with a serif place numeral. Places four onward list below as charcoal rows with a serif ash place number. On the TV the remaining places wrap into a centered row.

### Celebration
Confetti (canvas-confetti, pastel colors only, star shapes in the ambient phase), an 8s barrage then a quieter loop, plus scattered four-point sparkles in the pastels that pop, rotate and drift up. Results fire a single burst for an outright leader; the wheel reveal fires a burst and 16 sparkles. All of it is disabled under reduced motion.

## Do's and Don'ts

### Do:
- **Do** put ink (`#151515`) text on every pastel fill, and ink at 66% for secondary text on pastel.
- **Do** write headings as a sans semibold phrase followed by a serif light phrase in lavender or pistachio.
- **Do** set every score, count, code and countdown in Source Serif 4 light with tabular lining figures.
- **Do** make every control a full pill, and give each screen exactly one lavender primary action.
- **Do** separate surfaces by tone (ground, card, raised) before reaching for anything else.
- **Do** give each player one identity pastel from the fixed cycle and reuse it on every surface.
- **Do** use the out-expo curve (`cubic-bezier(0.16, 1, 0.3, 1)`) for entrances and presses, and gate every loop and celebration behind reduced motion.
- **Do** scale up for the TV through the root font size, not by restyling components.

### Don't:
- **Don't** use neon, saturated or glowing color; the pastels are the only chroma.
- **Don't** put emoji in the chrome; use the line icon set or the four-point sparkle.
- **Don't** shadow cards, rows or buttons; shadows belong to the wheel and its pointer.
- **Don't** use a pastel fill without a meaning behind it.
- **Don't** set body copy or small labels in the serif; the serif is for heading second lines, numerals and the dare text.
- **Don't** show white or bone text on a pastel fill.
