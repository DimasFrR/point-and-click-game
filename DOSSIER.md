# Dossier — The Last Light (make.fun best-point-and-click-game-20261206-2000)

## The game

**The Last Light** — an original point-and-click adventure. Mara, apprentice
keeper of the Pulau Senja lighthouse, arrives at dusk to find the keeper
gone and the lamp dark. Ships are steering by a light that is not burning.
Relight the great lamp before the storm.

## What it contains

- **5 explorable rooms**, each drawn in code (canvas 2D, no external
  images): the dock (sea, rowboat, fisherman, lighthouse), the lighthouse
  ground floor (stove with live embers, cellar hatch, coat hook), the
  keeper's study (desk, logbook, painting, bookshelf, round storm window),
  the lamp room (the great lamp, clockwork mechanism, rain-streaked
  window), and the cellar (shelf, iron-bound chest, barrel — lit only by
  the player's lantern).
- **Inventory (10 items)** with select → use-on-hotspot, and a real
  combine: dry matches + hand lantern = lit lantern.
- **6 chained puzzles** (100 points each):
  1. Brass key under the doormat → unlock the lighthouse door.
  2. Dry the damp matches on the stove embers, combine with the hand
     lantern → lit lantern (the cellar is pitch dark without it).
  3. Read the keeper's logbook → chest code **1897** (the year the light
     first shone) → brass gear from the iron-bound chest.
  4. Trade Bimo's tobacco tin (found in the study) with Old Bimo → the
     crank handle.
  5. Oil the great lamp with the oil can from the cellar shelf.
  6. Install the gear, attach the crank, light the lamp with dry matches,
     pull the crank → the light burns again (win screen).
- **3 hidden brass shells** (+25 each) — rowboat, behind the painting,
  inside the barrel. Perfect score: **675**.
- **NPC dialogue**: Old Bimo — 4 dialogue states (first meeting with the
  doormat hint, the trade, after the trade, no-tin refusal).
- **Point-and-click controls**: click to walk + smart-interact, right-click
  or LOOK mode to examine, inventory select/use/combine, hotspot hints
  (hover tooltip + Space highlights all), autosave to localStorage with
  Continue on the title screen, mute (M), help (H).
- **Sound**: WebAudio synth — clicks, pickups, page turns, success
  arpeggios, win fanfare, and a quiet looping sea wash. Mutable.
- **Deterministic**: no randomness affects gameplay; `?shot=` scenes stage
  title / dock / study / win identically every run.

## Controls

Left-click: walk + interact · Right-click: examine · Inventory: click an
item to select it, click a hotspot to use it, click a second item to
combine · Space: show hotspots · M: mute · H: help · Esc: close panels.

## Verification (7 Dec 2026, Playwright + headless Chromium)

- `test/playwright-test.mjs` played the **full puzzle chain end-to-end
  with real mouse clicks** (title → key → door → study → lantern → Bimo
  trade → cellar → chest code 1897 → oil → lamp room → relight → win):
  **42/42 checks passed**.
- Final state after the playthrough: screen `win`, score **675/675**,
  puzzles **6/6**, shells **3/3**.
- **0 console errors, 0 page errors, 0 failed requests, 0 external
  network requests** (40 requests, all local).
- `?shot=title|dock|study|win` all stage correctly.
- Bugs found and fixed during verification:
  - Combining matches into the lantern consumed the matchbox, leaving
    nothing to light the great lamp — the box now stays in the pack.
  - The lighthouse door was drawn before the dock planks and hidden by
    them — redrawn after the planks.
  - The hovered hotspot's label was drawn twice — now only the cursor
    tooltip shows on hover (the label above appears with Space).
  - The win-screen "Play again" button overlapped the rank line — spacing
    fixed and a dark pill added behind the score lines.
- Screenshots visually checked (4): title, dock, study, win.
- `main.ts` run twice: byte-identical `dossier.json` (see `out/`).
- Kit check: no kit was downloaded for this bounty (build-only task);
  `makefun check` is the parent's step at submit time.

## Files

- `game/index.html`, `game/src/{main,world,game,render,audio,input,shots}.js`
- `screenshots/1-title.jpg`, `2-dock.jpg`, `3-study.jpg`, `4-win.jpg`
- `main.ts`, `vendor/makefun-game.ts`, `serve.ts`, `shots.json`
- `test/playwright-test.mjs`
- `.makefun/owner.json` — wallet `DZPGiPLGba6y122cHV93GMDQuoMWScFHYpVFAnKA3fd1`

## Status

BUILD COMPLETE, NOT submitted. Remaining: user creates GitHub repo
`DimasFrR/point-and-click-game`; parent bundles transcripts, runs
`makefun check`, submits before **R2 cutoff Mon 7 Dec 2026 15:00 WIB**
(R3 21:00 WIB fallback; final deadline Tue 8 Dec 03:00 WIB).
