// The Last Light — game logic: movement, interaction, puzzles, dialogue.
// Pure state transitions; the audio object is passed in for feedback sounds.

import {
  BIMO_LINES, CHEST_CODE, ITEMS, PUZZLES, SAVE_KEY,
  createState, deserialize, serialize, visibleHotspots,
} from './world.js';

export function hasItem(state, id) {
  return state.inv.includes(id);
}

export function addItem(state, id) {
  state.inv.push(id);
}

export function removeItem(state, id) {
  const i = state.inv.indexOf(id);
  if (i >= 0) state.inv.splice(i, 1);
}

export function shellCount(state) {
  return state.inv.filter((i) => i === 'brass_shell').length;
}

export function solvePuzzle(state, id, audio) {
  if (state.solved.includes(id)) return;
  state.solved.push(id);
  state.score += 100;
  if (audio) audio.success();
}

export function say(state, text) {
  state.message = text;
  state.dialog = null;
}

export function talk(state, lines) {
  state.dialog = { lines, i: 0 };
  state.message = '';
}

export function dialogLine(state) {
  if (!state.dialog) return null;
  return state.dialog.lines[state.dialog.i];
}

/** Advance dialogue; returns true while dialogue is still open. */
export function advanceDialog(state, audio) {
  if (!state.dialog) return false;
  if (audio) audio.click();
  state.dialog.i += 1;
  if (state.dialog.i >= state.dialog.lines.length) {
    state.dialog = null;
    return false;
  }
  return true;
}

export function saveGame(state) {
  try { localStorage.setItem(SAVE_KEY, serialize(state)); } catch { /* private mode */ }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return deserialize(raw);
  } catch { return null; }
}

export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

/** Per-frame movement: walk toward targetX, then run the pending action. */
export function step(state, dt, audio) {
  const p = state.player;
  if (p.targetX !== null) {
    const dx = p.targetX - p.x;
    const speed = 300;
    const move = speed * dt;
    p.walking = true;
    p.facing = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) <= move) {
      p.x = p.targetX;
      p.targetX = null;
      p.walking = false;
      const pending = state.pending;
      state.pending = null;
      if (pending) runPending(state, pending, audio);
    } else {
      p.x += Math.sign(dx) * move;
      p.bob += dt * 14;
    }
  } else {
    p.walking = false;
  }
}

function runPending(state, pending, audio) {
  if (pending.kind === 'goto') {
    changeRoom(state, pending.room, audio);
  } else if (pending.kind === 'hotspot') {
    executeHotspot(state, pending.id, audio);
  } else if (pending.kind === 'use') {
    useItemOn(state, pending.item, pending.hotspot, audio);
  }
}

/** Click a hotspot: walk to it first, then interact (or use selected item). */
export function clickHotspot(state, id, audio) {
  if (state.screen !== 'play' || state.code) return;
  const hs = visibleHotspots(state).find((h) => h.id === id);
  if (!hs) return;
  const tx = Math.max(70, Math.min(1210, hs.x + hs.w / 2));
  if (state.selected) {
    // Using an item: walk over, then apply it.
    state.pending = { kind: 'use', item: state.selected, hotspot: id };
    state.player.targetX = Math.abs(state.player.x - tx) < 30 ? null : tx;
    if (state.player.targetX === null) {
      state.pending = null;
      useItemOn(state, state.selected, id, audio);
    }
    return;
  }
  if (Math.abs(state.player.x - tx) < 30) {
    executeHotspot(state, id, audio);
    return;
  }
  state.pending = { kind: 'hotspot', id };
  state.player.targetX = tx;
}

export function changeRoom(state, room, audio) {
  state.room = room;
  state.selected = null;
  state.code = null;
  state.player.targetX = null;
  state.pending = null;
  // Arrive near the matching entrance.
  const entries = { dock: 1080, ground: 90, study: 90, lamp: 1150, cellar: 1150 };
  state.player.x = entries[room] ?? 640;
  if (audio) audio.door();
  saveGame(state);
}

export function goToRoom(state, room, audio) {
  // Walk to the exit hotspot, then change room — handled by clickHotspot
  // pending 'goto'; this is the direct (already-arrived) path.
  changeRoom(state, room, audio);
}

/** The default (no-item) interaction with a hotspot. */
export function executeHotspot(state, id, audio) {
  const f = state.flags;
  const room = state.room;
  const done = (text) => say(state, text);

  // ---- exits ----
  if (id === 'door') {
    if (!f.doorUnlocked) { done('Locked. The keeper’s key must be around here somewhere.'); if (audio) audio.error(); return; }
    changeRoom(state, 'ground', audio);
    say(state, 'Inside at last. The stove still holds embers — and the stairs climb up to the study.');
    return;
  }
  if (id === 'exitDoor') { changeRoom(state, 'dock', audio); return; }
  if (id === 'stairsUp' && room === 'ground') { changeRoom(state, 'study', audio); say(state, 'The study. The keeper’s desk, his books — and the smell of old tobacco.'); return; }
  if (id === 'stairsUp' && room === 'study') { changeRoom(state, 'lamp', audio); say(state, 'The lamp room. The great lamp stands dark and cold.'); return; }
  if (id === 'stairsDown' && room === 'study') { changeRoom(state, 'ground', audio); return; }
  if (id === 'stairsDown' && room === 'lamp') { changeRoom(state, 'study', audio); return; }
  if (id === 'hatch') {
    if (!f.litLantern) { done('Pitch black down there. I need a light before I climb down.'); if (audio) audio.error(); return; }
    changeRoom(state, 'cellar', audio);
    say(state, 'The lantern light pushes back the dark. Shelves, a barrel — and an iron-bound chest.');
    return;
  }
  if (id === 'hatchUp') { changeRoom(state, 'ground', audio); return; }

  // ---- dock ----
  if (id === 'doormat') {
    if (!f.keyTaken) {
      f.keyTaken = true;
      addItem(state, 'brass_key');
      if (audio) audio.pickup();
      say(state, 'Under the mat — the brass key! The keeper never did change his hiding spot.');
      saveGame(state);
    }
    return;
  }
  if (id === 'boat') {
    if (!f.shells.boat) {
      f.shells.boat = true;
      addItem(state, 'brass_shell');
      state.score += 25;
      if (audio) audio.pickup();
      say(state, 'Tucked under the rowboat seat: a polished brass shell. The keeper collected these. (+25)');
      saveGame(state);
    } else say(state, 'My old rowboat. It brought me here — it will take me home when the light burns again.');
    return;
  }
  if (id === 'bimo') {
    if (!f.crankGot && hasItem(state, 'tobacco_tin')) {
      removeItem(state, 'tobacco_tin');
      f.crankGot = true;
      addItem(state, 'crank_handle');
      solvePuzzle(state, 'crankGot', audio);
      talk(state, BIMO_LINES.trade);
      saveGame(state);
    } else if (!f.crankGot) {
      talk(state, hasItem(state, 'tobacco_tin') ? BIMO_LINES.trade : BIMO_LINES.first);
    } else {
      talk(state, BIMO_LINES.after);
    }
    return;
  }
  if (id === 'lampPost') { say(state, 'The dock lantern is dark too. Everything on this island waits for the light.'); return; }
  if (id === 'sign') { say(state, 'The sign reads: “PULAU SENJA LIGHTHOUSE — keepers only. Mind the reef.”'); return; }
  if (id === 'sea') { say(state, 'The sea is rising. Somewhere out there, ships are steering by a light that is not burning.'); return; }

  // ---- ground floor ----
  if (id === 'stove') {
    if (hasItem(state, 'matches')) {
      removeItem(state, 'matches');
      addItem(state, 'dry_matches');
      f.dryMatches = true;
      if (audio) audio.success();
      say(state, 'I lay the damp matches on the warm stove. Steam curls up — dry matches at last.');
      saveGame(state);
    } else if (hasItem(state, 'dry_matches') || hasItem(state, 'lit_lantern')) {
      say(state, 'The stove embers still glow. The keeper left in a hurry — or not long ago.');
    } else {
      say(state, 'The iron stove holds warm embers. Something damp could dry here.');
    }
    return;
  }
  if (id === 'coat') { say(state, 'The keeper’s oilskin coat. Empty pockets — he took everything when he left. Or was taken.'); return; }
  if (id === 'rug') { say(state, 'A worn rug. Nothing under it but dust and floorboards.'); return; }

  // ---- study ----
  if (id === 'drawer') {
    if (!f.drawerOpen) {
      f.drawerOpen = true;
      f.lanternTaken = true;
      f.matchesTaken = true;
      addItem(state, 'hand_lantern');
      addItem(state, 'matches');
      if (audio) audio.pickup();
      say(state, 'In the drawer: a hand lantern — and a box of matches, damp from the sea air.');
      saveGame(state);
    }
    return;
  }
  if (id === 'logbook') {
    if (!f.logRead) {
      f.logRead = true;
      f.codeKnown = true;
      if (audio) audio.page();
      say(state, 'The logbook’s last page: “The chest code is the year the light first shone — 1897. Guard it well.”');
      saveGame(state);
    } else {
      say(state, '“The chest code is the year the light first shone — 1897.” I have it memorised now.');
    }
    return;
  }
  if (id === 'tin') {
    if (!f.tinTaken) {
      f.tinTaken = true;
      addItem(state, 'tobacco_tin');
      if (audio) audio.pickup();
      say(state, 'Bimo’s tobacco tin, forgotten on the desk. He would trade dearly for this.');
      saveGame(state);
    }
    return;
  }
  if (id === 'painting') {
    if (!f.shells.painting) {
      f.shells.painting = true;
      addItem(state, 'brass_shell');
      state.score += 25;
      if (audio) audio.pickup();
      say(state, 'Behind the painting — a brass shell, hidden like a secret. The keeper collected these. (+25)');
      saveGame(state);
    } else say(state, 'A painting of the lighthouse in better days, its beam sweeping a calm sea.');
    return;
  }
  if (id === 'bookshelf') { say(state, 'Logbooks, tide tables, a novel with a broken spine. The keeper read the same pages for thirty years.'); return; }

  // ---- lamp room ----
  if (id === 'lamp') {
    if (f.lampLit) { say(state, 'The great lamp burns bright. Its beam will sweep the sea all night.'); return; }
    if (!f.lampOiled) { say(state, 'The great lamp is dry as bone. It needs oil before it can burn.'); return; }
    say(state, 'The lamp is oiled and ready. It only needs a flame.');
    return;
  }
  if (id === 'mechanism') {
    if (f.won) { say(state, 'The clockwork turns, steady as a heartbeat. The light lives again.'); return; }
    if (!f.gearInstalled) { say(state, 'The clockwork mechanism is jammed — a gear is missing from its heart.'); return; }
    if (!f.crankAttached) { say(state, 'The gear is in place, but there is no crank handle to turn it.'); return; }
    if (!f.lampLit) { say(state, 'The mechanism is ready, but the lamp is still dark. Light it first.'); return; }
    // Everything ready: pull the crank — win!
    f.won = true;
    solvePuzzle(state, 'won', audio);
    if (audio) audio.win();
    clearSave();
    state.screen = 'win';
    saveGame(state);
    return;
  }
  if (id === 'window') { say(state, 'Through the storm glass: black water, white reef, and the dark shape of ships waiting for a light.'); return; }

  // ---- cellar ----
  if (id === 'chest') {
    if (f.chestOpen) { say(state, 'The chest stands open and empty. The gear is already in my pack.'); return; }
    if (!f.codeKnown) { say(state, 'An iron-bound chest with a four-digit lock. The code must be written down somewhere.'); return; }
    state.code = { digits: '' };
    say(state, 'The lock waits for four digits.');
    return;
  }
  if (id === 'shelf') {
    if (!f.oilGot) {
      f.oilGot = true;
      addItem(state, 'oil_can');
      if (audio) audio.pickup();
      say(state, 'On the shelf: a can of lamp oil, still half full. Just what the great lamp needs.');
      saveGame(state);
    } else say(state, 'Empty jars and cobwebs. The oil is already in my pack.');
    return;
  }
  if (id === 'barrel') {
    if (!f.shells.barrel) {
      f.shells.barrel = true;
      addItem(state, 'brass_shell');
      state.score += 25;
      if (audio) audio.pickup();
      say(state, 'Inside the barrel, wrapped in sailcloth: another brass shell. Three in all, perhaps. (+25)');
      saveGame(state);
    } else say(state, 'An old barrel of rainwater. Nothing left to find here.');
    return;
  }
}

/** Use an inventory item on a hotspot. */
export function useItemOn(state, item, hotspot, audio) {
  const f = state.flags;
  state.selected = null;
  const fail = (text) => { say(state, text); if (audio) audio.error(); };

  if (item === 'brass_key' && hotspot === 'door') {
    if (!f.doorUnlocked) {
      f.doorUnlocked = true;
      solvePuzzle(state, 'doorUnlocked', audio);
      say(state, 'The key turns with a heavy clunk. The lighthouse door is open.');
      saveGame(state);
    }
    return;
  }
  if (item === 'tobacco_tin' && hotspot === 'bimo') {
    executeHotspot(state, 'bimo', audio);
    return;
  }
  if (item === 'matches' && hotspot === 'stove') { executeHotspot(state, 'stove', audio); return; }
  if (item === 'lit_lantern' && hotspot === 'hatch') { executeHotspot(state, 'hatch', audio); return; }
  if (item === 'brass_gear' && hotspot === 'mechanism') {
    if (!f.gearInstalled) {
      f.gearInstalled = true;
      removeItem(state, 'brass_gear');
      if (audio) audio.success();
      say(state, 'The brass gear slots into the clockwork with a satisfying click.');
      saveGame(state);
    }
    return;
  }
  if (item === 'crank_handle' && hotspot === 'mechanism') {
    if (!f.gearInstalled) { fail('The mechanism is missing its gear — the crank has nothing to turn yet.'); return; }
    if (!f.crankAttached) {
      f.crankAttached = true;
      removeItem(state, 'crank_handle');
      if (audio) audio.success();
      say(state, 'The crank handle locks onto the mechanism. One good pull will set it turning.');
      saveGame(state);
    }
    return;
  }
  if (item === 'oil_can' && hotspot === 'lamp') {
    if (!f.lampOiled) {
      f.lampOiled = true;
      removeItem(state, 'oil_can');
      solvePuzzle(state, 'lampOiled', audio);
      say(state, 'Oil glugs into the lamp’s reservoir. It is ready for a flame.');
      saveGame(state);
    }
    return;
  }
  if (item === 'dry_matches' && hotspot === 'lamp') {
    if (!f.lampOiled) { fail('The lamp is dry — oil it before striking a match.'); return; }
    if (!f.lampLit) {
      f.lampLit = true;
      if (audio) audio.success();
      say(state, 'The match flares — and the great lamp catches, gold and roaring. Now turn the crank!');
      saveGame(state);
    }
    return;
  }
  // Generic fallbacks
  if (item === 'dry_matches' && hotspot === 'stove') { say(state, 'The matches are already dry.'); return; }
  if (item === 'hand_lantern') { say(state, 'The lantern needs a flame first. Try lighting it with dry matches.'); return; }
  fail(`That does nothing here.`);
}

/** Combine two inventory items (click one, then the other). */
export function combineItems(state, a, b, audio) {
  state.selected = null;
  const pair = [a, b].sort().join('+');
  if (pair === 'dry_matches+hand_lantern') {
    // Lighting the lantern uses one match; the box stays in the pack,
    // so the player can still light the great lamp later.
    removeItem(state, 'hand_lantern');
    addItem(state, 'lit_lantern');
    state.flags.litLantern = true;
    solvePuzzle(state, 'litLantern', audio);
    say(state, 'The match flares and the lantern catches — a warm, steady light. Now the cellar holds no fear.');
    saveGame(state);
    return;
  }
  if (pair === 'dry_matches+matches' || pair === 'lit_lantern+matches') {
    say(state, 'The matches are already dry.');
    return;
  }
  say(state, 'Those two do not go together.');
  if (audio) audio.error();
}

/** Click an inventory slot (by index). Handles select / deselect / combine. */
export function clickInventory(state, index, audio) {
  if (state.screen !== 'play' || state.code) return;
  const item = state.inv[index];
  if (!item) return;
  if (audio) audio.click();
  if (state.selected === item) { state.selected = null; return; }
  if (state.selected) { combineItems(state, state.selected, item, audio); return; }
  state.selected = item;
  say(state, `${ITEMS[item].name} — ${ITEMS[item].desc}`);
}

/** Chest code panel: press a digit. */
export function pressCodeDigit(state, d, audio) {
  if (!state.code) return;
  if (audio) audio.click();
  state.code.digits += d;
  if (state.code.digits.length >= 4) {
    if (state.code.digits === CHEST_CODE) {
      state.code = null;
      state.flags.chestOpen = true;
      state.flags.gearGot = true;
      addItem(state, 'brass_gear');
      solvePuzzle(state, 'chestOpen', audio);
      say(state, 'Click! The chest swings open — inside, wrapped in oilcloth, a bright brass gear.');
      saveGame(state);
    } else {
      state.code.digits = '';
      if (audio) audio.error();
      say(state, 'Wrong code. The lock rattles and holds. The year the light first shone... what was it?');
    }
  }
}

export function closeCode(state) {
  state.code = null;
}

/** Examine a hotspot (look verb / right-click). */
export function examine(state, id) {
  const f = state.flags;
  const looks = {
    boat: 'A sturdy rowboat, salt-stained. Something glints under the seat.',
    doormat: f.keyTaken ? 'A frayed doormat. The key is already in my pack.' : 'A frayed doormat, curled at the corners. Something hard lies beneath it.',
    door: f.doorUnlocked ? 'The lighthouse door, unlocked and waiting.' : 'A heavy oak door with a brass lock. Locked tight.',
    bimo: 'Old Bimo, mending his nets. He has fished this reef for fifty years and knows every secret on the island.',
    lampPost: 'A rusted lantern post. Its glass is cracked; the flame inside died long ago.',
    sign: '“PULAU SENJA LIGHTHOUSE — keepers only. Mind the reef.”',
    sea: 'Black water under a bruised sky. The storm is coming, and ships are out there.',
    stove: 'An iron stove. Its embers still glow faintly — warm enough to dry something damp.',
    coat: 'The keeper’s oilskin coat, hanging by the door. The pockets are empty.',
    rug: 'A worn rug over cold floorboards.',
    hatch: f.litLantern ? 'The cellar hatch. My lantern will light the way down.' : 'The cellar hatch. Darkness yawns below — I need a light.',
    stairsUp: 'Stone stairs, winding up into the dark.',
    stairsDown: 'Stone stairs, winding down.',
    exitDoor: 'The door back out to the dock and the sea air.',
    drawer: f.drawerOpen ? 'An open drawer, empty now.' : 'A desk drawer, slightly ajar.',
    logbook: f.codeKnown ? 'The logbook. The chest code — 1897, the year the light first shone.' : 'The keeper’s logbook, open at the last page he ever wrote.',
    tin: 'A tobacco tin, dented and familiar. Bimo’s, unless I miss my guess.',
    painting: f.shells.painting ? 'A painting of the lighthouse in better days.' : 'A painting of the lighthouse. It hangs a little crooked — as if something were hidden behind it.',
    bookshelf: 'Logbooks, tide tables, a novel with a broken spine.',
    lamp: f.lampLit ? 'The great lamp burns bright, gold and roaring.' : f.lampOiled ? 'The great lamp, oiled and waiting for a flame.' : 'The great lamp — the heart of the lighthouse. Dry as bone.',
    mechanism: !f.gearInstalled ? 'The clockwork mechanism. A gear is missing from its heart; the teeth gape empty.' : !f.crankAttached ? 'The gear is in place, but the crank handle is missing.' : !f.lampLit ? 'The mechanism is ready — but the lamp is dark.' : 'The mechanism is ready. One pull of the crank and the light will turn.',
    window: 'A round storm window. Rain begins to speckle the glass.',
    chest: f.chestOpen ? 'An open chest, empty now.' : 'An iron-bound chest with a four-digit lock. The keeper’s handwriting is scratched beside it: “the year the light first shone”.',
    shelf: f.oilGot ? 'Dusty jars and cobwebs.' : 'A dusty shelf. A can of lamp oil stands among the jars.',
    barrel: f.shells.barrel ? 'An old barrel of rainwater.' : 'An old barrel. Something wrapped in sailcloth pokes out of the top.',
    hatchUp: 'The hatch back up to the ground floor.',
  };
  say(state, looks[id] || 'Nothing unusual.');
}

export function puzzleCount(state) {
  return state.solved.length;
}

export function puzzleTotal() {
  return PUZZLES.length;
}
