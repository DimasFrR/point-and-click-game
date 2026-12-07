// The Last Light — renderer: every scene drawn in code (canvas 2D).
// Also owns the hit-test geometry main.js needs (HUD buttons, inventory
// slots, code-panel keys, title/win buttons).

import { ITEMS, ROOM_NAMES, SCENE_H, VIEW, visibleHotspots } from './world.js';
import { dialogLine, shellCount } from './game.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_HELP = 'help';

// ---- hit-test geometry (canvas coords) ----
export const HUD_BUTTONS = [
  { id: 'mute', x: 1010, y: 6, w: 44, h: 32 },
  { id: 'hotspots', x: 1062, y: 6, w: 44, h: 32 },
  { id: 'verb', x: 1114, y: 6, w: 76, h: 32 },
  { id: 'help', x: 1198, y: 6, w: 44, h: 32 },
];
export const DIALOG_BAR = { x: 0, y: 640, w: 1280, h: 60 };
export const INV_BAR = { x: 0, y: 700, w: 1280, h: 100 };

export function inventorySlotRect(i) {
  return { x: 20 + i * 84, y: 712, w: 76, h: 76 };
}

export function titleButtons(state) {
  const btns = [];
  let y = 470;
  btns.push({ id: 'start', x: 500, y, w: 280, h: 52 });
  y += 64;
  if (state.saveExists) { btns.push({ id: 'continue', x: 500, y, w: 280, h: 52 }); y += 64; }
  btns.push({ id: 'howto', x: 500, y, w: 280, h: 52 });
  return btns;
}

export function winButtons() {
  return [{ id: 'again', x: 500, y: 612, w: 280, h: 52 }];
}

export function codePanelButtons(state) {
  if (!state.code) return [];
  const btns = [];
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'x'];
  keys.forEach((k, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    btns.push({ id: `key:${k}`, x: 490 + col * 100, y: 300 + row * 56, w: 88, h: 46 });
  });
  return btns;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitHud(x, y) {
  return HUD_BUTTONS.find((b) => inRect(x, y, b))?.id || null;
}
export function hitInventory(x, y, state) {
  for (let i = 0; i < state.inv.length; i += 1) {
    if (inRect(x, y, inventorySlotRect(i))) return i;
  }
  return -1;
}
export function hitCodePanel(x, y, state) {
  const b = codePanelButtons(state).find((k) => inRect(x, y, k));
  return b ? b.id.slice(4) : null;
}
export function hitTitle(x, y, state) {
  return titleButtons(state).find((b) => inRect(x, y, b))?.id || null;
}
export function hitWin(x, y) {
  return winButtons().find((b) => inRect(x, y, b))?.id || null;
}

// ---- drawing helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- item icons (drawn in the inventory bar) ----
export function drawItemIcon(ctx, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = Math.max(2, s / 16);
  ctx.strokeStyle = '#2a2118';
  ctx.fillStyle = '#c9a227';
  switch (id) {
    case 'brass_key': {
      ctx.fillStyle = '#d9b64a';
      ctx.beginPath(); ctx.arc(-s * 0.18, 0, s * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillRect(-s * 0.02, -s * 0.05, s * 0.42, s * 0.1);
      ctx.fillRect(s * 0.24, s * 0.05, s * 0.08, s * 0.16);
      ctx.fillRect(s * 0.36, s * 0.05, s * 0.08, s * 0.16);
      break;
    }
    case 'tobacco_tin': {
      ctx.fillStyle = '#8a6d3b';
      rr(ctx, -s * 0.3, -s * 0.22, s * 0.6, s * 0.44, s * 0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b64a';
      ctx.fillRect(-s * 0.3, -s * 0.22, s * 0.6, s * 0.1);
      break;
    }
    case 'hand_lantern':
    case 'lit_lantern': {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath(); ctx.arc(0, -s * 0.28, s * 0.16, Math.PI, 0); ctx.stroke();
      rr(ctx, -s * 0.26, -s * 0.2, s * 0.52, s * 0.5, s * 0.06); ctx.fill(); ctx.stroke();
      ctx.fillStyle = id === 'lit_lantern' ? '#ffd76a' : '#5a6a7a';
      rr(ctx, -s * 0.18, -s * 0.12, s * 0.36, s * 0.34, s * 0.04); ctx.fill();
      if (id === 'lit_lantern') {
        ctx.fillStyle = '#fff3c4';
        ellipse(ctx, 0, s * 0.05, s * 0.07, s * 0.12);
      }
      break;
    }
    case 'matches':
    case 'dry_matches': {
      ctx.fillStyle = id === 'dry_matches' ? '#b8452e' : '#5a7a8a';
      rr(ctx, -s * 0.3, -s * 0.18, s * 0.6, s * 0.36, s * 0.05); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f5e9c9';
      ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.05); ctx.lineTo(s * 0.2, -s * 0.05); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.07); ctx.lineTo(s * 0.2, s * 0.07); ctx.stroke();
      break;
    }
    case 'crank_handle': {
      ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = s * 0.09;
      ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.2); ctx.lineTo(-s * 0.28, s * 0.22); ctx.lineTo(s * 0.28, s * 0.22); ctx.stroke();
      ctx.fillStyle = '#4a4a4a';
      ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.2, s * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(s * 0.2, s * 0.14, s * 0.16, s * 0.16);
      break;
    }
    case 'brass_gear': {
      ctx.fillStyle = '#d9b64a';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.save(); ctx.rotate(a); ctx.fillRect(-s * 0.05, -s * 0.38, s * 0.1, s * 0.14); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b0e1a';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'oil_can': {
      ctx.fillStyle = '#7a4a2a';
      rr(ctx, -s * 0.26, -s * 0.1, s * 0.52, s * 0.36, s * 0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9a6a3a';
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.1); ctx.lineTo(s * 0.42, -s * 0.3); ctx.lineTo(s * 0.42, -s * 0.18); ctx.lineTo(s * 0.26, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b64a'; ctx.fillRect(-s * 0.1, -s * 0.26, s * 0.2, s * 0.16);
      break;
    }
    case 'brass_shell': {
      ctx.fillStyle = '#d9b64a';
      ctx.beginPath(); ctx.moveTo(0, s * 0.28);
      for (let i = 0; i <= 6; i += 1) {
        const a = Math.PI + (i / 6) * Math.PI;
        ctx.lineTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 1.5;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath(); ctx.moveTo(0, s * 0.26); ctx.lineTo(i * s * 0.13, -s * 0.24); ctx.stroke();
      }
      break;
    }
    default: break;
  }
  ctx.restore();
}

// ---- player ----
function drawPlayer(ctx, state) {
  const p = state.player;
  const bob = p.walking ? Math.abs(Math.sin(p.bob)) * 4 : 0;
  const x = p.x;
  const y = 580 - bob;
  const f = p.facing;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f, 1);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ellipse(ctx, 0, 2, 26, 6);
  // cloak
  ctx.fillStyle = '#3d5a80';
  ctx.beginPath();
  ctx.moveTo(-16, -58); ctx.lineTo(16, -58); ctx.lineTo(24, 0); ctx.lineTo(-24, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#22344f'; ctx.lineWidth = 2; ctx.stroke();
  // belt
  ctx.fillStyle = '#d9b64a'; ctx.fillRect(-16, -22, 32, 5);
  // hood + face
  ctx.fillStyle = '#2f4763';
  ctx.beginPath(); ctx.arc(0, -68, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(4, -66, 10, 0, Math.PI * 2); ctx.fill();
  // satchel
  ctx.fillStyle = '#6b4a2a';
  rr(ctx, -26, -34, 14, 18, 3); ctx.fill();
  ctx.restore();
  // lantern glow
  if (state.inv.includes('lit_lantern')) {
    const g = ctx.createRadialGradient(x, y - 60, 10, x, y - 60, 150);
    g.addColorStop(0, 'rgba(255, 214, 106, 0.28)');
    g.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 150, y - 210, 300, 300);
  }
}

// ---- rooms ----
function drawDock(ctx, state) {
  const t = state.time;
  // dusk sky
  ctx.fillStyle = grad(ctx, 0, 0, 0, 420, [[0, '#1b2340'], [0.6, '#4a3560'], [1, '#c96a3b']]);
  ctx.fillRect(0, 0, 1280, 420);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 173) % 1280;
    const sy = (i * 97) % 180;
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // low sun/moon
  ctx.fillStyle = '#f4d58d';
  ctx.beginPath(); ctx.arc(180, 330, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,213,141,0.25)';
  ctx.beginPath(); ctx.arc(180, 330, 60, 0, Math.PI * 2); ctx.fill();
  // sea
  ctx.fillStyle = grad(ctx, 0, 300, 0, 450, [[0, '#274b6d'], [1, '#12283f']]);
  ctx.fillRect(0, 300, 1280, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
  for (let r = 0; r < 4; r += 1) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 20) {
      const y = 320 + r * 28 + Math.sin(x * 0.02 + t * 1.2 + r * 2) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // reef rocks
  ctx.fillStyle = '#1a2b3d';
  ctx.beginPath(); ctx.moveTo(60, 440); ctx.lineTo(120, 400); ctx.lineTo(180, 440); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(300, 440); ctx.lineTo(350, 410); ctx.lineTo(400, 440); ctx.closePath(); ctx.fill();
  // lighthouse tower (right)
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath();
  ctx.moveTo(1010, 640); ctx.lineTo(1040, 180); ctx.lineTo(1160, 180); ctx.lineTo(1190, 640);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c96a3b';
  ctx.fillRect(1024, 330, 152, 26);
  ctx.fillRect(1032, 470, 136, 26);
  // gallery + lamp room (dark)
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(1020, 120, 160, 62);
  ctx.fillStyle = state.flags.lampLit ? '#ffd76a' : '#3a3f4a';
  ctx.fillRect(1036, 132, 128, 38);
  ctx.fillStyle = '#2a2118';
  ctx.beginPath(); ctx.moveTo(1016, 120); ctx.lineTo(1100, 84); ctx.lineTo(1184, 120); ctx.closePath(); ctx.fill();
  // dock planks
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(0, 440, 1280, 200);
  ctx.fillStyle = '#7d5a36';
  for (let x = 0; x < 1280; x += 80) ctx.fillRect(x, 440, 76, 200);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let x = 0; x <= 1280; x += 80) { ctx.beginPath(); ctx.moveTo(x, 440); ctx.lineTo(x, 640); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 540); ctx.lineTo(1280, 540); ctx.stroke();
  // door + doormat (drawn AFTER the planks so the door is visible)
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 1050, 480, 100, 160, 6); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#d9b64a'; ctx.beginPath(); ctx.arc(1136, 560, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d4a';
  rr(ctx, 1046, 596, 108, 34, 4); ctx.fill();
  ctx.strokeStyle = '#5a4630'; ctx.stroke();
  // rowboat (left)
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath(); ctx.moveTo(60, 480); ctx.lineTo(300, 480); ctx.lineTo(270, 550); ctx.lineTo(90, 550); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#a8764a'; ctx.fillRect(90, 480, 180, 10);
  ctx.strokeStyle = '#4a3220'; ctx.beginPath(); ctx.moveTo(150, 480); ctx.lineTo(150, 430); ctx.stroke();
  if (!state.flags.shells.boat) {
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath(); ctx.arc(200, 470, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Bimo on a crate, fishing rod
  ctx.fillStyle = '#5a4630'; ctx.fillRect(430, 520, 80, 60);
  ctx.fillStyle = '#7a6a4a';
  ctx.beginPath(); ctx.arc(470, 470, 26, 0, Math.PI * 2); ctx.fill(); // body
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(470, 432, 15, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#c9c9c9';
  ctx.beginPath(); ctx.arc(470, 424, 15, Math.PI, 0); ctx.fill(); // white hair
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(500, 480); ctx.lineTo(620, 380); ctx.stroke(); // rod
  ctx.beginPath(); ctx.moveTo(620, 380); ctx.lineTo(620, 440); ctx.stroke(); // line
  // lantern post
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(664, 400, 8, 180);
  ctx.fillStyle = '#3a3a3a';
  rr(ctx, 648, 372, 40, 44, 5); ctx.fill();
  ctx.fillStyle = state.flags.lampLit ? '#ffd76a' : '#5a6a7a';
  ctx.fillRect(656, 382, 24, 24);
  // wooden sign
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(794, 480, 10, 100);
  rr(ctx, 760, 470, 80, 46, 4); ctx.fill();
  ctx.fillStyle = '#e8dcc8';
  ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('PULAU', 800, 489);
  ctx.fillText('SENJA', 800, 506);
}

function drawGround(ctx, state) {
  // walls + floor
  ctx.fillStyle = grad(ctx, 0, 0, 0, 640, [[0, '#4a3428'], [1, '#2e2018']]);
  ctx.fillRect(0, 0, 1280, 640);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(0, 480, 1280, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let y = 500; y < 640; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  // stone wall blocks
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  for (let y = 40; y < 480; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  // exit door (left)
  ctx.fillStyle = '#5a3a22'; rr(ctx, 24, 320, 76, 260, 6); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#d9b64a'; ctx.beginPath(); ctx.arc(84, 450, 5, 0, Math.PI * 2); ctx.fill();
  // stove (left)
  ctx.fillStyle = '#222222';
  rr(ctx, 90, 420, 160, 160, 8); ctx.fill();
  ctx.fillStyle = '#333333';
  ctx.fillRect(100, 380, 30, 46);
  ctx.fillStyle = '#ff7a2e';
  ctx.beginPath(); ctx.ellipse(170, 500, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.ellipse(170, 500, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(170, 500, 10, 170, 500, 130);
  glow.addColorStop(0, 'rgba(255,122,46,0.30)'); glow.addColorStop(1, 'rgba(255,122,46,0)');
  ctx.fillStyle = glow; ctx.fillRect(40, 370, 260, 260);
  // coat hook
  ctx.fillStyle = '#2a2118'; ctx.fillRect(370, 300, 8, 20);
  ctx.fillStyle = '#3d5a80';
  ctx.beginPath(); ctx.moveTo(330, 320); ctx.lineTo(420, 320); ctx.lineTo(440, 470); ctx.lineTo(310, 470); ctx.closePath(); ctx.fill();
  // rug
  ctx.fillStyle = '#7a2e2e';
  ctx.beginPath(); ctx.ellipse(550, 600, 100, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(550, 600, 78, 12, 0, 0, Math.PI * 2); ctx.stroke();
  // cellar hatch (floor)
  ctx.fillStyle = '#4a3220';
  rr(ctx, 700, 556, 200, 64, 6); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(800, 588, 12, 0, Math.PI * 2); ctx.stroke();
  // stairs up (right)
  ctx.fillStyle = '#3a2a1e';
  for (let i = 0; i < 7; i += 1) {
    ctx.fillRect(1080 + i * 4, 560 - i * 34, 160 - i * 4, 34);
  }
  ctx.fillStyle = '#5a4630';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1080 + i * 4, 560 - i * 34, 160 - i * 4, 6);
  // hanging lamp
  ctx.fillStyle = '#3a3a3a'; rr(ctx, 600, 120, 60, 70, 6); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(612, 136, 36, 38);
  const lg = ctx.createRadialGradient(630, 155, 10, 630, 155, 120);
  lg.addColorStop(0, 'rgba(255,215,106,0.25)'); lg.addColorStop(1, 'rgba(255,215,106,0)');
  ctx.fillStyle = lg; ctx.fillRect(510, 35, 240, 240);
}

function drawStudy(ctx, state) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 640, [[0, '#3d2c22'], [1, '#241a14']]);
  ctx.fillRect(0, 0, 1280, 640);
  ctx.fillStyle = '#4a3628';
  ctx.fillRect(0, 480, 1280, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let y = 500; y < 640; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  // round window with dusk sea
  ctx.fillStyle = '#1b2340';
  ctx.beginPath(); ctx.arc(600, 190, 80, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96a3b';
  ctx.beginPath(); ctx.arc(600, 190, 80, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#274b6d';
  ctx.beginPath(); ctx.arc(600, 190, 80, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(600, 190, 80, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(520, 190); ctx.lineTo(680, 190); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(600, 110); ctx.lineTo(600, 270); ctx.stroke();
  // bookshelf
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(900, 280, 200, 300);
  const bookColors = ['#7a2e2e', '#2e5a7a', '#5a7a2e', '#7a5a2e', '#4a2e5a'];
  for (let s = 0; s < 3; s += 1) {
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = bookColors[(s * 8 + i) % 5];
      ctx.fillRect(910 + i * 23, 292 + s * 92, 18, 70);
    }
  }
  // painting
  ctx.fillStyle = '#d9b64a';
  ctx.fillRect(700, 220, 160, 160);
  ctx.fillStyle = '#274b6d';
  ctx.fillRect(710, 230, 140, 140);
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath(); ctx.moveTo(720, 370); ctx.lineTo(736, 250); ctx.lineTo(752, 250); ctx.lineTo(768, 370); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(820, 260, 14, 0, Math.PI * 2); ctx.fill();
  if (!state.flags.shells.painting) {
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath(); ctx.arc(706, 300, 6, 0, Math.PI * 2); ctx.fill();
  }
  // desk
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(160, 460, 520, 24);
  ctx.fillRect(180, 484, 20, 120);
  ctx.fillRect(640, 484, 20, 120);
  // drawer
  if (!state.flags.drawerOpen) {
    ctx.fillStyle = '#7d5a36';
    rr(ctx, 200, 500, 160, 70, 4); ctx.fill();
    ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#d9b64a'; ctx.beginPath(); ctx.arc(280, 535, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#3a2a1a';
    rr(ctx, 200, 500, 160, 70, 4); ctx.fill();
  }
  // logbook
  ctx.fillStyle = '#e8dcc8';
  rr(ctx, 400, 420, 150, 50, 4); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#7a7a7a'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(412, 434 + i * 12); ctx.lineTo(538, 434 + i * 12); ctx.stroke(); }
  // tobacco tin
  if (!state.flags.tinTaken) {
    ctx.fillStyle = '#8a6d3b';
    rr(ctx, 566, 436, 68, 34, 5); ctx.fill();
    ctx.strokeStyle = '#2a2118'; ctx.stroke();
    ctx.fillStyle = '#d9b64a'; ctx.fillRect(566, 436, 68, 8);
  }
  // inkwell + quill
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(600, 452, 9, 0, Math.PI * 2); ctx.fill();
  // stairs down (left) / up (right)
  ctx.fillStyle = '#3a2a1e';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(40 + i * 4, 560 - i * 34, 100 - i * 4, 34);
  ctx.fillStyle = '#5a4630';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(40 + i * 4, 560 - i * 34, 100 - i * 4, 6);
  ctx.fillStyle = '#3a2a1e';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1140 + i * 4, 560 - i * 34, 140 - i * 4, 34);
  ctx.fillStyle = '#5a4630';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1140 + i * 4, 560 - i * 34, 140 - i * 4, 6);
  // rug
  ctx.fillStyle = '#2e5a7a';
  ctx.beginPath(); ctx.ellipse(640, 610, 130, 16, 0, 0, Math.PI * 2); ctx.fill();
}

function drawLamp(ctx, state) {
  const t = state.time;
  ctx.fillStyle = grad(ctx, 0, 0, 0, 640, [[0, '#2a2438'], [1, '#17131f']]);
  ctx.fillRect(0, 0, 1280, 640);
  // round storm window
  ctx.fillStyle = '#1b2340';
  ctx.beginPath(); ctx.arc(190, 290, 110, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274b6d';
  ctx.beginPath(); ctx.arc(190, 290, 110, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#c96a3b';
  ctx.fillRect(80, 290, 220, 4);
  ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(190, 290, 110, 0, Math.PI * 2); ctx.stroke();
  // rain streaks on the window
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const rx = 110 + ((i * 37 + Math.floor(t * 40)) % 160);
    ctx.beginPath(); ctx.moveTo(rx, 200 + (i % 3) * 20); ctx.lineTo(rx - 8, 240 + (i % 3) * 20); ctx.stroke();
  }
  // floor
  ctx.fillStyle = '#241a20';
  ctx.fillRect(0, 480, 1280, 160);
  // the great lamp
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(600, 480, 80, 60);
  ctx.fillRect(560, 440, 160, 40);
  // glass panels
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath(); ctx.moveTo(540, 440); ctx.lineTo(560, 220); ctx.lineTo(720, 220); ctx.lineTo(740, 440); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 220); ctx.lineTo(640, 440); ctx.stroke();
  // flame / light core
  if (state.flags.lampLit) {
    const flick = 0.9 + 0.1 * Math.sin(t * 9);
    ctx.fillStyle = `rgba(255, 215, 106, ${0.95 * flick})`;
    ctx.beginPath(); ctx.arc(640, 330, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(640, 330, 24, 0, Math.PI * 2); ctx.fill();
    const glow = ctx.createRadialGradient(640, 330, 20, 640, 330, 320);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.45)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow; ctx.fillRect(320, 10, 640, 640);
    // beam sweeping out of the window
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(640, 330);
    ctx.lineTo(80, 180); ctx.lineTo(80, 420);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#20242e';
    ctx.beginPath(); ctx.arc(640, 330, 30, 0, Math.PI * 2); ctx.fill();
  }
  // lamp cap
  ctx.fillStyle = '#2a2118';
  ctx.beginPath(); ctx.moveTo(540, 220); ctx.lineTo(640, 160); ctx.lineTo(740, 220); ctx.closePath(); ctx.fill();
  // clockwork mechanism (right)
  ctx.fillStyle = '#4a3a28';
  rr(ctx, 800, 380, 200, 200, 8); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 3; ctx.stroke();
  drawGear(ctx, 860, 440, 34, state);
  drawGear(ctx, 940, 500, 26, state);
  if (state.flags.gearInstalled) drawGear(ctx, 900, 440, 22, state);
  else {
    // empty socket where the gear belongs
    ctx.fillStyle = '#17131f';
    ctx.beginPath(); ctx.arc(900, 440, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9b64a'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(900, 440, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.flags.crankAttached) {
    ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(1000, 470); ctx.lineTo(1040, 470); ctx.lineTo(1040, 420); ctx.stroke();
    ctx.fillStyle = '#8a6d3b'; ctx.fillRect(1032, 404, 16, 32);
  }
  // stairs down
  ctx.fillStyle = '#3a2a1e';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1080 + i * 4, 560 - i * 34, 160 - i * 4, 34);
  ctx.fillStyle = '#5a4630';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1080 + i * 4, 560 - i * 34, 160 - i * 4, 6);
}

function drawGear(ctx, cx, cy, r, state) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.time * 0.4 * (state.flags.lampLit ? 2 : 0.2));
  ctx.fillStyle = '#b08a2e';
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.08, -r * 1.25, r * 0.16, r * 0.3);
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17131f';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCellar(ctx, state) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 640, [[0, '#1c1410'], [1, '#0e0a08']]);
  ctx.fillRect(0, 0, 1280, 640);
  ctx.fillStyle = '#241a14';
  ctx.fillRect(0, 480, 1280, 160);
  // stone blocks
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let y = 60; y < 480; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  // shelf
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(180, 320, 200, 200);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(190, 380, 180, 12);
  ctx.fillRect(190, 460, 180, 12);
  if (!state.flags.oilGot) {
    ctx.fillStyle = '#7a4a2a';
    rr(ctx, 250, 330, 60, 44, 5); ctx.fill();
    ctx.fillStyle = '#d9b64a'; ctx.fillRect(268, 318, 24, 14);
  }
  ctx.fillStyle = '#6b5a4a';
  ctx.beginPath(); ctx.arc(330, 350, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a6a5a';
  ctx.fillRect(210, 420, 40, 40);
  // chest
  ctx.fillStyle = '#5a3a22';
  rr(ctx, 420, 400, 280, 160, 8); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(420, 400, 280, 60);
  ctx.fillStyle = '#d9b64a';
  ctx.fillRect(540, 430, 40, 70);
  ctx.fillStyle = '#2a2118';
  ctx.beginPath(); ctx.arc(560, 465, 10, 0, Math.PI * 2); ctx.fill();
  if (state.flags.chestOpen) {
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(440, 410, 240, 40);
  }
  // barrel
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath(); ctx.ellipse(990, 500, 90, 80, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a2118'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(990, 460, 88, 26, 0, 0, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(990, 540, 88, 26, 0, 0, Math.PI); ctx.stroke();
  if (!state.flags.shells.barrel) {
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath(); ctx.arc(990, 430, 7, 0, Math.PI * 2); ctx.fill();
  }
  // hatch up (right)
  ctx.fillStyle = '#3a2a1e';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1120 + i * 4, 560 - i * 34, 140 - i * 4, 34);
  ctx.fillStyle = '#5a4630';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(1120 + i * 4, 560 - i * 34, 140 - i * 4, 6);
  // cobwebs
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(90, 60); ctx.moveTo(30, 0); ctx.lineTo(90, 60); ctx.moveTo(60, 0); ctx.lineTo(90, 60); ctx.stroke();
  // lantern light pool (the cellar is only entered with a lit lantern)
  const p = state.player;
  const g = ctx.createRadialGradient(p.x, 520, 30, p.x, 520, 340);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 640);
}

const ROOM_DRAW = {
  dock: drawDock, ground: drawGround, study: drawStudy, lamp: drawLamp, cellar: drawCellar,
};

// ---- HUD / panels ----
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 20, 0.72)';
  ctx.fillRect(0, 0, 1280, 44);
  text(ctx, ROOM_NAMES[state.room] || '', 16, 29, 'bold 20px Georgia', '#f4e9c9');
  const prog = `Score ${state.score}  ·  Puzzles ${state.solved.length}/${6}  ·  Shells ${shellCount(state)}/3`;
  text(ctx, prog, 640, 29, '16px Georgia', '#c9d4e8', 'center');
  for (const b of HUD_BUTTONS) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();
    let label = '';
    if (b.id === 'mute') label = state.muted ? '✕♪' : '♪';
    if (b.id === 'hotspots') label = '?';
    if (b.id === 'verb') label = state.verb === 'use' ? 'USE' : 'LOOK';
    if (b.id === 'help') label = 'H';
    text(ctx, label, b.x + b.w / 2, b.y + 22, 'bold 15px Georgia', '#f4e9c9', 'center');
  }
}

function drawDialogBar(ctx, state) {
  ctx.fillStyle = '#14101c';
  ctx.fillRect(DIALOG_BAR.x, DIALOG_BAR.y, DIALOG_BAR.w, DIALOG_BAR.h);
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(DIALOG_BAR.x, DIALOG_BAR.y, DIALOG_BAR.w, 3);
  const line = dialogLine(state);
  ctx.font = '17px Georgia';
  if (line) {
    const [speaker, txt] = line;
    text(ctx, `${speaker}:`, 24, 668, 'bold 17px Georgia', '#d9b64a');
    const lines = wrapText(ctx, txt, 1150);
    lines.slice(0, 2).forEach((l, i) => text(ctx, l, 150, 668 + i * 20, '17px Georgia', '#f4e9c9'));
    text(ctx, 'click to continue ▾', 1256, 690, '13px Georgia', '#8a94a8', 'right');
  } else if (state.message) {
    const lines = wrapText(ctx, state.message, 1230);
    lines.slice(0, 2).forEach((l, i) => text(ctx, l, 24, 668 + i * 20, '17px Georgia', '#e8e0c9'));
  } else {
    text(ctx, 'Click something to explore. Right-click to examine. Space shows hotspots.', 24, 672, '15px Georgia', '#8a94a8');
  }
}

function drawInventory(ctx, state) {
  ctx.fillStyle = '#0e0c14';
  ctx.fillRect(INV_BAR.x, INV_BAR.y, INV_BAR.w, INV_BAR.h);
  ctx.fillStyle = '#2a2118';
  ctx.fillRect(INV_BAR.x, INV_BAR.y, INV_BAR.w, 3);
  text(ctx, 'Inventory', 20, 706, 'bold 12px Georgia', '#8a94a8');
  if (state.inv.length === 0) {
    text(ctx, '— empty —', 110, 760, '15px Georgia', '#5a6478');
  }
  state.inv.forEach((id, i) => {
    const r = inventorySlotRect(i);
    ctx.fillStyle = state.selected === id ? '#3d2c1a' : '#1c1826';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = state.selected === id ? '#d9b64a' : '#3a3348';
    ctx.lineWidth = state.selected === id ? 3 : 1;
    ctx.stroke();
    drawItemIcon(ctx, id, r.x + r.w / 2, r.y + 34, 44);
    text(ctx, ITEMS[id].name, r.x + r.w / 2, r.y + 68, '11px Georgia', '#c9d4e8', 'center');
  });
  if (state.selected) {
    text(ctx, `Using: ${ITEMS[state.selected].name} — click something to use it, or click it again to put it away.`, 20, 706, '12px Georgia', '#d9b64a');
  }
}

function drawHotspotHints(ctx, state, hover) {
  const spots = visibleHotspots(state);
  const pulse = 0.55 + 0.35 * Math.sin(state.time * 4);
  for (const h of spots) {
    const isHover = hover && hover.x >= h.x && hover.x <= h.x + h.w && hover.y >= h.y && hover.y <= h.y + h.h;
    if (state.showHotspots || isHover) {
      ctx.strokeStyle = isHover ? `rgba(255, 215, 106, 0.95)` : `rgba(255, 215, 106, ${pulse})`;
      ctx.lineWidth = isHover ? 3 : 2;
      ctx.setLineDash([6, 4]);
      rr(ctx, h.x, h.y, h.w, h.h, 8); ctx.stroke();
      ctx.setLineDash([]);
      if (state.showHotspots) {
        ctx.font = 'bold 14px Georgia';
        const w = ctx.measureText(h.label).width + 16;
        const lx = Math.max(8, Math.min(1280 - w - 8, h.x + h.w / 2 - w / 2));
        const ly = Math.max(48, h.y - 26);
        ctx.fillStyle = 'rgba(8, 10, 20, 0.85)';
        rr(ctx, lx, ly, w, 22, 5); ctx.fill();
        text(ctx, h.label, lx + w / 2, ly + 16, 'bold 14px Georgia', '#ffd76a', 'center');
      }
    }
  }
  if (hover && hover.y < SCENE_H) {
    const h = spots.find((s) => hover.x >= s.x && hover.x <= s.x + s.w && hover.y >= s.y && hover.y <= s.y + s.h);
    if (h) {
      ctx.font = '13px Georgia';
      const w = ctx.measureText(h.label).width + 14;
      ctx.fillStyle = 'rgba(8, 10, 20, 0.9)';
      rr(ctx, hover.x + 14, hover.y + 12, w, 20, 4); ctx.fill();
      text(ctx, h.label, hover.x + 21, hover.y + 27, '13px Georgia', '#f4e9c9');
    }
  }
}

function drawCodePanel(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#1c1826';
  rr(ctx, 440, 150, 400, 360, 12); ctx.fill();
  ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'Iron-bound chest', 640, 196, 'bold 24px Georgia', '#f4e9c9', 'center');
  text(ctx, 'Four digits — the year the light first shone.', 640, 226, '15px Georgia', '#c9d4e8', 'center');
  const shown = (state.code.digits + '____').slice(0, 4).split('').join('  ');
  text(ctx, shown, 640, 272, 'bold 30px Georgia', '#ffd76a', 'center');
  for (const b of codePanelButtons(state)) {
    const key = b.id.slice(4);
    ctx.fillStyle = '#2a2438';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = '#4a4358'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, key === 'x' ? '✕' : key === 'C' ? 'Clear' : key, b.x + b.w / 2, b.y + 30, 'bold 20px Georgia', '#f4e9c9', 'center');
  }
  text(ctx, 'Esc closes', 640, 500, '13px Georgia', '#8a94a8', 'center');
}

function drawTitle(ctx, state) {
  const t = state.time;
  ctx.fillStyle = grad(ctx, 0, 0, 0, 800, [[0, '#141a33'], [0.55, '#4a3560'], [1, '#c96a3b']]);
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 60; i += 1) {
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillRect((i * 173) % 1280, (i * 97) % 300, 2, 2);
  }
  ctx.globalAlpha = 1;
  // sea
  ctx.fillStyle = '#12283f';
  ctx.fillRect(0, 560, 1280, 240);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2;
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 20) {
      const y = 600 + r * 40 + Math.sin(x * 0.02 + t * 1.2 + r * 2) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // lighthouse silhouette with sweeping beam
  const beamA = Math.sin(t * 0.5) * 0.5;
  ctx.save();
  ctx.translate(640, 300);
  ctx.rotate(beamA);
  const titleBeam = ctx.createLinearGradient(0, 0, 560, 0);
  titleBeam.addColorStop(0, 'rgba(255, 233, 168, 0.30)');
  titleBeam.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = titleBeam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(560, -90); ctx.lineTo(560, 90); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0e1226';
  ctx.beginPath();
  ctx.moveTo(590, 640); ctx.lineTo(612, 260); ctx.lineTo(668, 260); ctx.lineTo(690, 640);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(596, 210, 88, 52);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(608, 222, 64, 30);
  ctx.fillStyle = '#0e1226';
  ctx.beginPath(); ctx.moveTo(592, 210); ctx.lineTo(640, 178); ctx.lineTo(688, 210); ctx.closePath(); ctx.fill();
  text(ctx, 'THE LAST LIGHT', 640, 130, 'bold 64px Georgia', '#f4e9c9', 'center');
  text(ctx, 'A point-and-click adventure on Pulau Senja', 640, 168, 'italic 22px Georgia', '#e8c9a0', 'center');
  for (const b of titleButtons(state)) {
    ctx.fillStyle = '#2a2118';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 2; ctx.stroke();
    const label = b.id === 'start' ? '▶  New game' : b.id === 'continue' ? '↻  Continue' : '?  How to play';
    text(ctx, label, b.x + b.w / 2, b.y + 33, 'bold 19px Georgia', '#ffd76a', 'center');
  }
  text(ctx, 'Relight the lighthouse lamp before the storm — find the key, the oil, the gear, and the crank.', 640, 740, '16px Georgia', '#c9d4e8', 'center');
  text(ctx, 'Click to explore · Right-click to examine · Space shows hotspots · M mutes sound', 640, 766, '14px Georgia', '#8a94a8', 'center');
}

function drawWin(ctx, state) {
  const t = state.time;
  ctx.fillStyle = grad(ctx, 0, 0, 0, 800, [[0, '#0e1a2e'], [0.6, '#274b6d'], [1, '#c98a3b']]);
  ctx.fillRect(0, 0, 1280, 800);
  // sweeping beam (fades toward the far end)
  ctx.save();
  ctx.translate(640, 300);
  ctx.rotate(Math.sin(t * 0.6) * 0.45);
  const beamGrad = ctx.createLinearGradient(0, 0, 620, 0);
  beamGrad.addColorStop(0, 'rgba(255, 233, 168, 0.45)');
  beamGrad.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(620, -100); ctx.lineTo(620, 100); ctx.closePath(); ctx.fill();
  ctx.restore();
  // lighthouse
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath();
  ctx.moveTo(590, 640); ctx.lineTo(612, 260); ctx.lineTo(668, 260); ctx.lineTo(690, 640);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a2118'; ctx.fillRect(596, 210, 88, 52);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(608, 222, 64, 30);
  ctx.fillStyle = '#2a2118';
  ctx.beginPath(); ctx.moveTo(592, 210); ctx.lineTo(640, 178); ctx.lineTo(688, 210); ctx.closePath(); ctx.fill();
  text(ctx, 'THE LIGHT BURNS AGAIN', 640, 120, 'bold 52px Georgia', '#ffd76a', 'center');
  text(ctx, 'The beam sweeps the reef. The ships will find their way home tonight.', 640, 158, 'italic 21px Georgia', '#f4e9c9', 'center');
  // dark pill behind the score lines so they read over the tower
  ctx.fillStyle = 'rgba(8, 10, 20, 0.45)';
  rr(ctx, 290, 526, 700, 72, 10); ctx.fill();
  text(ctx, `Score: ${state.score} / 675    ·    Puzzles: ${state.solved.length} / 6    ·    Brass shells: ${shellCount(state)} / 3`, 640, 548, 'bold 22px Georgia', '#f4e9c9', 'center');
  const rank = state.score >= 675 ? 'Perfect keeper — every shell found!' : state.score >= 600 ? 'True keeper of the light!' : 'The light is lit — a fine first watch.';
  text(ctx, rank, 640, 580, '18px Georgia', '#c9d4e8', 'center');
  for (const b of winButtons()) {
    ctx.fillStyle = '#2a2118';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '↻  Play again', b.x + b.w / 2, b.y + 33, 'bold 19px Georgia', '#ffd76a', 'center');
  }
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#1c1826';
  rr(ctx, 340, 130, 600, 480, 12); ctx.fill();
  ctx.strokeStyle = '#d9b64a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'How to play', 640, 180, 'bold 28px Georgia', '#f4e9c9', 'center');
  const lines = [
    'You are Mara, apprentice keeper of the Pulau Senja lighthouse.',
    'The keeper has vanished and the lamp is dark. Relight it before the storm.',
    '',
    '• Left-click: walk to a spot and interact with it.',
    '• Right-click (or LOOK mode): examine things for clues.',
    '• Click an inventory item to pick it up, then click',
    '   something in the world to use it there.',
    '• Click one inventory item, then another, to combine them.',
    '• Space: highlight all hotspots.  M: mute.  H: this help.',
    '',
    'Your progress saves automatically. There are 6 puzzles',
    'to solve and 3 brass shells hidden on the island.',
  ];
  ctx.font = '17px Georgia';
  lines.forEach((l, i) => text(ctx, l, 380, 220 + i * 26, '17px Georgia', '#e8e0c9'));
  text(ctx, 'Click anywhere to close', 640, 580, '14px Georgia', '#8a94a8', 'center');
}

export function draw(state, ctx, hover) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (state.screen === SCREEN_TITLE) { drawTitle(ctx, state); return; }
  if (state.screen === SCREEN_WIN) { drawWin(ctx, state); return; }
  // play / help
  const drawRoom = ROOM_DRAW[state.room] || drawDock;
  drawRoom(ctx, state);
  drawPlayer(ctx, state);
  drawHotspotHints(ctx, state, hover);
  drawTopBar(ctx, state);
  drawDialogBar(ctx, state);
  drawInventory(ctx, state);
  if (state.code) drawCodePanel(ctx, state);
  if (state.screen === SCREEN_HELP) drawHelp(ctx, state);
}
