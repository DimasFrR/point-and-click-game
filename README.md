# The Last Light — a point-and-click adventure (make.fun entry)

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/DimasFrR/point-and-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/DimasFrR/point-and-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Build-only entry for **"Make the best point and click game"**
(`best-point-and-click-game-20261206-2000`, $100, 50 paid places).
Deadline Tue 8 Dec 2026 03:00 WIB; blind rounds: R1 Mon 7 Dec 09:00 WIB
(already past at build time), **R2 15:00 WIB**, R3 21:00 WIB.

## The game

Original point-and-click adventure, 100% offline, all art drawn in code,
all sound synthesized with WebAudio. You are **Mara, apprentice keeper of
the Pulau Senja lighthouse**. The keeper has vanished, the lamp is dark,
and the storm is coming — relight the great lamp before dawn.

- **5 rooms**: the dock, the lighthouse ground floor, the keeper's study,
  the lamp room, and the cellar (pitch dark without a lit lantern).
- **Inventory** with 10 items: brass key, tobacco tin, hand lantern,
  matches, crank handle, brass gear, oil can, brass shells — including a
  real **combine** (dry matches + hand lantern = lit lantern).
- **6 chained puzzles**: unlock the door (key under the doormat) → dry the
  damp matches on the stove → light the lantern → open the iron-bound
  chest with the code from the logbook (**1897**, the year the light first
  shone) → trade the tobacco tin with Old Bimo for the crank handle → oil
  the great lamp, install the gear, attach the crank, light the lamp, and
  pull the crank to win.
- **3 hidden brass shells** (+25 score each) for a perfect 675.
- **NPC dialogue**: Old Bimo, the fisherman — hints, the trade, and a
  warning about the cellar.
- **Controls**: left-click to walk + interact, right-click (or LOOK mode)
  to examine, click an item then something else to use it, click two
  inventory items to combine them. Space highlights all hotspots, M mutes,
  H shows help. Progress autosaves to localStorage (Continue on the title
  screen). Score / puzzles / shells in the top bar.

## Layout

- `game/` — the playable game (`index.html` + `src/*.js` ES modules, no
  build step, no network requests).
- `screenshots/` — the 4 verified renders (title, dock, study, win).
- `main.ts` — the hand-in program (copies game/ + screenshots/ to
  /output and writes dossier.json with the vendored make.fun library).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `serve.ts` — tiny static server for local play (`node serve.ts`).
- `shots.json` — the 4 staged `?shot=` scenes.
- `test/playwright-test.mjs` — the full-playthrough verifier.
- `.makefun/owner.json` — payout wallet
  `DZPGiPLGba6y122cHV93GMDQuoMWScFHYpVFAnKA3fd1`.

## Verification (7 Dec 2026)

- Playwright (headless Chromium) played the **entire puzzle chain with
  real mouse clicks**: key → door → study → lantern → trade → cellar →
  chest code 1897 → oil → lamp room → relight → win. **42/42 checks
  passed**: final score 675, all 6 puzzles solved, 3/3 shells, 0 console
  errors, 0 page errors, 0 failed requests, 0 external requests.
- One real bug found and fixed in testing: combining the matches into the
  lantern consumed the matchbox, leaving nothing to light the great lamp
  with — the box now stays in the pack after lighting the lantern.
- Three render bugs found by visually checking the screenshots and fixed:
  the lighthouse door was hidden behind the dock planks, the hover label
  was drawn twice, and the win-screen button overlapped the rank line.
- `main.ts` run twice: byte-identical dossier.json output.

## Status

BUILD COMPLETE, NOT submitted. Parent's steps: user creates the GitHub
repo `DimasFrR/point-and-click-game` (web UI), bundle transcripts,
`makefun check`, submit before the **R2 cutoff Mon 7 Dec 15:00 WIB**.
