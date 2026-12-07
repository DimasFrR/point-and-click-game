// The Last Light — entry point. Owns the canvas, the loop, the screen state
// (title / play / help / win) and the wiring between input, game logic,
// audio and renderer. With ?shot=<name> in the URL it stages that screenshot
// scene and freezes it: the frame is what real play looks like, rendered
// without stepping the simulation further.

import { ITEMS, SCENE_H, VIEW, createState, visibleHotspots } from './world.js';
import {
  advanceDialog, clearSave, clickHotspot, clickInventory,
  closeCode, examine, hasSave, loadSave, pressCodeDigit, say, step,
} from './game.js';
import {
  DIALOG_BAR, HUD_BUTTONS, INV_BAR, draw, hitCodePanel, hitHud,
  hitInventory, hitTitle, hitWin, inventorySlotRect,
} from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

let state = createState();
state.saveExists = hasSave();
const audio = createAudio();
let helpFrom = 'play';
let hover = { x: -1, y: -1 };

const frozen = !!shotName;
if (shotName) {
  stageShot(shotName, state);
  state.time = 1.0;
}

function startNew() {
  clearSave();
  state = createState();
  state.saveExists = false;
  state.screen = 'play';
  say(state, 'Dusk on Pulau Senja. The keeper is gone, the lamp is dark — and the storm is coming. Find a way inside.');
  audio.unlock();
}

function continueGame() {
  const loaded = loadSave();
  if (loaded) {
    state = loaded;
    state.saveExists = true;
    state.screen = 'play';
    say(state, 'Back to the lighthouse. The lamp is still dark.');
  } else {
    startNew();
  }
  audio.unlock();
}

function toggleMute() {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
}

function openHelp(from) {
  helpFrom = from;
  state.screen = 'help';
}

function closeHelp() {
  state.screen = helpFrom === 'title' ? 'title' : 'play';
}

function hotspotAt(x, y) {
  const spots = visibleHotspots(state);
  for (let i = spots.length - 1; i >= 0; i -= 1) {
    const h = spots[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id;
  }
  return null;
}

function handleClick(x, y) {
  audio.unlock();
  if (state.screen === 'title') {
    const btn = hitTitle(x, y, state);
    if (btn === 'start') { audio.click(); startNew(); }
    else if (btn === 'continue') { audio.click(); continueGame(); }
    else if (btn === 'howto') { audio.click(); openHelp('title'); }
    return;
  }
  if (state.screen === 'win') {
    if (hitWin(x, y) === 'again') { audio.click(); startNew(); }
    return;
  }
  if (state.screen === 'help') {
    audio.click();
    closeHelp();
    return;
  }
  // play screen
  if (state.code) {
    const key = hitCodePanel(x, y, state);
    if (key === 'x') { closeCode(state); audio.click(); }
    else if (key === 'C') { state.code.digits = ''; audio.click(); }
    else if (key) pressCodeDigit(state, key, audio);
    return;
  }
  const hud = hitHud(x, y);
  if (hud) {
    if (hud === 'mute') toggleMute();
    else if (hud === 'hotspots') { state.showHotspots = !state.showHotspots; audio.click(); }
    else if (hud === 'verb') { state.verb = state.verb === 'use' ? 'look' : 'use'; audio.click(); }
    else if (hud === 'help') openHelp('play');
    return;
  }
  if (state.dialog) {
    advanceDialog(state, audio);
    return;
  }
  if (y >= INV_BAR.y) {
    const slot = hitInventory(x, y, state);
    if (slot >= 0) clickInventory(state, slot, audio);
    else state.selected = null;
    return;
  }
  if (y >= DIALOG_BAR.y) return; // narration bar: nothing to click
  const id = hotspotAt(x, y);
  if (!id) {
    // Clicked empty floor: walk there.
    state.selected = null;
    state.pending = null;
    state.player.targetX = Math.max(70, Math.min(1210, x));
    audio.click();
    return;
  }
  if (state.verb === 'look') { examine(state, id); audio.click(); return; }
  clickHotspot(state, id, audio);
}

function handleRightClick(x, y) {
  audio.unlock();
  if (state.screen !== 'play' || state.dialog || state.code) return;
  if (y >= INV_BAR.y) {
    const slot = hitInventory(x, y, state);
    if (slot >= 0) {
      const id = state.inv[slot];
      say(state, `${ITEMS[id].name} — ${ITEMS[id].desc}`);
    }
    return;
  }
  if (y >= DIALOG_BAR.y) return;
  const id = hotspotAt(x, y);
  if (id) { examine(state, id); audio.click(); }
}

function handleKey(kind) {
  if (kind === 'mute') { toggleMute(); return; }
  if (kind === 'hotspots') { if (state.screen === 'play') state.showHotspots = !state.showHotspots; return; }
  if (kind === 'verb') { if (state.screen === 'play') state.verb = state.verb === 'use' ? 'look' : 'use'; return; }
  if (kind === 'help') {
    if (state.screen === 'play') openHelp('play');
    else if (state.screen === 'help') closeHelp();
    return;
  }
  if (kind === 'escape') {
    if (state.code) closeCode(state);
    else if (state.screen === 'help') closeHelp();
    else if (state.screen === 'play') state.selected = null;
  }
}

createInput(canvas, {
  onHover: (x, y) => { hover = { x, y }; },
  onPress: () => audio.unlock(),
  onClick: handleClick,
  onRightClick: handleRightClick,
  onKey: handleKey,
});

// Debug / test API: the Playwright test drives the real game through this.
window.__game = {
  get state() { return state; },
  get ready() { return true; },
  hotspots: () => visibleHotspots(state).map((h) => ({ ...h })),
  invSlots: () => state.inv.map((id, i) => ({ id, ...inventorySlotRect(i) })),
  hudButtons: () => HUD_BUTTONS.map((b) => ({ ...b })),
  clickAt: (x, y) => handleClick(x, y),
  rightClickAt: (x, y) => handleRightClick(x, y),
  startNew,
  continueGame,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    state.time += dt;
    if (state.screen === 'play') step(state, dt, audio);
  }
  draw(state, ctx, hover);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
