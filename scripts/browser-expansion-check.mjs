// Run against an isolated headless Chrome profile with --remote-debugging-port=9225.
// This test overwrites only that profile's localhost:5173 saves.
import assert from 'node:assert/strict';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createState, labels, recipes } from '../src/game/rules.js';

const pages = await (await fetch('http://127.0.0.1:9225/json')).json();
const page = pages.find(p => p.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0, navigations = 0; const pending = new Map(), errors = [], failedRequests = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(m.error) : p.resolve(m.result); } }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Network.loadingFailed') failedRequests.push(m.params.errorText);
  if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) navigations++;
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); });
const evaluate = async expression => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(expression, timeout = 30000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { if (await evaluate(expression)) return; await sleep(250); }
  throw new Error(`Timed out: ${expression}; errors: ${errors.join('; ')}`);
}
const click = action => evaluate(`(() => { const b = document.querySelector('[data-action="${action}"]'); if (!b || b.disabled) throw Error('Missing or disabled: ${action}'); b.click(); })()`);
const key = code => evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { code: '${code}', bubbles: true }))`);
const pause = async () => { await key('Escape'); await until(`document.querySelector('#card h1')?.textContent === 'Привал'`); };
const resume = () => click('resume');
const stored = () => evaluate(`JSON.parse(localStorage.getItem('fortinex-slot-' + (localStorage.getItem('fortinex-active-slot') || 1)))`);
async function reloadPage() {
  const prior = navigations;
  await send('Page.reload');
  const end = Date.now() + 15000;
  while (navigations === prior && Date.now() < end) await sleep(100);
  await until(`document.querySelector('[data-action="resume"]')`);
}
async function seed(player, extra = {}) {
  const state = createState();
  for (const k of Object.keys(labels)) state[k] = recipes[k]?.unique ? 1 : 100;
  Object.assign(state, { difficulty: 'peaceful', eventTimer: 200, equipped: 'axe', structures: [
      { type:'workbench', x: 5, z: 15, y: 15, yaw: 0, hp:60, items:{} },
      { type:'furnace', x: 10, z: 15, y: 15, yaw: 0, hp:90, items:{} },
      { type:'chest', x: 3, z: 12, y: 15, yaw:0, hp:30, items:{} },
      { type:'garden', x: 12, z: 10, y:15, yaw:0, hp:20, items:{}, moisture:0, growth:0 },
    ] }, extra);
  state.durability.axe = 10;
  const fixture = await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.origin === 'http://127.0.0.1:5173') {
    localStorage.setItem('fortinex-slot-1', ${JSON.stringify(JSON.stringify({state,player}))});
    localStorage.setItem('fortinex-active-slot','1');
  }` });
  await reloadPage();
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: fixture.identifier });
}

try {
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:5173/' });
  await until(`document.querySelector('[data-action="resume"]')`);
  assert.ok(await evaluate("document.querySelector('canvas')?.width > 0 && !!document.querySelector('.title-screen')"));
  const heading = () => evaluate("document.querySelector('.intro h1')?.textContent");
  await click('world');
  assert.equal(await heading(), 'Сосновий берег');
  await click('prev');
  assert.equal(await heading(), 'Вогняний кратер');
  await key('ArrowRight');
  assert.equal(await heading(), 'Сосновий берег');
  await click('bestiary');
  await click('next');
  assert.equal(await heading(), 'Вовк');
  await key('Escape');
  assert.equal(await heading(), 'FORTINEX');
  console.log('PASS world, bestiary and carousel navigation');
  await click('guide');
  await until("document.querySelector('.guide')");
  await key('Escape');
  await until("document.querySelector('.title-screen')");
  await key('ArrowDown');
  assert.equal(await evaluate("document.activeElement.dataset.action"), 'resume');
  console.log('PASS initial scene, guide and menu navigation');
  await send('Emulation.setDeviceMetricsOverride', { width:390, height:844, deviceScaleFactor:1, mobile:true });
  await send('Emulation.setTouchEmulationEnabled', { enabled:true, maxTouchPoints:5 });
  const tap = async selector => {
    const point = await evaluate(`(() => {
      const { x,y,width,height } = document.querySelector('${selector}').getBoundingClientRect();
      return {x:x + width/2, y:y + height/2};
    })()`);
    await send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[point]});
    await send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  };
  await tap('[data-action=navigation]');
  await until("document.querySelector('[aria-expanded=true]')");
  await tap('[data-action=bestiary]');
  await until("document.querySelector('[data-page=bestiary]')");
  await tap('[data-action=resume]');
  await until("document.querySelector('.touch .panel.hidden')");
  await tap('[data-touch=pause]');
  await until("document.querySelector('[data-action=website]')");
  await tap('[data-action=website]');
  await until("document.querySelector('[data-page=home]')");
  assert.ok(await stored());
  assert.equal(await evaluate("document.querySelector('[data-action=resume]').textContent"), 'Продовжити');
  await send('Emulation.clearDeviceMetricsOverride');
  await send('Emulation.setTouchEmulationEnabled', {enabled:false});
  await reloadPage();
  console.log('PASS mobile navigation, play, pause and return to website');
  await click('settings');
  assert.equal(await evaluate(`document.querySelector('#difficulty option[value="hardcore"]').textContent`), 'Хардкор');
  await evaluate(`document.querySelector('#difficulty').value='peaceful'; document.querySelector('#difficulty').dispatchEvent(new Event('change'))`);
  await resume(); await key('KeyI');
  await until(`document.querySelector('#inventory-search')`);
  await evaluate(`document.querySelector('#inventory-search').value='ягод'; document.querySelector('#inventory-search').dispatchEvent(new Event('input'))`);
  assert.match(await evaluate(`document.querySelector('#inventory-items').textContent`), /Ягоди/);
  console.log('PASS difficulty and inventory search');
  await seed({ x: 8, z: 12 });
  await resume(); await key('KeyQ'); await until(`document.querySelector('[data-action="craft:ingot"]')`);
  await evaluate(`document.querySelector('#craft-count').value='5'; document.querySelector('#craft-count').dispatchEvent(new Event('change'))`);
  await click('craft:ingot'); assert.equal((await stored()).state.craftQueue.length, 5);
  await click('cancel-craft:0'); assert.equal((await stored()).state.craftQueue.length, 4);
  await evaluate(`document.querySelector('#craft-count').value='1'; document.querySelector('#craft-count').dispatchEvent(new Event('change'))`);
  await resume(); await until(`JSON.parse(localStorage.getItem('fortinex-slot-1')).state.craftQueue.length === 3`); await pause(); await click('save');
  assert.equal((await stored()).state.craftQueue.length, 3);
  console.log('PASS batch queue, cancellation and active crafting');
  await resume(); await key('KeyI'); await click('repair:axe'); assert.equal((await stored()).state.durability.axe, 100);
  await click('skills'); assert.match(await evaluate(`document.querySelector('#card').textContent`), /Видобуток/);
  await resume(); await key('KeyE'); await until(`document.querySelector('#card h1')?.textContent === 'Уцілілі'`);
  await click('trade:ore'); await click('npc-task'); await click('npc-food'); await click('hire');
  assert.equal((await stored()).state.helper, true); assert.equal((await stored()).state.npcQuest, true);
  console.log('PASS repair, skills, NPC exchange, task and helper');
  await resume(); await pause();
  await click('saves');
  const prior = (await stored()).state.seed;
  await click('slot:2');
  await until(`localStorage.getItem('fortinex-active-slot') === '2' && document.querySelector('[data-action="resume"]')`);
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('fortinex-slot-1')).state.seed`), prior);
  await click('saves'); await click('slot:1');
  await until(`localStorage.getItem('fortinex-active-slot') === '1' && document.querySelector('[data-action="resume"]')`);
  assert.equal((await stored()).state.helper, true);
  console.log('PASS independent slot switching and reload');
  // Navigating after fixture assignment triggers the game's pagehide save; use a one-shot storage fixture on load instead.
  const dockFixture = await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.origin === 'http://127.0.0.1:5173') { const d=JSON.parse(localStorage.getItem('fortinex-slot-1')); d.player={x:-264,z:-65}; localStorage.setItem('fortinex-slot-1',JSON.stringify(d)); }` });
  await reloadPage();
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: dockFixture.identifier });
  await resume(); await key('KeyE'); await until(`document.querySelector('[data-action="sail:snow"]')`);
  await click('sail:snow'); await sleep(400);
  const snowShot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(tmpdir(), 'fortix-snow-island.png'), Buffer.from(snowShot.data, 'base64'));
  await pause(); await click('save');
  assert.ok((await stored()).player.z < -400);
  await resume(); await key('KeyE'); await until(`document.querySelector('[data-action="sail:home"]')`); await click('sail:home');
  await pause(); await click('save'); assert.ok((await stored()).player.x < -250);
  console.log('PASS boat crossing and return');

  await seed({ x: 8, z: 12 }, { structures: [
    { type: 'wall', x: 8, z: 10, y: 15, yaw: 0, hp: 30, items: {} },
    { type: 'workbench', x: 5, z: 15, y: 15, yaw: 0, hp: 60, items: {} },
  ] });
  await resume(); await key('KeyB'); await click('upgrade-nearby'); await click('upgrade-structure'); await click('upgrade-structure');
  assert.equal((await stored()).state.structures[0].type, 'metalWall'); assert.equal((await stored()).state.structures[0].hp, 180);
  console.log('PASS upgrade existing wall through both tiers');

  await seed({ x: 8, z: 8 }, { structures: [
    { type: 'door', x: 8, z: 10, y: 15, yaw: 0, hp: 25, items: {} },
    { type: 'workbench', x: 8, z: 12, y: 15, yaw: 0, hp: 60, items: {} },
  ] });
  await resume(); await key('KeyE');
  assert.equal((await stored()).state.structures[0].open, true);
  await key('KeyB'); await click('upgrade-nearby'); await click('upgrade-structure');
  assert.equal((await stored()).state.structures[0].type, 'reinforcedDoor'); assert.equal((await stored()).state.structures[0].open, true);
  await resume(); await key('KeyE'); assert.equal((await stored()).state.structures[0].open, false);
  console.log('PASS reinforced door preserves opening state');

  await seed({ x: 12, z: 10 }); await resume(); await key('KeyE'); await until(`document.querySelector('[data-action="plant:corn"]')`);
  await click('plant:corn'); await click('fertilize'); await click('tend');
  let plot = (await stored()).state.structures.find(b => b.type === 'garden');
  assert.equal(plot.crop, 'corn'); assert.equal(plot.fertilized, true); assert.equal(plot.moisture, 180);
  await reloadPage(); plot = (await stored()).state.structures.find(b => b.type === 'garden'); assert.equal(plot.moisture, 180);
  console.log('PASS crop selection, fertilizer, watering and persistence');

  await seed({ x: 3, z: 12 }); await resume(); await key('KeyE'); await until(`document.querySelector('[data-action="store-all"]')`);
  await click('store-all'); let chestState = (await stored()).state;
  assert.equal(chestState.wood, 0); assert.equal(chestState.structures.find(b => b.type === 'chest').items.wood, 100);
  assert.equal(chestState.berries, 100);
  console.log('PASS bulk resource transfer');

  await resume(); await pause(); await click('saves');
  const downloads = join(tmpdir(), 'fortix-expansion-test-downloads'); await mkdir(downloads, { recursive: true });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads }); await click('export-save'); await sleep(1000);
  const exported = JSON.parse(await readFile(join(downloads, 'fortinex-island-1.json'), 'utf8'));
  assert.equal(exported.state.berries, 100);
  async function upload(path) {
    const { root } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#import-save' });
    await send('DOM.setFileInputFiles', { nodeId, files: [path] });
  }
  const invalid = join(downloads, 'invalid.json'); await writeFile(invalid, '{broken'); await upload(invalid);
  await until(`document.querySelector('#toast').textContent.includes('Некоректне збереження')`);
  assert.equal((await stored()).state.berries, 100);
  const importedState = createState(); importedState.seed = 123456; importedState.wood = 17; importedState.difficulty = 'hardcore';
  const valid = join(downloads, 'valid.json'); await writeFile(valid, JSON.stringify({ state: importedState, player: { x: 0, z: 0 } }));
  await upload(valid); await until(`document.querySelector('.title-screen') && JSON.parse(localStorage.getItem('fortinex-slot-1')).state.seed === 123456`);
  assert.equal((await stored()).state.wood, 17);
  console.log('PASS save export, invalid import rejection and valid import');
  await click('saves'); await click('confirm-new');
  assert.equal((await stored()).state.wood, 17);
  await click('new'); await until(`document.querySelector('[data-action="resume"]') && !localStorage.getItem('fortinex-slot-1')`);
  assert.ok(await evaluate(`localStorage.getItem('fortinex-slot-2')`));
  console.log('PASS new island clears only current slot');
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(tmpdir(), 'fortix-expansion-browser.png'), Buffer.from(shot.data, 'base64'));
  assert.deepEqual(errors, []); console.log('PASS no uncaught browser exceptions');
  console.log('Network failures:', JSON.stringify(failedRequests));
} finally { ws.close(); }
