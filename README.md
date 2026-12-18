# Brass & Briar — Duel of the Clockwork Conservatory

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zik31795-bot/brass-and-briar/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zik31795-bot/brass-and-briar/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A campaign card dueller set in a glass-and-brass conservatory. Face three AI
gardeners in a ladder — **Pippa the Pruner** (♥34), **Baron Cogvine** (♥47) and
**The Mother Conservator** (♥62) — healing +14 ♥ between duels. Pure static
files: open `game/index.html` in desktop Chrome and play. No network requests,
no images, fonts or audio files; all art is procedural SVG/CSS and all sound is
synthesized with WebAudio.

## How to play

- **Sap energy** refills every round and grows 3 → 7. Cards show their cost in
  the blue droplet; unaffordable cards grey out. Discard a card once per turn
  for +1 Sap.
- **Bloom combo:** playing same-suit cards back-to-back builds Bloom charge
  (+2 damage per charge, max ×5). Switching suit banks Bloom × 25 score.
  *Briar Bloom* cashes your charges for +3 damage each.
- **Telegraphed intent:** your opponent's next play is always face-up — shield,
  weaken, poison or race them before it lands.
- **Four suits, 20 original cards:** ⚙ Gear (strikes, shield, reflect),
  🌿 Briar (poison curses, thorns, weaken), 💧 Rain (healing, draw, Sap surge),
  ☀ Sun (burst damage, blessing, draw). Shield absorbs then halves each round;
  poison ticks at turn start; thorns/reflect punish attackers.
- Draw 2 each round, deck reshuffles from discard. Win all three duels for the
  final score breakdown (damage, shield, healing, cards, best Bloom).

## Controls

| Action | Input |
| --- | --- |
| Play a card | Click · keys `1`–`6` · `←` `→` + `Enter` |
| Discard for +1 Sap | `X`, then click / number |
| End turn | `Space` or the End Turn button |
| Help / Mute / Restart | `H` / `M` / `R` |

## Layout

- `game/index.html` + `game/style.css` — the table, HUD, cards, overlays
- `game/src/cards.js` — 20-card catalogue, decks, the three opponents
- `game/src/art.js` — procedural SVG suit glyphs, card motifs, portraits, backdrop
- `game/src/audio.js` — WebAudio synthesized effects and jingles
- `game/src/game.js` — campaign flow, effects engine, AI, rendering, input
- `main.ts` — make.fun hand-in: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — cover (mid-duel table), title, victory, defeat

Run the hand-in locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`.
Deterministic staging for screenshots: `game/index.html?shot=cover&seed=7`
(also `victory` / `defeat`); with no parameters the game opens on its title screen.

MIT licensed — see `LICENSE`.
