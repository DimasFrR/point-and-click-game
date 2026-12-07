// The Last Light — world data: rooms, hotspots, items, dialogue.
// Pure data + state factory; no DOM, no rendering here.

export const VIEW = { w: 1280, h: 800 };
export const SCENE_H = 640;      // scene area (dialogue bar 640..700, inventory 700..800)
export const FLOOR_Y = 580;      // where the player stands
export const SAVE_KEY = 'lastlight-save-v1';
export const CHEST_CODE = '1897';
export const MAX_SCORE = 675;    // 6 puzzles x 100 + 3 shells x 25

export const PUZZLES = [
  { id: 'doorUnlocked', name: 'Unlock the lighthouse door' },
  { id: 'litLantern', name: 'Light the hand lantern' },
  { id: 'chestOpen', name: 'Open the iron-bound chest' },
  { id: 'crankGot', name: 'Get the crank handle from Bimo' },
  { id: 'lampOiled', name: 'Oil the great lamp' },
  { id: 'won', name: 'Relight the lamp' },
];

export const ITEMS = {
  brass_key:    { name: 'Brass key',      desc: 'A heavy brass key, warm from the sun.' },
  tobacco_tin:  { name: 'Tobacco tin',    desc: 'Bimo’s favourite tobacco. He’d trade a lot for this.' },
  hand_lantern: { name: 'Hand lantern',   desc: 'A sturdy storm lantern. It needs a flame.' },
  matches:      { name: 'Damp matches',   desc: 'A box of matches, damp from the sea air. They need drying.' },
  dry_matches:  { name: 'Dry matches',    desc: 'Dry matches, ready to strike.' },
  lit_lantern:  { name: 'Lit lantern',    desc: 'A lit storm lantern. Its light pushes back the dark.' },
  crank_handle: { name: 'Crank handle',   desc: 'A heavy iron crank handle. It fits the lamp mechanism.' },
  brass_gear:   { name: 'Brass gear',     desc: 'A toothed brass gear, oiled and bright.' },
  oil_can:      { name: 'Oil can',        desc: 'A can of lamp oil, still half full.' },
  brass_shell:  { name: 'Brass shell',    desc: 'A keepsake shell, polished brass. The keeper collected them.' },
};

// Hotspots: rect in canvas coords, label, and which room they belong to.
// `take` marks a hotspot that disappears once its item is taken.
export const HOTSPOTS = {
  dock: [
    { id: 'boat',      x: 60,  y: 430, w: 240, h: 130, label: 'Rowboat' },
    { id: 'bimo',      x: 420, y: 420, w: 110, h: 160, label: 'Old Bimo' },
    { id: 'lampPost',  x: 640, y: 380, w: 60,  h: 200, label: 'Lantern post' },
    { id: 'sign',      x: 760, y: 470, w: 80,  h: 110, label: 'Wooden sign' },
    { id: 'sea',       x: 0,   y: 300, w: 620, h: 120, label: 'The sea' },
    { id: 'doormat',   x: 880, y: 556, w: 130, h: 44,  label: 'Doormat' },
    { id: 'door',      x: 1010, y: 320, w: 170, h: 320, label: 'Lighthouse door' },
  ],
  ground: [
    { id: 'stove',     x: 80,  y: 380, w: 180, h: 200, label: 'Iron stove' },
    { id: 'coat',      x: 320, y: 300, w: 110, h: 180, label: 'Coat hook' },
    { id: 'rug',       x: 450, y: 580, w: 200, h: 40,  label: 'Worn rug' },
    { id: 'hatch',     x: 700, y: 556, w: 200, h: 64,  label: 'Cellar hatch' },
    { id: 'stairsUp',  x: 1080, y: 300, w: 160, h: 280, label: 'Stairs up' },
    { id: 'exitDoor',  x: 20,  y: 300, w: 80,  h: 280, label: 'Door to the dock' },
  ],
  study: [
    { id: 'drawer',    x: 180, y: 420, w: 200, h: 120, label: 'Desk drawer' },
    { id: 'logbook',   x: 390, y: 400, w: 170, h: 120, label: "Keeper's logbook" },
    { id: 'tin',       x: 560, y: 430, w: 80,  h: 50,  label: 'Tobacco tin' },
    { id: 'painting',  x: 700, y: 220, w: 160, h: 160, label: 'Painting' },
    { id: 'bookshelf', x: 900, y: 280, w: 200, h: 280, label: 'Bookshelf' },
    { id: 'stairsDown', x: 40, y: 300, w: 100, h: 280, label: 'Stairs down' },
    { id: 'stairsUp',  x: 1140, y: 300, w: 140, h: 280, label: 'Stairs up' },
  ],
  lamp: [
    { id: 'lamp',       x: 520, y: 180, w: 240, h: 300, label: 'The great lamp' },
    { id: 'mechanism', x: 800, y: 380, w: 200, h: 180, label: 'Clockwork mechanism' },
    { id: 'window',    x: 80,  y: 180, w: 220, h: 220, label: 'Storm window' },
    { id: 'stairsDown', x: 1080, y: 300, w: 160, h: 280, label: 'Stairs down' },
  ],
  cellar: [
    { id: 'shelf',     x: 180, y: 320, w: 200, h: 200, label: 'Dusty shelf' },
    { id: 'chest',     x: 420, y: 400, w: 280, h: 160, label: 'Iron-bound chest' },
    { id: 'barrel',    x: 900, y: 420, w: 180, h: 160, label: 'Old barrel' },
    { id: 'hatchUp',   x: 1120, y: 300, w: 140, h: 280, label: 'Hatch up' },
  ],
};

export const ROOM_NAMES = {
  dock: 'The Dock — Pulau Senja',
  ground: 'Lighthouse — Ground Floor',
  study: "Keeper's Study",
  lamp: 'The Lamp Room',
  cellar: 'The Cellar',
};

// Which hotspots are hidden once a flag is set (taken items, opened things).
export function visibleHotspots(state) {
  const list = HOTSPOTS[state.room] || [];
  return list.filter((h) => {
    if (state.room === 'dock' && h.id === 'doormat' && state.flags.keyTaken) return false;
    if (state.room === 'study' && h.id === 'tin' && state.flags.tinTaken) return false;
    if (state.room === 'study' && h.id === 'drawer' && state.flags.drawerOpen) return false;
    return true;
  });
}

export const BIMO_LINES = {
  first: [
    ['Bimo', 'Mara! You came. The old keeper is gone — vanished three nights ago, and the lamp has been dark ever since.'],
    ['Bimo', 'Ships will wreck on the reef if that light stays dark. The storm is coming tonight.'],
    ['Bimo', 'The lighthouse door is locked. The keeper always kept a spare key close by the door... under something, he said.'],
    ['Mara', 'Under something. Right. I will find it.'],
  ],
  trade: [
    ['Bimo', 'Is that... my tobacco tin? I lost it in the study weeks ago! You found it!'],
    ['Bimo', 'Here — take this crank handle. The keeper left it with me for safekeeping. It fits the lamp mechanism upstairs.'],
    ['Mara', 'Thank you, Bimo. The light will shine again tonight.'],
  ],
  after: [
    ['Bimo', 'The crank is yours now, Mara. Gear, oil and a flame — that is all the old lamp needs.'],
    ['Bimo', 'Mind the cellar. It is pitch black down there. Bring a light, or you will break your neck.'],
  ],
  noTin: [
    ['Bimo', 'No tobacco, no trade, Mara. That is the rule of the dock.'],
  ],
};

export function createState() {
  return {
    screen: 'title', // title | play | win | help
    room: 'dock',
    player: { x: 560, targetX: null, facing: 1, walking: false, bob: 0 },
    inv: [],          // item ids; brass_shell may repeat (count via filter)
    selected: null,   // selected inventory item id
    verb: 'use',      // use | look
    flags: {
      keyTaken: false, doorUnlocked: false, drawerOpen: false,
      lanternTaken: false, matchesTaken: false, tinTaken: false,
      logRead: false, codeKnown: false, dryMatches: false, litLantern: false,
      crankGot: false, gearGot: false, oilGot: false, chestOpen: false,
      lampOiled: false, lampLit: false, gearInstalled: false, crankAttached: false,
      shells: { boat: false, painting: false, barrel: false },
      won: false,
    },
    score: 0,
    solved: [],       // puzzle ids solved, in order
    dialog: null,     // { lines: [[speaker, text]...], i: number }
    message: '',      // one-line narration shown in the dialogue bar
    code: null,       // { digits: '' } while the chest code panel is open
    showHotspots: false,
    muted: false,
    pending: null,    // { kind: 'hotspot'|'goto', id, room } executed on arrival
    time: 0,
    saveExists: false,
  };
}

// Serialize only what a save needs; load restores it onto a fresh state.
export function serialize(state) {
  return JSON.stringify({
    room: state.room, playerX: state.player.x, inv: state.inv,
    flags: state.flags, score: state.score, solved: state.solved,
  });
}

export function deserialize(json) {
  const data = JSON.parse(json);
  const s = createState();
  s.room = data.room;
  s.player.x = data.playerX;
  s.inv = data.inv;
  s.flags = { ...s.flags, ...data.flags };
  s.score = data.score;
  s.solved = data.solved;
  s.screen = 'play';
  return s;
}
