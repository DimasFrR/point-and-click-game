// Screenshot scenes behind ?shot=title|dock|study|win.
// Each one sets the state directly (deterministic staging, no randomness),
// then main.js freezes it: the frame is what real play looks like.

import { createState } from './world.js';
import { addItem } from './game.js';

function progressedState() {
  const s = createState();
  s.screen = 'play';
  s.flags.keyTaken = true;
  s.flags.doorUnlocked = true;
  s.solved.push('doorUnlocked');
  s.score += 100;
  return s;
}

/** Set `state` to the named scene. Returns the screen to show. */
export function stageShot(name, state) {
  if (name === 'dock') {
    state.screen = 'play';
    state.room = 'dock';
    state.player.x = 520;
    state.message = 'The keeper has vanished and the lamp is dark. Old Bimo waits by his nets.';
    return 'play';
  }

  if (name === 'study') {
    const s = progressedState();
    Object.assign(state, s);
    state.room = 'study';
    state.player.x = 420;
    state.flags.drawerOpen = true;
    state.flags.lanternTaken = true;
    state.flags.matchesTaken = true;
    state.flags.logRead = true;
    state.flags.codeKnown = true;
    state.flags.tinTaken = true;
    addItem(state, 'hand_lantern');
    addItem(state, 'matches');
    addItem(state, 'tobacco_tin');
    state.message = 'The logbook’s last page: “The chest code is the year the light first shone — 1897.”';
    return 'play';
  }

  if (name === 'win') {
    const s = progressedState();
    Object.assign(state, s);
    state.room = 'lamp';
    state.player.x = 640;
    state.flags.drawerOpen = true;
    state.flags.lanternTaken = true;
    state.flags.matchesTaken = true;
    state.flags.logRead = true;
    state.flags.codeKnown = true;
    state.flags.tinTaken = true;
    state.flags.dryMatches = true;
    state.flags.litLantern = true;
    state.flags.crankGot = true;
    state.flags.gearGot = true;
    state.flags.oilGot = true;
    state.flags.chestOpen = true;
    state.flags.lampOiled = true;
    state.flags.lampLit = true;
    state.flags.gearInstalled = true;
    state.flags.crankAttached = true;
    state.flags.shells = { boat: true, painting: true, barrel: true };
    state.flags.won = true;
    state.solved = ['doorUnlocked', 'litLantern', 'chestOpen', 'crankGot', 'lampOiled', 'won'];
    state.score = 675;
    addItem(state, 'lit_lantern');
    addItem(state, 'dry_matches');
    addItem(state, 'brass_shell');
    addItem(state, 'brass_shell');
    addItem(state, 'brass_shell');
    state.screen = 'win';
    return 'win';
  }

  // 'title' (and anything else): fresh title screen.
  state.screen = 'title';
  return 'title';
}
