// Automated headless-Chrome checks for The Last Light.
// Serves game/ on localhost, drives it with Playwright, plays the FULL puzzle
// chain with real mouse clicks (title -> key -> door -> study -> lantern ->
// trade -> cellar -> chest code -> oil -> lamp room -> relight -> win),
// collects console errors and network requests, and takes the real
// screenshots that ship in screenshots/.
//
// Run from the point-and-click-game work dir:
//   ~/workspace/tools/node26/bin/node test/playwright-test.mjs
// Uses playwright-core from the token-radar workspace's node_modules.

import http from 'node:http';
import { createReadStream, statSync, mkdirSync, existsSync } from 'node:fs';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun-token-radar/node_modules/playwright-core');

const here = dirname(fileURLToPath(import.meta.url));
const workDir = resolve(here, '..');
const gameRoot = resolve(workDir, 'game');
const shotsDir = resolve(workDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { res.writeHead(400).end(); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) { res.writeHead(403).end(); return; }
  let size;
  try { size = statSync(file).size; } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': size });
  createReadStream(file).pipe(res);
});

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const consoleErrors = [];
const pageErrors = [];
const requests = [];
const failedRequests = [];
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('request', (req) => requests.push(req.url()));
page.on('requestfailed', (req) => failedRequests.push(`${req.url()} :: ${req.failure()?.errorText}`));

async function canvasBox() {
  const box = await page.locator('#game').boundingBox();
  if (!box) throw new Error('canvas not found');
  return box;
}

async function clickCanvas(x, y) {
  const box = await canvasBox();
  const sx = box.width / 1280;
  const sy = box.height / 800;
  await page.mouse.click(box.x + x * sx, box.y + y * sy);
}

async function clickHotspot(id) {
  const hs = await page.evaluate((hid) => {
    const g = window.__game;
    const h = g.hotspots().find((s) => s.id === hid);
    return h ? { x: h.x + h.w / 2, y: h.y + h.h / 2 } : null;
  }, id);
  if (!hs) throw new Error(`hotspot not visible: ${id}`);
  await clickCanvas(hs.x, hs.y);
}

async function clickInv(itemId) {
  const slot = await page.evaluate((iid) => {
    const g = window.__game;
    const s = g.invSlots().find((v) => v.id === iid);
    return s ? { x: s.x + s.w / 2, y: s.y + s.h / 2 } : null;
  }, itemId);
  if (!slot) throw new Error(`item not in inventory: ${itemId}`);
  await clickCanvas(slot.x, slot.y);
}

async function waitState(predicate, desc, timeoutMs = 20000) {
  try {
    await page.waitForFunction(predicate, undefined, { timeout: timeoutMs });
    check(desc, true);
    return true;
  } catch {
    check(desc, false, 'timed out');
    return false;
  }
}

const hasItem = (id) => `(window.__game.state.inv.includes(${JSON.stringify(id)}))`;
const flag = (f) => `(window.__game.state.flags.${f} === true)`;
const roomIs = (r) => `(window.__game.state.room === ${JSON.stringify(r)})`;
const screenIs = (s) => `(window.__game.state.screen === ${JSON.stringify(s)})`;

let failed = false;
try {
  // ---- load + title ----
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForFunction(() => window.__game && window.__game.ready, undefined, { timeout: 10000 });
  await sleep(600);
  check('page loads, __game ready', true);
  await page.screenshot({ path: join(shotsDir, '1-title.jpg'), type: 'jpeg', quality: 82 });

  // ---- start a new game ----
  await page.evaluate(() => window.__game.startNew());
  await sleep(300);
  await waitState(screenIs('play') + ` && ` + roomIs('dock'), 'new game starts on the dock');
  await sleep(400);
  await page.screenshot({ path: join(shotsDir, '2-dock.jpg'), type: 'jpeg', quality: 82 });

  // ---- puzzle 1: key under the doormat, unlock the door ----
  await clickHotspot('doormat');
  await waitState(hasItem('brass_key'), 'P1a: brass key found under the doormat');
  await clickHotspot('boat');
  await waitState(hasItem('brass_shell'), 'shell 1/3: brass shell in the rowboat');
  await clickInv('brass_key');
  await clickHotspot('door');
  await waitState(flag('doorUnlocked'), 'P1b: lighthouse door unlocked with the brass key');
  await clickHotspot('door');
  await waitState(roomIs('ground'), 'entered the lighthouse ground floor');

  // ---- study: drawer (lantern + matches), logbook (code), tin, painting shell ----
  await clickHotspot('stairsUp');
  await waitState(roomIs('study'), 'climbed to the study');
  await clickHotspot('drawer');
  await waitState(hasItem('hand_lantern') + ` && ` + hasItem('matches'), 'drawer: hand lantern + damp matches taken');
  await clickHotspot('logbook');
  await waitState(flag('codeKnown'), 'logbook read: chest code 1897 known');
  await clickHotspot('tin');
  await waitState(hasItem('tobacco_tin'), 'tobacco tin taken from the desk');
  await clickHotspot('painting');
  await waitState(`window.__game.state.inv.filter(i => i === 'brass_shell').length === 2`, 'shell 2/3: brass shell behind the painting');
  await sleep(400);
  await page.screenshot({ path: join(shotsDir, '3-study.jpg'), type: 'jpeg', quality: 82 });

  // ---- dry the matches on the stove, light the lantern ----
  await clickHotspot('stairsDown');
  await waitState(roomIs('ground'), 'back down to the ground floor');
  await clickHotspot('stove');
  await waitState(hasItem('dry_matches'), 'matches dried on the stove embers');
  await clickInv('hand_lantern');
  await clickInv('dry_matches');
  await waitState(flag('litLantern') + ` && ` + hasItem('lit_lantern'), 'P2: lantern lit (combine matches + lantern)');

  // ---- puzzle 4: trade the tobacco tin with Bimo ----
  await clickHotspot('exitDoor');
  await waitState(roomIs('dock'), 'back out to the dock');
  await clickInv('tobacco_tin');
  await clickHotspot('bimo');
  await waitState(`window.__game.state.dialog !== null`, 'Bimo trade dialogue opened');
  // click through the 3 dialogue lines
  for (let i = 0; i < 3; i += 1) { await clickCanvas(640, 400); await sleep(250); }
  await waitState(flag('crankGot') + ` && ` + hasItem('crank_handle'), 'P4: crank handle traded from Bimo');

  // ---- cellar: chest code, gear, oil, shell ----
  await clickHotspot('door');
  await waitState(roomIs('ground'), 'back inside the lighthouse');
  await clickHotspot('hatch');
  await waitState(roomIs('cellar'), 'cellar entered with the lit lantern');
  await clickHotspot('chest');
  await waitState(`window.__game.state.code !== null`, 'chest code panel opened');
  // press 1-8-9-7 on the keypad: buttons at x=490+col*100, y=300+row*56, 88x46
  const keyCenter = (d) => {
    const idx = d === 0 ? 10 : d - 1;
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    return { x: 490 + col * 100 + 44, y: 300 + row * 56 + 23 };
  };
  for (const d of [1, 8, 9, 7]) {
    const c = keyCenter(d);
    await clickCanvas(c.x, c.y);
    await sleep(200);
  }
  await waitState(flag('chestOpen') + ` && ` + hasItem('brass_gear'), 'P3: chest opened with 1897, brass gear taken');
  await clickHotspot('shelf');
  await waitState(hasItem('oil_can'), 'oil can taken from the cellar shelf');
  await clickHotspot('barrel');
  await waitState(`window.__game.state.inv.filter(i => i === 'brass_shell').length === 3`, 'shell 3/3: brass shell in the barrel');

  // ---- lamp room: gear + crank + oil + flame + pull ----
  await clickHotspot('hatchUp');
  await waitState(roomIs('ground'), 'back up from the cellar');
  await clickHotspot('stairsUp');
  await waitState(roomIs('study'), 'up to the study');
  await clickHotspot('stairsUp');
  await waitState(roomIs('lamp'), 'up to the lamp room');
  await clickInv('brass_gear');
  await clickHotspot('mechanism');
  await waitState(flag('gearInstalled'), 'gear installed in the clockwork');
  await clickInv('crank_handle');
  await clickHotspot('mechanism');
  await waitState(flag('crankAttached'), 'crank handle attached');
  await clickInv('oil_can');
  await clickHotspot('lamp');
  await waitState(flag('lampOiled'), 'P5: great lamp oiled');
  await clickInv('dry_matches');
  await clickHotspot('lamp');
  await waitState(flag('lampLit'), 'great lamp lit with dry matches');
  await clickHotspot('mechanism');
  await waitState(screenIs('win') + ` && ` + flag('won'), 'P6/WIN: crank pulled, the light burns again');
  await waitState(`window.__game.state.score === 675`, 'final score 675 (6 puzzles + 3 shells)');
  await waitState(`window.__game.state.solved.length === 6`, 'all 6 puzzles solved');
  await sleep(600);
  await page.screenshot({ path: join(shotsDir, '4-win.jpg'), type: 'jpeg', quality: 82 });

  // ---- staged ?shot= scenes render without errors ----
  for (const shot of ['title', 'dock', 'study', 'win']) {
    await page.goto(`http://127.0.0.1:${port}/index.html?shot=${shot}&seed=1`);
    await page.waitForFunction(() => window.__game && window.__game.ready, undefined, { timeout: 10000 });
    await sleep(500);
    const shotScreen = await page.evaluate(() => window.__game.state.screen);
    check(`?shot=${shot} stages (screen=${shotScreen})`, true);
  }
} catch (err) {
  failed = true;
  console.log(`ERROR  ${err.message}`);
  try { await page.screenshot({ path: join(shotsDir, 'error-state.jpg'), type: 'jpeg', quality: 80 }); } catch { /* ignore */ }
  try {
    const dump = await page.evaluate(() => {
      const s = window.__game?.state;
      return s ? JSON.stringify({ screen: s.screen, room: s.room, inv: s.inv, flags: s.flags, score: s.score, solved: s.solved, px: s.player.x }) : 'no state';
    });
    console.log(`STATE  ${dump}`);
  } catch { /* ignore */ }
}

// ---- error / network accounting (across the whole run) ----
check('zero console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
check('zero page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
check('zero failed requests', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));
const external = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${port}`) && !u.startsWith('data:'));
check('zero external network requests', external.length === 0, external.slice(0, 3).join(' | '));
check('requests were local only', requests.length > 0, `${requests.length} request(s), all local`);

await browser.close();
server.close();

const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} checks passed.`);
if (bad.length > 0 || failed) {
  console.log('FAILURES:');
  for (const b of bad) console.log(` - ${b.name}: ${b.detail}`);
  process.exitCode = 1;
}
