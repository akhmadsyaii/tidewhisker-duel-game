# Tidewhisker Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/akhmadsyaii/tidewhisker-duel-game/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/akhmadsyaii/tidewhisker-duel-game/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

Chubby cat captains. One tide table. Best hand wins.

A complete original card duel in the browser: climb a ladder of six cat
captains (the last is Admiral Brinepaw, boss of the tide table), chain
same-suit cards for bonus value, read each captain's telegraphed intent and
counter it — guard the heavy blow, burst the charge to interrupt it, keep
shield up against the Tidal Roar. Win duels to earn stars and draft a reward
card into your growing deck.

## How to play

- Open `game/index.html` in desktop Chrome (works offline, no network), or
  run `node serve.ts --port 8907` and visit the printed address.
- Click a card to play it (or keys 1-8, arrows + Enter). **E** ends your
  turn, **H** help, **P** pause, **M** mute.
- Four suits, told apart by colour and shape: blue circle **Wave**, orange
  triangle **Ember**, green diamond **Leaf**, violet star **Star**. The dark
  orb is the energy cost; the big numeral is the card's value.
- Same suit twice in a turn: +2 value. Three in a row: **Tide Surge** (+4).
  Finisher cards pay +4 per chain link, so play them last.
- Difficulty select (Cozy / Steady / Stormy), ladder progress, stars and
  your drafted deck persist between visits.

## Structure

- `game/src/cards.js` — card catalogue, suits, starter deck, reward pool
- `game/src/opponents.js` — the six captains, their decks, habits, boss
- `game/src/duel.js` — pure duel rules, intent AI, autopilot pilots
- `game/src/art.js` — drawn cats, cards, tide table (no image assets)
- `game/src/render.js` — title/ladder, duel table, win and loss screens
- `game/src/audio.js` — WebAudio synth sound effects, no audio files
- `game/src/main.js` — input, animation events, screenshot staging
- `main.ts` — builds the submission dossier from `game/` + `screenshots/`

Self-test: open `game/index.html?selftest=1` for the autopilot balance
proof (greedy intent-reading pilot vs sloppy random pilot, 8 seeds each).
Screenshot staging: `?shot=cover|ladder|boss|win|loss&seed=7`.

Built for the make.fun competition "Make the best card game"
(`best-card-game-20261218-0000`) on [make.fun](https://make.fun).
MIT licensed.
