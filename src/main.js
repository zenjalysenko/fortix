import { caveDetails } from './models/biomes.js';
import { createFollowCamera } from './game/follow-camera.js';
import { ground } from './models/terrain.js';
import { icon } from './game/interface.js';
import { titleMenu, guideMenu } from './site/interface.js';
import { pauseMenu, saveMenu, settingsMenu } from './site/dialogs.js';
import { setupSite } from './site/navigation.js';
import { createTitleScene } from './title-scene.js';
import { createDayCycle } from './models/atmosphere.js';
import { forestMaterial } from './models/world.js';
import { createWeather } from './animations/particles.js';
import { createMeadow, mountainRange } from './models/landscape.js';
import { islands, islandAt, validLand, level, gainSkill, resources, crops, difficultyRules, enqueueCraft, cancelCraft, tickCraft, missingMaterials, wearTool, transferResources, tickExpansion, triggerTrap, eventNames, flaskSpace } from './game/expansion.js';
import { createExpansionUI } from './game/expansion-ui.js';
import { createExpansionWorld, createWildlife } from './game/expansion-world.js';
import { activeSlot, readSlot, writeSlot, clearSlot } from './game/save-slots.js';
import * as THREE from 'three';
import '../css/style.css';
import '../css/title.css';
import { createAnimations } from './animations/index.js';
import { terrain, createIsland, createOcean, createPineGeometries, createRockGeometry, createShelter, createCave, createRuins, createCrystal, createCharacter } from './models/index.js';

import { createState, loadSave, seededRandom, labels, weaponKeys, recipes, hotbar, buildingTypes, craftReason, useItem, quests, advanceQuest, insideBox, enemyIntent } from './game/rules.js';
import { createBuilding, buildingBoxes, placement, placementReason, structureMaxHp, dismantleRefund } from './game/buildings.js';
import { createTouchControls } from './game/touch.js';
import { createAudio } from './game/audio.js';
import { equipModels, createFirstPersonWeapon } from './game/equipment.js';
import { locations, fish, garden, updateAdventure, explore, caveWalkable, rollChestLoot } from './game/adventure.js';
import { createAdventureLandmark, createCavePassages, createLootChest } from './game/adventure-models.js';
import { defaultBindings, keyName, rebind } from './game/controls.js';

let saved = null;
let suppressExitSave = false;
try { saved = loadSave(readSlot(localStorage, activeSlot(localStorage))); } catch { /* Storage may be disabled. */ }
const state = saved?.state || createState();
if (!saved) state.seed = Math.floor(Math.random() * 4294967295);
const worldRandom = seededRandom(state.seed);
const audio = createAudio();
const root = document.querySelector('#game');

root.innerHTML = `
<div class="ui">
  <div class="freeze-overlay" id="freeze-overlay"></div>
  <div class="bleed-overlay" id="bleed-overlay"></div>
  <div class="top">
    <div class="brand">FORTINEX<span>ОСТРІВ ВИЖИВАННЯ</span></div>
    <div class="pill" id="clock"></div>
  </div>
  <div class="boss-hud hidden" id="boss-hud">
    <div class="boss-name" id="boss-name">СТАРОДАВНІЙ ГОЛЕМ</div>
    <div class="boss-bar-wrap"><div class="boss-bar-fill" id="boss-hp"></div></div>
  </div>
  <div class="objective" id="objective"></div>
  <div class="status-badges" id="status-badges"></div>
  <div class="stats">
    <div class="stat"><span>ЗДОРОВ’Я</span><div class="bar hp"><i id="hp"></i></div></div>
    <div class="stat"><span>СИТІСТЬ</span><div class="bar food"><i id="food"></i></div></div>
    <div class="stat"><span>ВОДА</span><div class="bar water"><i id="water"></i></div></div>
    <div class="stat"><span>ТЕПЛО</span><div class="bar temp"><i id="temp"></i></div></div>
    <div class="stat"><span>ВИТРИВАЛІСТЬ</span><div class="bar stamina"><i id="stamina"></i></div></div>
  </div>
  <div class="hotbar" id="hotbar" aria-label="Панель предметів"></div>
  <div class="cross" id="cross">
    <div class="cross-dot"></div>
    <div class="cross-t"></div>
    <div class="cross-b"></div>
    <div class="cross-l"></div>
    <div class="cross-r"></div>
  </div>
  <div class="hint" id="hint"></div>
  <div class="toast" id="toast" role="status"></div>
  <div id="panel" class="panel"><div class="card" id="card"></div></div>
</div>`;

const panel = document.querySelector('#panel'), card = document.querySelector('#card'), hint = document.querySelector('#hint'), toast = document.querySelector('#toast');
const crossEl = document.querySelector('#cross'), freezeEl = document.querySelector('#freeze-overlay'), bleedEl = document.querySelector('#bleed-overlay');
const bossHudEl = document.querySelector('#boss-hud'), bossNameEl = document.querySelector('#boss-name'), bossHpEl = document.querySelector('#boss-hp');
const badgesEl = document.querySelector('#status-badges');

const scene = new THREE.Scene(); scene.background = new THREE.Color('#83b7c2'); scene.fog = new THREE.FogExp2('#9dc8c3', .0022);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 1200);
scene.add(camera);
function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    root.innerHTML = '<div class="panel"><section class="card"><h1>Графіка недоступна</h1><p>Для гри потрібен WebGL 2. Увімкни апаратне прискорення або відкрий гру в іншому браузері.</p><button class="btn">Спробувати знову</button></section></div>';
    root.querySelector('button').onclick = () => location.reload();
    throw error;
  }
}
const renderer = createRenderer();
renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
root.prepend(renderer.domElement);

const ambient = new THREE.HemisphereLight('#d8eeff', '#c8997c', 1.75);
scene.add(ambient);
const sun = new THREE.DirectionalLight('#fff1cb', 3.1); sun.position.set(-100, 150, 75); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + worldRandom() * (b - a);
function reserved(x, z) {
  if ([[0, 0, 12], [18, 5, 13], [-60, -24, 16], [24, -12, 6]].some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) return true;
  return locations.some(p => Math.hypot(x - p.x, z - p.z) < 13);
}

const island = createIsland(); scene.add(island);
const ocean = createOcean(); scene.add(ocean);
const daylight = createDayCycle(scene, ocean, sun, ambient);
const mountains = mountainRange(750, 144, '#475867', 1041, true);
mountains.position.y = -10;
scene.add(mountains);
const meadow = createMeadow(scene, state.seed);

// Expanded forest & rocks across the 290m island (spatial hash grid keeps FPS high)
const MAX_TREES = 550, MAX_ROCKS = 240;
const pineGeometry = createPineGeometries(), trunkG = pineGeometry.trunk, crownG = pineGeometry.crown, rockG = createRockGeometry();
const trees = [], rocks = [], solidBoxes = [];
const trunkMat = forestMaterial(), leafMat = forestMaterial();
const rockMat = forestMaterial();
const trunk = new THREE.InstancedMesh(trunkG, trunkMat, MAX_TREES);
const crowns = new THREE.InstancedMesh(crownG, leafMat, MAX_TREES);
const stones = new THREE.InstancedMesh(rockG, rockMat, MAX_ROCKS);
trunk.castShadow = crowns.castShadow = stones.castShadow = true;
trunk.receiveShadow = crowns.receiveShadow = stones.receiveShadow = true;
const dummy = new THREE.Object3D(); let tc = 0, sc = 0;

for (let i = 0; i < MAX_TREES; i++) {
  const x = rand(-276, 276), z = rand(-276, 276), y = terrain(x, z);
  if (y < 3 || y > 23 || Math.hypot(x, z) > 275 || reserved(x, z)) continue;
  plantTree(x, y, z, rand(.72, 1.4), rand(0, Math.PI * 2), rand(.8, 1.2));
}
function plantTree(x, y, z, s, yaw, height) {
  y = ground(x, z);
  dummy.position.set(x, y + 1.7 * s, z); dummy.scale.setScalar(s); dummy.rotation.y = yaw; dummy.updateMatrix();
  trunk.setMatrixAt(tc, dummy.matrix); dummy.position.y = y + 5 * s; dummy.scale.set(s, height * s, s); dummy.updateMatrix();
  crowns.setMatrixAt(tc, dummy.matrix);
  crowns.setColorAt(tc, new THREE.Color().setHSL(.18 + .112 * Math.sin(tc * 3), .38, .746 + .163 * Math.sin(tc * 2.4)));
  trees.push({ id: `tree-${tc}`, x, z, y, hp: 5, alive: true, index: tc++, radius: .45 * s });
}
for (let i = 0; i < MAX_ROCKS; i++) {
  const x = rand(-272, 272), z = rand(-272, 272), y = terrain(x, z);
  if (y < 3 || y > 23 || Math.hypot(x, z) > 272 || reserved(x, z)) continue;
  const sx = rand(.6, 1.55), sy = rand(.45, 1.05), sz = rand(.6, 1.5);
  placeBoulder(x, y, z, sx, sy, sz, rand(-.2, .2), rand(0, 6), rand(-.2, .2));
}
function placeBoulder(x, y, z, sx, sy, sz, rx, ry, rz) {
  y = ground(x, z);
  dummy.position.set(x, y + .41 * sy, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, rz); dummy.updateMatrix();
  stones.setMatrixAt(sc, dummy.matrix);
  const rad = Math.max(sx, sz) * 1.0 + 0.2;
  const topY = y + sy * 1.384;
  rocks.push({ id: `rock-${sc}`, x, z, y, topY, hp: 4, index: sc++, radius: rad, sy });
}
// Append after the original two passes so every existing harvest ID stays stable.
if (state.grove) {
  const random = seededRandom(state.seed ^ 19381);
  const grove = [[-4.6,-5,1.23],[4.86,-8.6,.99],[-8,-11,1.36],[8.55,-5.5,1.49],
    [-12,1,1.46],[-6,5,.94],[-9.5,6,1.23],[7,4,.87],[4,9,1.24]];
  for (let i = 0; i < 142; i++) {
    const x = (random() - .5) * 111, z = (random() - .5) * 98;
    if (reserved(x, z) || Math.abs(x) < 3 || terrain(x, z) < 21 || grove.some(([a,b]) => Math.hypot(a-x,b-z) < 3.8)) continue;
    grove.push([x, z, .76 + random() * .86]);
  }
  for (const [x,z,s] of grove) {
    if (tc < MAX_TREES && !trees.some(t => Math.hypot(x-t.x,z-t.z) < 3.1) && !rocks.some(r => Math.hypot(x-r.x,z-r.z) < r.radius + 1))
      plantTree(x, terrain(x,z), z, s, random() * 6, .94 + random() * .24);
  }
  for (const [x,z,s] of [[2.87,-4.5,.86],[-7,-3,1.32],[6.5,-9,1],[-3,-10,.65],[-7,2,1.13],[8,1,.93]])
    if (sc < MAX_ROCKS) placeBoulder(x, terrain(x,z), z, s, .82, s, .08, random()*6, .17);
}
trunk.count = crowns.count = tc; stones.count = sc;
scene.add(trunk, crowns, stones);
trunk.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = stones.instanceMatrix.needsUpdate = true;
trunk.computeBoundingSphere(); crowns.computeBoundingSphere(); stones.computeBoundingSphere();

// 2D spatial hash grid for O(1) tree/rock collision lookups
const GRID_SIZE = 16;
const treeGrid = new Map(), rockGrid = new Map();
const cellKey = (cx, cz) => `${cx},${cz}`;
function rebuildSpatialGrid() {
  treeGrid.clear(); rockGrid.clear();
  for (const t of trees) {
    if (!t.alive) continue;
    const k = cellKey(Math.floor(t.x / GRID_SIZE), Math.floor(t.z / GRID_SIZE));
    let arr = treeGrid.get(k); if (!arr) { arr = []; treeGrid.set(k, arr); }
    arr.push(t);
  }
  for (const r of rocks) {
    const k = cellKey(Math.floor(r.x / GRID_SIZE), Math.floor(r.z / GRID_SIZE));
    let arr = rockGrid.get(k); if (!arr) { arr = []; rockGrid.set(k, arr); }
    arr.push(r);
  }
}
function nearbyGrid(grid, x, z) {
  const cx = Math.floor(x / GRID_SIZE), cz = Math.floor(z / GRID_SIZE), out = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const arr = grid.get(cellKey(cx + dx, cz + dz));
    if (arr) for (let i = 0; i < arr.length; i++) out.push(arr[i]);
  }
  return out;
}

function addSolid(x, z, halfX, halfZ, yaw = 0, topY = 999) { solidBoxes.push({ x, z, halfX, halfZ, yaw, topY }); }
function worldBlocked(x, z, y, ignore = null) {
  if (!validLand(x, z)) return true;
  for (const o of nearbyGrid(treeGrid, x, z)) if (o.alive && Math.hypot(x - o.x, z - o.z) < .5 + o.radius) return true;
  for (const o of nearbyGrid(rockGrid, x, z)) {
    // Allow jumping cleanly OVER rocks when player is above rock top!
    if (y < o.topY - 0.25 && Math.hypot(x - o.x, z - o.z) < .52 + o.radius) return true;
  }
  for (const b of solidBoxes) if (Math.abs(x - b.x) < b.halfX + b.halfZ + 1 && Math.abs(z - b.z) < b.halfX + b.halfZ + 1 && y < (b.topY ?? 999) && insideBox(x, z, b)) return true;
  for (const b of state.structures) if (b !== ignore && buildingBoxes(b).some(box => y < box.y + box.height && y + 1.9 > box.y && insideBox(x, z, box))) return true;
  return false;
}
function blockedAt(x, z, y = player.y) {
  if (state.cave) return !caveWalkable(x, z);
  return worldBlocked(x, z, y) || enemies.some(e => e.alive && !e.isAnimal && Math.hypot(x - e.x, z - e.z) < (e.isBoss ? 2.2 : 1.15) && Math.abs(y - terrain(e.x, e.z)) < 2.2);
}

function placeLandmark(model, x, y, z) {
  model.position.set(x, y, z); scene.add(model);
  for (const b of model.userData.colliders || []) addSolid(x + b.x, z + b.z, b.halfX, b.halfZ, 0, y + 3.5);
  return model;
}
const campX = 18, campZ = 5, campY = terrain(campX, campZ); placeLandmark(createShelter(), campX, campY, campZ);
const caveX = -60, caveZ = -24, caveY = terrain(caveX, caveZ); placeLandmark(createCave(), caveX, caveY, caveZ);
const crystal = createCrystal(); crystal.position.set(caveX + 4, caveY + 1, caveZ - 4); scene.add(crystal);
const caveLight = new THREE.PointLight('#54e9d1', 25, 20); caveLight.position.copy(crystal.position); scene.add(caveLight);
const ruinX = -30, ruinZ = 37, ruinY = terrain(ruinX, ruinZ); placeLandmark(createRuins(), ruinX, ruinY, ruinZ);

for (const p of locations.filter(p => p.id !== 'ruins')) {
  const lx = p.id === 'wreck' ? p.x + 6 : p.x;
  const ly = p.id === 'wreck' ? -.5 : p.id === 'dock' ? .4 : terrain(p.x, p.z);
  placeLandmark(createAdventureLandmark(p.id), lx, ly, p.z);
}
const passages = createCavePassages();
const minerals = caveDetails();
passages.add(minerals); passages.position.set(caveX, caveY, caveZ); scene.add(passages);

// World loot chests across the island with rarity tiers
const chestSpecs = [
  { id: 'c-ruins', x: ruinX + 2, z: ruinZ + 2, tier: 'rare' },
  { id: 'c-wreck', x: 277, z: 10, tier: 'rare' },
  { id: 'c-camp', x: 96, z: -46, tier: 'common' },
  { id: 'c-mil1', x: 18, z: -185, tier: 'epic' },
  { id: 'c-mil2', x: 24, z: -181, tier: 'rare' },
  { id: 'c-village', x: -165, z: 118, tier: 'common' },
  { id: 'c-bunker', x: 175, z: 139, tier: 'legendary' },
  { id: 'c-dock', x: -266, z: -65, tier: 'common' },
  { id: 'c-hunters', x: 137, z: -94, tier: 'rare' },
  { id: 'c-crater', x: -143, z: -173, tier: 'epic' },
];
const worldChests = chestSpecs.map(spec => {
  const model = createLootChest(spec.tier);
  const y = spec.id === 'c-dock' ? .75 : terrain(spec.x, spec.z);
  model.position.set(spec.x, y, spec.z);
  scene.add(model);
  return { ...spec, y, model, cooldown: 0 };
});

const weatherEffects = createWeather(scene);

const startX = saved?.player.x ?? 0, startZ = saved?.player.z ?? 0;
const startRegion = islandAt(startX, startZ);
const player = {
  x: startX, z: startZ, y: 0, vy: 0,
  yaw: state.cave ? Math.PI / 2 : startRegion ? -Math.PI / 2 : 0,
  pitch: startRegion?.id === 'snow' ? -.145 : .185,
  dist: 7.13, ground: true, jumps: 0, coyote: 0,
};
function floorAt(x, z, curY = player.y) {
  if (state.cave) return caveY - 5;
  let y = ground(x, z);
  if (Math.abs(x - campX) <= 4.5 && Math.abs(z - campZ) <= 4) y = Math.max(y, campY + .35);
  for (const b of state.structures) {
    if (b.type === 'floor' && Math.abs(x - b.x) <= 2.08 && Math.abs(z - b.z) <= 2.08) y = Math.max(y, b.y + 0.28);
    if (b.type === 'roof' && Math.abs(x - b.x) <= 2.08 && Math.abs(z - b.z) <= 2.08 && curY >= b.y + 2.95) y = Math.max(y, b.y + 3.3);
  }
  // Standable rock tops when jumping onto/over rocks
  for (const r of nearbyGrid(rockGrid, x, z)) {
    if (curY >= r.topY - 0.6 && Math.hypot(x - r.x, z - r.z) < r.radius + 0.3) {
      y = Math.max(y, r.topY);
    }
  }
  return y;
}

const avatar = createCharacter();
scene.add(avatar);

// Rich island population: 24 regular enemies + 6 wildlife animals + 5 unique Bosses!
const enemyConfigs = [
  // Regular hostiles spread across the expanded 290m island
  { type: 'scout', x: -34, z: -12, hp: 10, maxHp: 10, attackDmg: 5, scale: .9, tint: '#548760', name: 'Розвідник' },
  { type: 'warrior', x: 56, z: 34, hp: 18, maxHp: 18, attackDmg: 8, scale: 1.05, tint: '#46494d', name: 'Воїн пітьми' },
  { type: 'scout', x: -82, z: 14, hp: 10, maxHp: 10, attackDmg: 5, scale: .9, tint: '#548760', name: 'Розвідник' },
  { type: 'shaman', x: 77, z: -62, hp: 16, maxHp: 16, attackDmg: 9, scale: 1.0, tint: '#663b91', name: 'Шаман бурі' },
  { type: 'berserker', x: 8, z: -98, hp: 32, maxHp: 32, attackDmg: 14, scale: 1.35, tint: '#9c2424', name: 'Берсерк' },
  { type: 'stalker', x: -45, z: 85, hp: 14, maxHp: 14, attackDmg: 10, scale: .95, tint: '#192638', name: 'Нічний мисливець' },
  { type: 'warrior', x: 105, z: 57, hp: 18, maxHp: 18, attackDmg: 8, scale: 1.05, tint: '#46494d', name: 'Воїн пітьми' },
  { type: 'shaman', x: -115, z: -30, hp: 16, maxHp: 16, attackDmg: 9, scale: 1.0, tint: '#663b91', name: 'Шаман бурі' },
  { type: 'berserker', x: 34, z: 112, hp: 32, maxHp: 32, attackDmg: 14, scale: 1.35, tint: '#9c2424', name: 'Берсерк' },
  { type: 'sniper', x: 14, z: -175, hp: 16, maxHp: 16, attackDmg: 9, scale: 1.0, tint: '#5a5f43', name: 'Стрілець-мародер' },
  { type: 'sniper', x: 25, z: -190, hp: 16, maxHp: 16, attackDmg: 9, scale: 1.0, tint: '#5a5f43', name: 'Стрілець-мародер' },
  { type: 'warrior', x: 165, z: 128, hp: 20, maxHp: 20, attackDmg: 9, scale: 1.05, tint: '#46494d', name: 'Охоронець бункера' },
  { type: 'sniper', x: 182, z: 140, hp: 16, maxHp: 16, attackDmg: 9, scale: 1.0, tint: '#5a5f43', name: 'Стрілець-мародер' },
  { type: 'scout', x: -160, z: 110, hp: 10, maxHp: 10, attackDmg: 5, scale: .9, tint: '#548760', name: 'Розвідник' },
  { type: 'berserker', x: -172, z: 126, hp: 32, maxHp: 32, attackDmg: 14, scale: 1.35, tint: '#9c2424', name: 'Берсерк' },
  { type: 'shaman', x: -140, z: -165, hp: 18, maxHp: 18, attackDmg: 10, scale: 1.0, tint: '#663b91', name: 'Шаман бурі' },
  { type: 'stalker', x: -152, z: -182, hp: 15, maxHp: 15, attackDmg: 10, scale: .95, tint: '#192638', name: 'Нічний мисливець' },
  { type: 'warrior', x: 245, z: 15, hp: 18, maxHp: 18, attackDmg: 8, scale: 1.05, tint: '#46494d', name: 'Воїн пітьми' },
  { type: 'scout', x: -230, z: -60, hp: 10, maxHp: 10, attackDmg: 5, scale: .9, tint: '#548760', name: 'Розвідник' },
  { type: 'stalker', x: 130, z: -88, hp: 14, maxHp: 14, attackDmg: 10, scale: .95, tint: '#192638', name: 'Нічний мисливець' },
  { type: 'berserker', x: -95, z: 210, hp: 32, maxHp: 32, attackDmg: 14, scale: 1.35, tint: '#9c2424', name: 'Берсерк' },
  { type: 'warrior', x: 95, z: -220, hp: 18, maxHp: 18, attackDmg: 8, scale: 1.05, tint: '#46494d', name: 'Воїн пітьми' },
  { type: 'sniper', x: -200, z: -10, hp: 16, maxHp: 16, attackDmg: 9, scale: 1.0, tint: '#5a5f43', name: 'Стрілець-мародер' },
  { type: 'shaman', x: 205, z: -90, hp: 18, maxHp: 18, attackDmg: 10, scale: 1.0, tint: '#663b91', name: 'Шаман бурі' },
  // Realistic Wildlife (Deer, Boar, Wolf)
  { type: 'deer', isAnimal: true, x: 45, z: -20, hp: 10, maxHp: 10, attackDmg: 0, scale: .75, tint: '#b58453', name: 'Олень' },
  { type: 'deer', isAnimal: true, x: 120, z: -105, hp: 10, maxHp: 10, attackDmg: 0, scale: .75, tint: '#b58453', name: 'Олень' },
  { type: 'deer', isAnimal: true, x: -95, z: 75, hp: 10, maxHp: 10, attackDmg: 0, scale: .75, tint: '#b58453', name: 'Олень' },
  { type: 'boar', isAnimal: true, x: -45, z: -65, hp: 14, maxHp: 14, attackDmg: 6, scale: .72, tint: '#5c4132', name: 'Дикий кабан' },
  { type: 'boar', isAnimal: true, x: 145, z: 45, hp: 14, maxHp: 14, attackDmg: 6, scale: .72, tint: '#5c4132', name: 'Дикий кабан' },
  { type: 'wolf', isAnimal: true, x: -120, z: 160, hp: 12, maxHp: 12, attackDmg: 8, scale: .68, tint: '#78828a', name: 'Вовк' },
  // 5 Unique Bosses!
  { type: 'boss', bossType: 'golem', x: 50, z: 50, hp: 110, maxHp: 110, attackDmg: 20, scale: 2.3, tint: '#191624', name: 'Стародавній голем', isBoss: true },
  { type: 'boss', bossType: 'pyro', x: -50, z: 50, hp: 130, maxHp: 130, attackDmg: 18, scale: 2.1, tint: '#7a1805', name: 'Володар полум’я', isBoss: true },
  { type: 'boss', bossType: 'reaper', x: 50, z: -50, hp: 105, maxHp: 105, attackDmg: 18, scale: 2.0, tint: '#122238', name: 'Жнець бурі', isBoss: true },
  { type: 'boss', bossType: 'commander', x: 18, z: -185, hp: 120, maxHp: 120, attackDmg: 16, scale: 1.75, tint: '#2d3624', name: 'Командир мародерів', isBoss: true },
  { type: 'boss', bossType: 'brood', x: -145, z: -175, hp: 140, maxHp: 140, attackDmg: 18, scale: 2.2, tint: '#2a4a24', name: 'Королева печер', isBoss: true },
];

enemyConfigs.push(...[[-25, 45], [70, 45], [-145, 90]].map(([x,z]) => ({ type: 'bird', isAnimal: true, x, z, hp: 4, maxHp: 4, attackDmg: 0, scale: 1, tint: '#ffffff', name: 'Мартин' })));
const characterModels = new Map();
const enemies = enemyConfigs.map((cfg, i) => {
  const kind = cfg.bossType || cfg.type;
  if (!characterModels.has(kind)) characterModels.set(kind, cfg.isAnimal ? createWildlife(cfg.type) : createCharacter({ enemy: true, accent: cfg.tint }));
  const group = characterModels.get(kind).clone();
  const e = { ...cfg, spawnX: cfg.x, spawnZ: cfg.z, alive: !cfg.isBoss, respawn: 0, phase: i * 1.8, group };
  group.scale.setScalar(cfg.scale);
  if (e.type === 'warrior' && i === 1) {
    const cache = createCrystal(); cache.scale.setScalar(.6); cache.position.set(cfg.x + 2, terrain(cfg.x + 2, cfg.z), cfg.z); scene.add(cache); e.cache = cache; e.cacheOre = 3;
  }
  const previous = state.enemyState[i]; if (previous) Object.assign(e, previous);
  if (e.cache) e.cache.visible = e.cacheOre > 0;
  if (e.isBoss) {
    const col = cfg.bossType === 'pyro' ? '#ff4400' : cfg.bossType === 'reaper' ? '#4488ff' : cfg.bossType === 'brood' ? '#44ff44' : cfg.bossType === 'commander' ? '#ffcc44' : '#ff8800';
    const bossGlow = new THREE.PointLight(col, 9, 18); bossGlow.position.y = 2.5; group.add(bossGlow);
    if (!previous) e.alive = false;
  }
  group.position.set(e.x, ground(e.x, e.z), e.z); group.visible = e.alive; scene.add(group);
  return e;
});

const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
const clearedForStory = o => locations.some(p => p.id !== 'ruins' && Math.hypot(o.x - p.x, o.z - p.z) < 12);
for (const t of trees) if (state.harvested.includes(t.id) || clearedForStory(t)) { t.alive = false; trunk.setMatrixAt(t.index, hiddenMatrix); crowns.setMatrixAt(t.index, hiddenMatrix); }
for (let i = rocks.length - 1; i >= 0; i--) if (state.harvested.includes(rocks[i].id) || clearedForStory(rocks[i])) { stones.setMatrixAt(rocks[i].index, hiddenMatrix); rocks.splice(i, 1); }
rebuildSpatialGrid();

player.y = floorAt(player.x, player.z, 50);
avatar.position.set(player.x, player.y, player.z);

const animations = createAnimations({ scene, avatar, enemies, trunk, crowns, stones, trees, rocks, camp: new THREE.Vector3(campX, campY + .35, campZ) });
const buildings = new Map();
function addBuilding(record) {
  const object = createBuilding(record.type); object.position.set(record.x, record.y, record.z); object.rotation.y = record.yaw;
  if (['door', 'reinforcedDoor'].includes(record.type)) object.getObjectByName('door-leaf').rotation.y = record.open ? -Math.PI / 2 : 0;
  animations.applyTextures(object); scene.add(object); buildings.set(record, object); return object;
}
const equipment = equipModels(avatar);
const fpWeapon = createFirstPersonWeapon(camera);
animations.applyTextures(avatar); animations.applyTextures(camera);
equipment.update(state);
state.structures.forEach(addBuilding);

const spring = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, .18, 24), new THREE.MeshStandardMaterial({ color: '#55cbd1', roughness: .15, metalness: .3 }));
spring.position.set(24, terrain(24, -12) + .12, -12); scene.add(spring);
const torchLight = new THREE.PointLight('#ffae58', 0, 20); scene.add(torchLight);
const muzzleLight = new THREE.PointLight('#ffdd55', 0, 20); scene.add(muzzleLight);

// Shared geometries/materials for projectiles & slam waves (prevents allocations & boosts FPS)
const sharedBulletGeo = new THREE.CylinderGeometry(.032, .032, .85, 6);
const sharedBulletMat = new THREE.MeshBasicMaterial({ color: '#ffee55' });
const sharedEnemyBulletMat = new THREE.MeshBasicMaterial({ color: '#ff5522' });
const sharedArrowGeo = new THREE.CylinderGeometry(.025, .025, .8, 5);
const sharedArrowMat = new THREE.MeshStandardMaterial({ color: '#e3ca9f' });
const sharedOrbGeo = new THREE.SphereGeometry(.24, 8, 8);
const sharedFireMat = new THREE.MeshBasicMaterial({ color: '#ff5500' });
const sharedMagicMat = new THREE.MeshBasicMaterial({ color: '#bb44ff' });
const sharedPoisonMat = new THREE.MeshBasicMaterial({ color: '#44ee44' });
const shockwaves = [];

const keys = new Set();
let pointer = false, mouseDown = false, aiming = false, aimBlend = 0, recoilPitch = 0;
let elapsed = 0, selected = 0, hitCooldown = 0, toastTimer = 0, saveTimer = 0, uiTimer = 0, stepTimer = 0;
let menuKind = 'start', activeChest = null, buildType = null, buildYaw = 0, preview = null, candidate = null, invalidPlacement = '', lastHud = '', bindingAction = null;
let inventoryQuery = '', inventoryCategory = 'all', craftCount = 1;
let weather = 'clear', weatherTimer = 110;
const projectiles = [];

const compass = document.createElement('div'); compass.className = 'compass'; document.querySelector('.ui').append(compass);
const controls = document.createElement('div'); controls.className = 'controls'; document.querySelector('.ui').append(controls);

function notify(text) { toast.textContent = boundText(text); toast.classList.add('show'); toastTimer = 3.5; }
function boundText(text) {
  const actions = { WASD: 'forward', Shift: 'sprint', Esc: 'pause', E: 'interact', I: 'inventory', Q: 'craft', B: 'build', R: 'rotate', M: 'map', P: 'marker', X: 'use', F: 'torch', V: 'dismantle', G: 'cycle', 'Пробіл': 'jump' };
  return text.replace(/WASD|Shift|Esc|\b[EIQBRMPXFVG]\b|Пробіл/g, key => key === 'WASD' ? ['forward', 'left', 'back', 'right'].map(a => keyName(state.settings.bindings[a])).join(' / ') : keyName(state.settings.bindings[actions[key]]));
}
function held(action) { return touch.moving.has(action) || keys.has(state.settings.bindings[action]); }
function isKey(action, code) { return state.settings.bindings[action] === code; }
function atShore() { return !state.cave && (islandAt(player.x, player.z) ? Math.hypot(player.x - islandAt(player.x, player.z).x, player.z - islandAt(player.x, player.z).z) > 55 : Math.hypot(player.x, player.z) > 272); }
function nearbyLocation() { return !state.cave && locations.find(p => Math.hypot(player.x - p.x, player.z - p.z) < 6); }
function collectWater() {
  if (!state.flask) { notify('Спершу виготов флягу в меню створення предметів'); return; }
  const available = flaskSpace(state);
  if (available <= 0) { notify('Фляга повна'); return; }
  state.dirtyWater += available; notify(`Набрано ${available} порцій води. Очисть її біля багаття`); saveGame(); refresh();
}
function updateGardenModels() {
  for (const [record, model] of buildings) if (record.type === 'garden') {
    const plants = model.getObjectByName('crops'); plants.visible = !!record.planted;
    plants.scale.y = .2 + (record.growth || 0) / (crops[record.crop]?.duration || 120) * .8;
    plants.traverse(o => { if (o.isMesh) o.material.color.set(record.crop === 'corn' ? '#d3bd55' : record.crop === 'carrot' ? '#71aa4b' : '#80b955'); });
  }
  passages.getObjectByName('story-artifact').visible = !state.artifact;
}
function button(action, text, extra = '') { return `<button class="btn" data-action="${action}" ${extra}>${text}</button>`; }
function nearFire() { return !state.cave && (islands.some(i => Math.hypot(player.x - (i.x - 53), player.z - (i.z + 8)) < 5) || Math.hypot(player.x - campX, player.z - campZ) < 7 || state.structures.some(b => b.type === 'campfire' && Math.hypot(player.x - b.x, player.z - b.z) < 4.5)); }
function nearbyBuilding(type) { return state.structures.filter(b => (!type || b.type === type) && Math.hypot(player.x - b.x, player.z - b.z) < 3.6).sort((a, b) => Math.hypot(player.x - a.x, player.z - a.z) - Math.hypot(player.x - b.x, player.z - b.z))[0]; }
function insideShelter() { return state.structures.some(b => b.type === 'roof' && Math.abs(player.x - b.x) < 2.2 && Math.abs(player.z - b.z) < 2.2 && player.y < b.y + 3.0); }
function armorText() { return state.exoArmor ? 'Екзоброня (−85% шкоди)' : state.heavyArmor ? 'Важка (−75% шкоди)' : state.armor ? 'Звичайна (−40% шкоди)' : 'немає'; }
function itemCategory(k) {
  if (resources.includes(k)) return 'resources';
  if (weaponKeys.includes(k) || ['armor', 'heavyArmor', 'exoArmor', 'torch', 'flask', 'rod'].includes(k)) return 'equipment';
  if (buildingTypes.includes(k) || k === 'boat') return 'buildings';
  return 'supplies';
}
function inventoryItems() {
  return Object.keys(labels).filter(k => state[k] > 0 && (inventoryCategory === 'all' || itemCategory(k) === inventoryCategory) && labels[k].toLocaleLowerCase('uk').includes(inventoryQuery.toLocaleLowerCase('uk')))
    .map(k => `<div class="item"><span>${labels[k]}${weaponKeys.includes(k) ? ` · міцність ${state.durability[k] ?? 100}%` : ''}</span><b>${state[k]}</b></div>`).join('') || '<p>Предметів не знайдено</p>';
}
function inventory() {
  return `<div class="inventory-tools"><input id="inventory-search" type="search" aria-label="Пошук в інвентарі" placeholder="Пошук предметів"><select id="inventory-category" aria-label="Категорія"><option value="all">Усі предмети</option><option value="resources">Ресурси</option><option value="equipment">Спорядження</option><option value="buildings">Будівництво</option><option value="supplies">Припаси</option></select></div><div class="inventory" id="inventory-items">${inventoryItems()}</div><p>Фляга: ${state.flask ? `${state.dirtyWater + state.cleanWater}/4 порцій` : 'ще не виготовлено'} · Броня: ${armorText()}</p>`;
}
function stationContext() { return { fire: nearFire(), workbench: expansionUI.nearStation('workbench'), furnace: expansionUI.nearStation('furnace') }; }
const expansionUI = createExpansionUI({ state, player, labels, weaponKeys, button, notify, saveGame, openMenu, renderMenu, start, terrain, loadSave,
  reload() { suppressExitSave = true; location.reload(); },
  rebuildBuilding(record) { const old = buildings.get(record); if (old) scene.remove(old); buildings.delete(record); addBuilding(record); },
  travel(x, z) { player.yaw = -Math.PI / 2; player.pitch = islandAt(x,z)?.id === 'snow' ? -.145 : .095; player.x = x; player.z = z; player.y = terrain(x,z); player.vy = 0; player.ground = true; player.jumps = 0; avatar.position.set(x,player.y,z); }
});
const expansionWorld = createExpansionWorld(scene, expansionUI.npcs, addSolid, state.structures);


let drawTitle = null;
let hasPlayed = Boolean(saved);
const navigation = setupSite(card, () => drawTitle, renderMenu);
function showSite() {
  drawTitle ??= createTitleScene(animations.applyTextures);
  openMenu('start');
}
function openMenu(kind) {
  touch.reset();
  if (kind !== 'settings') bindingAction = null;
  menuKind = kind; card.scrollTop = 0; state.paused = true; mouseDown = false; aiming = false; keys.clear(); audio.pause(); panel.classList.remove('hidden'); document.exitPointerLock?.();
  renderMenu();
}
function renderMenu() {
  panel.dataset.menu = menuKind;
  let html = '';
  if (menuKind === 'shore') html = `<h1>Морський берег</h1><p>Вудка: ${state.rod ? 'є' : 'потрібно виготовити'} · Наживка: ${state.bait} · Сира риба: ${state.rawFish}</p><p>Закинь вудку й залишайся біля берега 6 секунд. Рибу готуй біля багаття.</p>${button('fish', 'Закинути вудку', !state.rod || !state.bait || state.fishing ? 'disabled' : '')}${button('water', 'Набрати воду')}${button('resume', 'Повернутися')}`;
  if (menuKind === 'victory') html = `<div class="eyebrow">СИГНАЛ ПОЧУТО</div><h1>Тебе врятовано!</h1><p>Острів досліджено, босів переможено, а радіостанцію відновлено. Експедиція завершилася на ${state.day}-й день.</p>${button('resume', 'Продовжити виживання')}${button('confirm-new', 'Новий острів')}`;
  if (menuKind === 'start') {
    drawTitle.setView(navigation.site.page, navigation.site.entry.id);
    document.title = navigation.site.page === 'home'
      ? 'FORTINEX — Виживання у відкритому світі'
      : navigation.site.entry.name + ' · FORTINEX';
    html = titleMenu(navigation.site, hasPlayed, state.settings.volume);
  }
  if (menuKind === 'guide') html = guideMenu(state.settings.bindings, keyName);
  if (menuKind === 'confirm-new') html = `<h1>Новий острів</h1><p>Поточний острів і весь прогрес на ньому буде видалено. Решта збережень залишаться без змін.</p><div class="actions">${button('saves', 'Скасувати')}${button('new', 'Створити острів')}</div>`;
  if (menuKind === 'pause') html = pauseMenu(state.day);
  if (menuKind === 'inventory') {
    const ownedWeapons = weaponKeys.filter(k => state[k] > 0);
    const ownedFoodMed = ['berries', 'cookedMeat', 'cookedFish', 'vegetables', 'carrot', 'corn', 'cannedFood', 'cleanWater', 'dirtyWater', 'bandage', 'medkit'].filter(k => state[k] > 0);
    html = `<h1>Інвентар</h1>${inventory()}`;
    if (ownedWeapons.length) html += `<h2>Зброя та інструменти (G — перемкнути)</h2><div class="actions">${ownedWeapons.map(k => button(`equip:${k}`, `${state.equipped === k ? '✓ ' : ''}${labels[k]}`)).join('')}${button('equip:hands', `${state.equipped === 'hands' ? '✓ ' : ''}Руки`)}</div>`;
    if (ownedFoodMed.length) html += `<h2>Їжа та ліки</h2><div class="actions">${ownedFoodMed.map(k => button(`eat:${k}`, `${labels[k]} (${state[k]})`)).join('')}</div>`;
    html += `<h2>Ремонт біля верстака</h2><p>Кожен предмет потребує 2 одиниць деревини й 1 одиниці руди.</p>${ownedWeapons.map(k => button(`repair:${k}`, `${labels[k]} · ${state.durability[k] ?? 100}%`, (state.durability[k] ?? 100) >= 100 || !expansionUI.nearStation('workbench') ? 'disabled' : '')).join('')}${button('skills', 'Навички')}<p>Натисни на предмет, щоб використати його або вдягнути. ${button('resume', 'Повернутися · I')}</p>`;
  }
  if (menuKind === 'craft' || menuKind === 'fire') {
    const context = stationContext(), keys = Object.keys(recipes).filter(k => menuKind !== 'fire' || recipes[k].fire);
    html = `<h1>Створення предметів</h1><p>Верстак: ${context.workbench ? 'поруч' : 'далеко'} · Плавильня: ${context.furnace ? 'поруч' : 'далеко'} · Багаття: ${context.fire ? 'поруч' : 'далеко'}</p><p>Матеріали списуються під час додавання. Черга рухається під час гри. Для роботи на верстаті залишайся поруч. Скасування повертає матеріали.</p><label class="setting">Кількість <select id="craft-count">${[1,5,10].map(n => `<option value="${n}" ${craftCount === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="recipes">${keys.map(k => {
      const r = recipes[k], count = r.unique ? 1 : craftCount, reason = craftReason(state, k, context.fire, context);
      const missing = missingMaterials(state, r, count);
      return button(`craft:${k}`, `${labels[k]} ×${(r.amount || 1) * count}<small>${Object.entries(r.cost).map(([item,n]) => `${labels[item]} ${n * count}`).join(' · ')}${r.station ? ` · ${labels[r.station]}` : ''}</small>${missing.length ? `<small>Бракує: ${missing.map(([k,n]) => `${labels[k]} ${n}`).join(' · ')}</small>` : ''}${reason ? `<small>${reason}</small>` : ''}`, reason || missing.length || state.craftQueue.length + count > 20 ? 'disabled' : '');
    }).join('')}</div><h2>Черга ${state.craftQueue.length}/20</h2>${state.craftQueue.map((q, i) => `<div class="storage-row"><span>${labels[q.key]} · ${Math.ceil(q.remaining)} с${i === 0 ? ' · наступний' : ''}</span>${button(`cancel-craft:${i}`, 'Скасувати')}</div>`).join('') || '<p>Черга порожня</p>'}${inventory()}${button('resume', 'Продовжити виробництво · Q')}`;
  }
  if (menuKind === 'build') html = `<h1>Будівництво</h1><p>Спершу виготов набір у Q. Підлога задає сітку 4 × 4 м, стіни й двері стають на її край. Щоб розібрати споруду й повернути ресурси, натисни V.</p><div class="recipes">${buildingTypes.map(k => button(`build:${k}`, `${labels[k]} <small>Наборів: ${state[k]}</small>`, state[k] ? '' : 'disabled')).join('')}</div><p>Зелений контур показує вільне місце, червоний позначає перешкоду. R — повернути на 90°. B — завершити.</p>${button('upgrade-nearby', 'Поліпшити найближчу стіну або двері')}${button('craft', 'Виготовити набори')}${button('resume', 'Повернутися')}`;
  if (menuKind === 'dead') html = `<div class="eyebrow">ПОДОРОЖ ТРИВАЄ</div><h1>Тебе перемогли</h1><p>${state.spawn ? 'Відродження біля твого ліжка.' : 'Збудуй ліжко й активуй його клавішею E, щоб зберегти місце відродження.'} Інвентар і база зберігаються.</p>${button('respawn', 'Відродитися')}`;
  if (menuKind === 'settings') html = settingsMenu(state.settings, bindingAction);
  if (menuKind === 'map') html = `<h1>Мапа острова</h1>${mapMarkup()}<p>На мапі позначено базу, бункер, село, пристань, кратер, руїни й печеру. Біла крапка показує твоє місце.</p><div class="actions">${button('marker', 'Позначити моє місце')}${button('clear-markers', 'Очистити позначки')}${button('resume', 'Повернутися · M')}</div>`;
  if (menuKind === 'chest' && activeChest) {
    html = `<h1>Скриня</h1><p>Кожне натискання переносить одну одиницю.</p>${button('store-all', 'Скласти всі ресурси')}<div class="storage">${['ingot', 'crystal', 'sulfur', 'herbs', 'fertilizer', 'carrotSeeds', 'cornSeeds', 'carrot', 'corn', 'wood', 'stone', 'ore', 'scrap', 'leather', 'berries', 'meat', 'cookedMeat', 'cannedFood', 'rawFish', 'cookedFish', 'seeds', 'vegetables', 'bait', 'dirtyWater', 'cleanWater', 'arrows', 'bullets', 'bandage', 'medkit'].map(k => `<div class="storage-row"><span>${labels[k]}<small>При собі: ${state[k]} · У скрині: ${activeChest.items[k] || 0}</small></span>${button(`store:${k}`, '→', state[k] ? '' : 'disabled')}${button(`take:${k}`, '←', activeChest.items[k] ? '' : 'disabled')}</div>`).join('')}</div>${button('resume', 'Повернутися')}`;
  }
  html = expansionUI.menu(menuKind) ?? html;
  if (menuKind === 'saves') html = saveMenu();
  const back = ['settings', 'saves', 'guide'].includes(menuKind) ? `<button class="back-link" data-action="back">${icon('back')} Назад</button>` : '';
  const bindingsOpen = card.querySelector('.bindings')?.open;
  const enteringSite = menuKind === 'start' && !card.querySelector('.title-screen');
  card.innerHTML = back + (['settings','start','guide','saves','pause'].includes(menuKind) ? html : boundText(html));
  if (enteringSite) card.querySelector('.title-screen').classList.add('enter');
  if (menuKind === 'settings') {
    card.querySelector('.bindings').open = !!bindingsOpen;
    card.querySelector('#difficulty').value = state.difficulty;
    card.querySelector('#difficulty').onchange = e => { state.difficulty = e.target.value; saveGame(); };
    card.querySelector('#quality').value = state.settings.quality;
    for (const key of ['volume', 'sensitivity', 'quality']) card.querySelector(`#${key}`).oninput = e => { state.settings[key] = key === 'quality' ? e.target.value : Number(e.target.value);
      if (key === 'quality') applySettings();
      if (key === 'volume') audio.volume(state.settings.volume);
      saveGame(); };
  }
  if (['settings', 'saves'].includes(menuKind)) card.querySelector('[data-action="resume"]').textContent = drawTitle ? (hasPlayed ? 'Продовжити гру' : 'Почати гру') : 'До гри';
  const search = card.querySelector('#inventory-search'), category = card.querySelector('#inventory-category');
  if (search) {
    search.value = inventoryQuery; category.value = inventoryCategory;
    search.oninput = e => { inventoryQuery = e.target.value; card.querySelector('#inventory-items').innerHTML = inventoryItems(); };
    category.onchange = e => { inventoryCategory = e.target.value; card.querySelector('#inventory-items').innerHTML = inventoryItems(); };
  }
  const count = card.querySelector('#craft-count'); if (count) count.onchange = e => { craftCount = Number(e.target.value); renderMenu(); };
  const file = card.querySelector('#import-save'); if (file) file.onchange = e => expansionUI.importFile(e.target.files[0]);
}

function start() {
  bindingAction = null;
  if (state.hp <= 0) { openMenu('dead'); return; }
  if (drawTitle && state.escaped && menuKind !== 'victory') { openMenu('victory'); return; }
  hasPlayed = true;
  document.title = "FORTINEX — Острів виживання";
  if (drawTitle && location.hash) history.replaceState(null, '', location.pathname + location.search);
  drawTitle?.dispose();
  drawTitle = null;
  menuKind = null; panel.classList.add('hidden'); state.paused = false; audio.start(state.settings.volume);
  touch.building(!!buildType);
  if (touch.enabled) return;
  try { const p = renderer.domElement.requestPointerLock?.(); if (p?.catch) p.catch(() => notify('Натисни на гру, щоб увімкнути захоплення миші')); } catch {}
}
function saveGame() {
  state.enemyState = enemies.map(({ x, z, hp, alive, respawn, attackDmg, cacheOre }) => ({ x, z, hp, alive, respawn, attackDmg, cacheOre: cacheOre || 0 }));
  try { writeSlot(localStorage, activeSlot(localStorage), JSON.stringify({ version: 4, state: { ...state, paused: true }, player: { x: player.x, z: player.z } })); return true; }
  catch { notify('Не вдалося зберегти гру. Перевір доступ до сховища браузера'); return false; }
}
function applySettings() {
  const q = state.settings.quality;
  renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'low' ? 1 : q === 'medium' ? 1.4 : 2)); renderer.shadowMap.enabled = q !== 'low';
  scene.traverse(o => { if (o.isMesh) { for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true; } });
  audio.volume(state.settings.volume);
}
function resetNight() { if (state.quest === 3) state.nightDay = 0; }
function respawn() {
  resetNight(); state.hp = 100; state.food = 75; state.water = 75; state.temp = 100; state.stamina = 100; state.bleeding = 0; state.sick = 0; state.cave = false; state.torchOn = false;
  const spawn = state.spawn || { x: 0, z: 0 }; player.x = spawn.x; player.z = spawn.z; player.vy = 0; player.ground = true; player.jumps = 0;
  for (let r = 0; r < 8; r++) {
    if (!worldBlocked(player.x, player.z, terrain(player.x, player.z))) break;
    player.x = spawn.x + Math.cos(r * Math.PI / 4) * 3; player.z = spawn.z + Math.sin(r * Math.PI / 4) * 3;
  }
  player.y = floorAt(player.x, player.z, 50); avatar.visible = true; avatar.position.set(player.x, player.y, player.z); saveGame(); start();
}

let previousVolume = state.settings.volume || .35;
document.addEventListener('fullscreenchange', () => {
  if (menuKind === 'start') renderMenu();
});
card.addEventListener('click', e => {
  const target = e.target.closest('[data-action]'); if (!target || target.disabled) return;
  const [action, key] = target.dataset.action.split(':');
  if (navigation.action(action)) { e.preventDefault(); return; }
  if (action === 'website') {
    saveGame();
    navigation.site.visit('home');
    showSite();
    return;
  }
  if (expansionUI.click(action, key, garden)) { refresh(); return; }
  if (action === 'store-all' && activeChest) { transferResources(state, activeChest); saveGame(); renderMenu(); refresh(); return; }
  if (action === 'cancel-craft') { cancelCraft(state, Number(key), recipes); saveGame(); renderMenu(); return; }
  if (action === 'back') openMenu(drawTitle ? 'start' : 'pause');
  else if (action === 'mute') {
    if (state.settings.volume) { previousVolume = state.settings.volume; state.settings.volume = 0; }
    else state.settings.volume = previousVolume;
    audio.start(state.settings.volume);
    saveGame(); renderMenu();
  }
  else if (action === 'fullscreen') {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => notify('Повноекранний режим недоступний'));
  }
  else if (action === 'guide' || action === 'confirm-new') openMenu(action);
  else if (action === 'resume') start();
  else if (action === 'bind') { bindingAction = key; renderMenu(); }
  else if (action === 'reset-bindings') { state.settings.bindings = { ...defaultBindings }; bindingAction = null; saveGame(); renderMenu(); refresh(); }
  else if (action === 'fish') { notify(fish(state, atShore())); saveGame(); start(); }
  else if (action === 'water') { collectWater(); renderMenu(); }
  else if (action === 'eat') { const msg = useItem(state, key); notify(msg); if (msg.includes('Бинт') || msg.includes('Аптечка')) audio.play('heal'); saveGame(); renderMenu(); refresh(); }
  else if (action === 'equip') {
    if (key === 'hands') { state.equipped = 'hands'; notify('Споряджено · Руки'); }
    else { state.equipped = key; notify(`Споряджено: ${labels[key]}`); }
    equipment.update(state); audio.play('use'); saveGame(); renderMenu(); refresh();
  }
  else if (action === 'new') { try { clearSlot(localStorage, activeSlot(localStorage)); suppressExitSave = true; location.reload(); } catch { notify('Сховище браузера недоступне'); } }
  else if (action === 'save') { if (saveGame()) notify('Острів та інвентар збережено'); }
  else if (action === 'respawn') respawn();
  else if (action === 'craft' && key) {
    const reason = enqueueCraft(state, key, recipes[key]?.unique ? 1 : craftCount, recipes, stationContext());
    notify(reason || 'Додано до черги. Повернися до гри, щоб почати виробництво'); saveGame(); renderMenu(); refresh();
  }
  else if (action === 'build' && key) { beginBuild(key); start(); }
  else if (action === 'sound') { audio.start(state.settings.volume); audio.play('quest'); }
  else if (action === 'marker') { addMarker(); renderMenu(); }
  else if (action === 'clear-markers') { state.markers = []; saveGame(); renderMenu(); }
  else if (action === 'store' || action === 'take') {
    if (!activeChest) return;
    const from = action === 'store' ? state : activeChest.items, to = action === 'store' ? activeChest.items : state;
    if (action === 'take' && ['cleanWater', 'dirtyWater'].includes(key) && !flaskSpace(state)) { notify('Потрібна фляга з вільним місцем'); return; }
    if (from[key] > 0) { from[key]--; to[key] = (to[key] || 0) + 1; saveGame(); renderMenu(); refresh(); }
  }
  else if (['settings', 'map', 'craft'].includes(action)) openMenu(action);
});

function mapMarkup() {
  const point = (x, z, color, label, size = 5) => `<circle cx="${x}" cy="${z}" r="${size}" fill="${color}"/><text style="font-size:12px" x="${x + 7}" y="${z - 6}">${label}</text>`;
  return `<svg class="island-map" viewBox="-530 -530 1060 1060" role="img" aria-label="Мапа острова"><rect x="-530" y="-530" width="1060" height="1060" fill="#203f4c"/><circle r="290" fill="#506951" stroke="#a3b89a" stroke-width="4"/><path d="M-295 0H295 M0-295V295" stroke="#ffffff18"/><text x="-6" y="-294">Пн</text>${islands.map(i => `<circle cx="${i.x}" cy="${i.z}" r="${i.radius}" fill="${i.color}"/>${point(i.x, i.z, '#fff0ba', i.name)}`).join('')}${state.event ? point(state.event.x, state.event.z, '#ffc06b', eventNames[state.event.type], 8) : ''}${state.structures.map(b => `<rect x="${b.x - 3}" y="${b.z - 3}" width="6" height="6" fill="#c5a777"/>`).join('')}${point(18, 5, '#d1edb5', 'Табір')}${point(-60, -24, '#b2a2ff', 'Печера')}${point(24, -12, '#77e2ef', 'Джерело')}${locations.map(p => point(p.x, p.z, '#e9be87', p.name)).join('')}${state.markers.map((m, i) => point(m.x, m.z, '#ffd575', String(i + 1))).join('')}${state.spawn ? point(state.spawn.x, state.spawn.z, '#f4bb94', 'Ліжко') : ''}${point(player.x, player.z, '#fff', 'Ти', 7)}</svg>`;
}
function addMarker() { if (state.markers.length >= 20) { notify('Уже є 20 позначок. Видали старі на мапі'); return; } state.markers.push({ x: Math.round(player.x), z: Math.round(player.z) }); saveGame(); notify('Місце позначено на мапі · M'); }

function refresh() {
  touch.building(!!buildType);
  document.querySelector('#hp').style.width = state.hp + '%';
  document.querySelector('#food').style.width = state.food + '%';
  document.querySelector('#water').style.width = state.water + '%';
  document.querySelector('#temp').style.width = (state.temp ?? 100) + '%';
  document.querySelector('#stamina').style.width = (state.stamina ?? 100) + '%';
  const weatherRu = weather === 'storm' ? 'ШТОРМ' : weather === 'rain' ? 'ДОЩ' : 'ЯСНО';
  document.querySelector('#clock').innerHTML = `${icon(state.time < 6 || state.time > 19 ? 'moon' : 'sun')} ДЕНЬ ${String(state.day).padStart(2, '0')} · ${String(Math.floor(state.time)).padStart(2, '0')}:${String(Math.floor(state.time % 1 * 60)).padStart(2, '0')} · ${weatherRu}`;

  const html = hotbar.map((key, i) => `<button class="slot ${selected === i ? 'active' : ''} ${state.equipped === key ? 'equipped' : ''}" data-slot="${i}" title="${labels[key]} · ${i + 1}, ${keyName(state.settings.bindings.use)}"><small>${i + 1}</small><span>${icon(key)}</span><b>${state[key]}</b><em>${labels[key]}</em></button>`).join('');
  if (html !== lastHud) { document.querySelector('#hotbar').innerHTML = html; lastHud = html; }
  document.querySelector('#objective').textContent = boundText(`${Math.min(quests.length - 1, state.quest + 1)}/${quests.length - 1} · ${quests[state.quest]}`);

  const badges = [];
  const region = islandAt(player.x, player.z);
  if (region) badges.push(`<span class="status-badge region">${region.name}</span>`);
  if (state.equipped !== 'hands' && (state.durability[state.equipped] ?? 100) <= 20) badges.push(`<span class="status-badge">Міцність: ${state.durability[state.equipped]}% · ремонт біля верстака</span>`);
  if (state.craftQueue.length) badges.push(`<span class="status-badge">Крафт: ${labels[state.craftQueue[0].key]} · ${Math.ceil(state.craftQueue[0].remaining)} с · у черзі ${state.craftQueue.length}</span>`);
  if (state.bleeding > 0) badges.push('<span class="status-badge">КРОВОТЕЧА</span>');
  if (state.sick > 0) badges.push('<span class="status-badge sick">ОТРУЄННЯ</span>');
  if (state.temp < 25) badges.push('<span class="status-badge cold">ХОЛОД</span>');
  if (weather !== 'clear' && !insideShelter() && !state.cave) badges.push(`<span class="status-badge rain">${weather === 'storm' ? 'ШТОРМ' : 'ДОЩ'}</span>`);
  badgesEl.innerHTML = badges.join('');

  const heading = ((player.yaw * 180 / Math.PI) % 360 + 360) % 360;
  controls.textContent = boundText('Q  Крафт     B  Будівництво     I  Інвентар     M  Мапа     X  Використати');
  compass.innerHTML = `${icon("compass")} <b>${['Пн', 'ПнЗх', 'Зх', 'ПдЗх', 'Пд', 'ПдСх', 'Сх', 'ПнСх'][Math.round(heading / 45) % 8]}</b> Табір ${Math.round(Math.hypot(player.x - campX, player.z - campZ))} м <i></i> Печера ${Math.round(Math.hypot(player.x - caveX, player.z - caveZ))} м`;
}
document.querySelector('#hotbar').addEventListener('click', e => { const slot = e.target.closest('[data-slot]'); if (slot && !state.paused) { selected = Number(slot.dataset.slot); useSelected(); } });
function checkQuest() { if (advanceQuest(state)) { notify(`Завдання виконано! ${quests[state.quest]}`); audio.play('quest'); saveGame(); } }
function useSelected() {
  const msg = useItem(state, hotbar[selected]);
  notify(msg);
  equipment.update(state);
  audio.play(msg.includes('Бинт') || msg.includes('Аптечка') ? 'heal' : 'use');
  refresh();
}
function cycleWeapon() {
  const owned = ['hands', ...weaponKeys.filter(k => state[k] > 0)];
  const idx = (owned.indexOf(state.equipped) + 1) % owned.length;
  state.equipped = owned[idx];
  equipment.update(state);
  audio.play('use');
  notify(`Зброя: ${labels[state.equipped] || 'Руки'}`);
  refresh();
}

function disposePreview() { if (!preview) return; scene.remove(preview); preview.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose(); } }); preview = null; }
function beginBuild(type) {
  disposePreview(); buildType = type; buildYaw = Math.round(player.yaw / (Math.PI / 2)) * Math.PI / 2;
  preview = createBuilding(type); preview.traverse(o => { if (o.isLight) o.visible = false; if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: '#93efad', transparent: true, opacity: .4, depthWrite: false }); o.castShadow = false; } }); scene.add(preview); updatePreview();
}
function obstacles() {
  return [...solidBoxes, ...nearbyGrid(treeGrid, player.x, player.z).map(t => ({ x: t.x, z: t.z, halfX: t.radius + .25, halfZ: t.radius + .25 })), ...nearbyGrid(rockGrid, player.x, player.z).map(r => ({ x: r.x, z: r.z, halfX: r.radius, halfZ: r.radius })), ...enemies.filter(e => e.alive).map(e => ({ x: e.x, z: e.z, halfX: .7, halfZ: .7 }))];
}
function updatePreview() {
  if (!preview) return;
  candidate = placement(buildType, player, buildYaw, state.structures, terrain); invalidPlacement = placementReason(candidate, state, player, terrain, obstacles());
  preview.position.set(candidate.x, candidate.y, candidate.z); preview.rotation.y = candidate.yaw;
  preview.traverse(o => { if (o.isMesh) o.material.color.set(invalidPlacement ? '#ff6b65' : '#93efad'); });
}
function placeBuilding() {
  updatePreview(); if (invalidPlacement) { notify(invalidPlacement); return; }
  const record = { ...candidate, items: {}, hp: structureMaxHp(candidate.type) };
  state.structures.push(record); state[buildType]--; gainSkill(state, 'building', 3); addBuilding(record); audio.play('build'); checkQuest(); saveGame();
  if (!state[buildType]) { buildType = null; disposePreview(); } refresh();
}
function dismantleTarget() {
  const hit = getMeleeHit(5.5);
  const struct = hit?.kind === 'structure' ? hit.target : closestStructure(4.5);
  if (!struct) { notify('Наведи приціл на споруду, щоб розібрати її'); return; }
  const model = buildings.get(struct);
  if (model) scene.remove(model);
  buildings.delete(struct);
  const idx = state.structures.indexOf(struct);
  if (idx !== -1) state.structures.splice(idx, 1);
  const refund = dismantleRefund(struct.type, recipes);
  const parts = [];
  for (const [k, v] of Object.entries(refund)) { state[k] += v; parts.push(`+${v} ${labels[k]}`); }
  audio.play('build');
  notify(`Розібрано (${labels[struct.type]}): ${parts.join(', ')}`);
  saveGame(); refresh();
}

window.addEventListener('keydown', e => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
    if (e.code === 'Escape' && state.paused) openMenu(drawTitle ? 'start' : 'pause');
    return;
  }
  if (bindingAction) {
    e.preventDefault();
    if (rebind(state.settings.bindings, bindingAction, e.code)) { bindingAction = null; saveGame(); renderMenu(); refresh(); }
    else notify('Вибери літеру, стрілку або службову клавішу. Цифри 1–8 зарезервовані для слотів');
    return;
  }
  if (!state.paused && (Object.values(state.settings.bindings).includes(e.code) || /^Digit[1-8]$/.test(e.code))) e.preventDefault();
  if (e.repeat) return;
  if (state.paused) {
    if (navigation.keydown(e)) return;
    if (menuKind === 'start' && ['ArrowDown', 'ArrowUp'].includes(e.code)) {
      e.preventDefault();
      const buttons = [...card.querySelectorAll('.title-action')], index = buttons.indexOf(document.activeElement);
      buttons[(index + (e.code === 'ArrowDown' ? 1 : index < 0 ? 0 : -1) + buttons.length) % buttons.length].focus();
    }
    else if (e.code === 'Enter' && menuKind === 'start' && !e.target.closest?.('button, a')) start();
    else if ((e.code === 'Escape' || isKey('pause', e.code)) && drawTitle && menuKind !== 'start') openMenu('start');
    else if (menuKind !== 'dead' && menuKind !== 'start' && (isKey('pause', e.code) || (isKey('inventory', e.code) && menuKind === 'inventory') || (isKey('craft', e.code) && ['craft', 'fire'].includes(menuKind)) || (isKey('map', e.code) && menuKind === 'map') || (isKey('build', e.code) && menuKind === 'build'))) start();
    return;
  }
  keys.add(e.code);
  pressGameKey(e.code);
});
function pressGameKey(code) {
  if (isKey('pause', code)) openMenu('pause');
  else if (isKey('inventory', code)) openMenu('inventory');
  else if (isKey('craft', code)) openMenu('craft');
  else if (isKey('map', code)) openMenu('map');
  else if (isKey('marker', code)) addMarker();
  else if (isKey('build', code)) { if (buildType) { buildType = null; disposePreview(); touch.building(false); } else openMenu('build'); }
  else if (isKey('rotate', code) && buildType) buildYaw += Math.PI / 2;
  else if (/^Digit[1-8]$/.test(code)) { selected = Number(code.slice(-1)) - 1; refresh(); }
  else if (isKey('use', code)) useSelected();
  else if (isKey('cycle', code)) cycleWeapon();
  else if (isKey('dismantle', code)) dismantleTarget();
  else if (isKey('torch', code)) { notify(useItem(state, 'torch')); refresh(); }
  else if (isKey('interact', code)) interact();
  else if (isKey('jump', code)) {
    if (player.ground || player.coyote > 0) {
      if (state.stamina >= 4) {
        state.stamina -= 4; player.vy = 8.8; player.ground = false; player.coyote = 0; player.jumps = 1;
      }
    } else if (player.jumps < 2) {
      if (state.stamina >= 6) {
        state.stamina -= 6; player.vy = 12.6; player.jumps = 2; audio.play('jump');
        notify('Подвійний стрибок!');
      }
    }
  }
}
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => { keys.clear(); mouseDown = false; aiming = false; if (!state.paused) openMenu('pause'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !state.paused) openMenu('pause'); });
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (pointer && !locked) { mouseDown = false; aiming = false; if (!state.paused) openMenu('pause'); }
  pointer = locked;
});
document.addEventListener('pointerlockerror', () => {});
function look(dx, dy) {
  const sensitivity = state.settings.sensitivity * (aiming ? .55 : 1);
  player.yaw -= dx * .0023 * sensitivity;
  player.pitch = clamp(player.pitch + dy * .0018 * sensitivity, aiming ? -.7 : -.16, .9);
}
document.addEventListener('mousemove', e => {
  if (!state.paused && (pointer || (e.buttons & 2))) look(e.movementX, e.movementY);
});
function primary(down) {
  if (down && buildType) { placeBuilding(); return; }
  mouseDown = down;
  if (down) action();
}
const touch = createTouchControls(renderer.domElement, {
  paused: () => state.paused,
  press: action => pressGameKey(state.settings.bindings[action]),
  primary,
  look,
});
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('mousedown', e => {
  if (state.paused) return;
  if (!pointer) { try { const p = renderer.domElement.requestPointerLock?.(); if (p?.catch) p.catch(() => {}); } catch {} }
  if (e.button === 2) { if (!buildType) aiming = true; return; }
  if (e.button !== 0) return;
  primary(true);
});
window.addEventListener('mouseup', e => {
  if (e.button === 0) mouseDown = false;
  if (e.button === 2) aiming = false;
});
window.addEventListener('wheel', e => { if (!state.paused && !aiming) player.dist = clamp(player.dist + e.deltaY * .009, 3, 14); });
window.addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
window.addEventListener('pagehide', () => { if (!drawTitle && state.hp > 0 && !suppressExitSave) saveGame(); });

// Raycast target helper (checks enemies, animals, terrain, buildings, trees, rocks)
const aimRaycaster = new THREE.Raycaster();
function getCrosshairTargetPoint(range = 100) {
  aimRaycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const enemyGroups = enemies.filter(e => e.alive).map(e => e.group);
  const worldTargets = [...enemyGroups, ...buildings.values()];
  if (!state.cave) worldTargets.push(island, trunk, stones);
  aimRaycaster.far = range;
  const hits = aimRaycaster.intersectObjects(worldTargets, true);
  let enemyHit = null;
  for (const h of hits) {
    if (h.distance > range) break;
    let node = h.object;
    while (node && node.parent && node.parent !== scene) node = node.parent;
    const isEnemy = enemyGroups.includes(node);
    if (isEnemy) { enemyHit = h.object; return { point: h.point, enemyMesh: enemyHit }; }
    return { point: h.point, enemyMesh: null };
  }
  return { point: aimRaycaster.ray.origin.clone().add(aimRaycaster.ray.direction.clone().multiplyScalar(range)), enemyMesh: null };
}

function getMeleeHit(reach = 5.4) {
  aimRaycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const objects = [...enemies.filter(e => e.alive).map(e => e.group), ...buildings.values()];
  if (!state.cave) objects.push(trunk, crowns, stones);
  aimRaycaster.far = player.dist + reach + 6;
  const hits = aimRaycaster.intersectObjects(objects, true);
  for (const hit of hits) {
    const pointDist = Math.hypot(hit.point.x - player.x, hit.point.z - player.z);
    if (pointDist > reach || Math.abs(hit.point.y - (player.y + 1.2)) > 4.5) continue;
    if (hit.object === trunk || hit.object === crowns) {
      const tree = trees[hit.instanceId];
      if (tree?.alive) return { kind: 'gather', target: tree };
      continue;
    }
    if (hit.object === stones) {
      const rock = rocks.find(r => r.index === hit.instanceId);
      if (rock) return { kind: 'gather', target: rock };
      continue;
    }
    let node = hit.object;
    while (node && node.parent && node.parent !== scene) node = node.parent;
    const enemy = enemies.find(e => e.alive && e.group === node);
    if (enemy) return { kind: 'enemy', target: enemy };
    for (const [record, model] of buildings) {
      if (model === node) return { kind: 'structure', target: record };
    }
  }
  return null;
}

function closestTarget(range = 5.0) {
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let best = null, bd = range;
  if (state.cave) return null;
  const candidates = [...nearbyGrid(treeGrid, player.x, player.z), ...nearbyGrid(rockGrid, player.x, player.z), ...enemies.filter(e => e.alive)];
  for (const t of candidates) {
    const dx = t.x - player.x, dz = t.z - player.z, d = Math.hypot(dx, dz);
    const effDist = Math.max(0, d - (t.radius || 0));
    if (effDist < bd && (d < 2.2 || (dx * fx + dz * fz) / Math.max(d, .01) > .25)) { best = t; bd = effDist; }
  }
  return best;
}
function closestStructure(range = 4.5) {
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let best = null, bd = range;
  for (const b of state.structures) {
    const boxes = buildingBoxes(b);
    const points = boxes.length ? boxes.map(box => ({ x: box.x, z: box.z, r: Math.max(box.halfX, box.halfZ) })) : [{ x: b.x, z: b.z, r: 1.8 }];
    for (const pt of points) {
      const dx = pt.x - player.x, dz = pt.z - player.z, d = Math.hypot(dx, dz), effDist = Math.max(0, d - pt.r);
      if (effDist < bd && (d < 2.4 || (dx * fx + dz * fz) / Math.max(d, .01) > .2)) { best = b; bd = effDist; }
    }
  }
  return best;
}

function gather(t) {
  const rock = t.id.startsWith('rock'), tool = state.equipped;
  const dmg = rock
    ? (tool === 'pickaxe' ? (state.ironPickaxe ? 4 : 2) : tool === 'crystalAxe' ? 3 : 1)
    : (tool === 'crystalAxe' ? 5 : tool === 'axe' ? (state.ironAxe ? 5 : 3) : 1);
  t.hp -= dmg;
  animations.environment.hit(t, rock ? 'stone' : 'tree', t.hp <= 0);
  if (t.hp <= 0) {
    state.harvested.push(t.id);
    const bonus = Math.floor(level(state, 'mining') / 2) + (state.difficulty === 'peaceful' ? (rock ? 2 : 3) : 0);
    if (rock) {
      state.stone += 2 + bonus; state.gatheredStone += 2 + bonus;
      const ore = tool === 'pickaxe' || tool === 'crystalAxe' ? 2 : 1;
      state.ore += ore;
      rocks.splice(rocks.indexOf(t), 1);
      rebuildSpatialGrid();
      notify(`+${2 + bonus} каменю · +${ore} руди`);
    } else {
      state.wood += 3 + bonus; state.gatheredWood += 3 + bonus; state.berries++;
      t.alive = false;
      rebuildSpatialGrid();
      notify(`+${3 + bonus} деревини · +1 ягода`);
    }
    gainSkill(state, 'mining', 2);
    checkQuest(); refresh();
  } else {
    notify(`${rock ? 'Камінь' : 'Деревина'}: міцність ${t.hp}/${rock ? 4 : 5}`);
  }
}

function damageEnemy(e, amount) {
  e.hp -= amount * (e.isAnimal ? 1 + level(state, 'hunting') * .12 : 1); animations.enemies.get(e).hit(); audio.play('hit');
  if (e.hp <= 0) {
    e.alive = false;
    e.respawn = e.isBoss ? 240 : e.isAnimal ? 95 : 100;
    if (e.isBoss) {
      if (e.bossType === 'golem') { state.golemDefeated = true; checkQuest(); saveGame(); }
      state.meat += 4; state.ore += 8; state.bullets += 20; state.medkit += 1;
      let rareMsg = '';
      if (!state.pistol) { state.pistol = 1; rareMsg = 'ПІСТОЛЕТ'; }
      else if (!state.shotgun) { state.shotgun = 1; rareMsg = 'ДРОБОВИК'; animations.environment.loot('shotgun', e); }
      else if (!state.rifle) { state.rifle = 1; rareMsg = 'ШТУРМОВА ГВИНТІВКА'; animations.environment.loot('rifle', e); }
      else if (!state.heavyArmor) { state.heavyArmor = 1; rareMsg = 'ВАЖКА БРОНЯ'; }
      else if (!state.exoArmor) { state.exoArmor = 1; rareMsg = 'ЕКЗОБРОНЯ (−85% шкоди)'; animations.environment.loot('exoArmor', e); }
      else if (!state.crystalAxe) { state.crystalAxe = 1; rareMsg = 'КРИШТАЛЕВА СОКИРА'; animations.environment.loot('crystalAxe', e); }
      notify(`БОС [${e.name}] ПЕРЕМОЖЕНИЙ! ${rareMsg ? `Отримано: ${rareMsg} + ` : ''}+20 набоїв, +1 аптечка, +8 руди!`);
      animations.environment.loot('bullets', e); animations.environment.loot('ore', e); animations.environment.loot('medkit', e);
    } else if (e.isAnimal) {
      gainSkill(state, 'hunting', 4);
      const m = e.type === 'bird' ? 1 : e.type === 'deer' ? 3 : 2;
      state.meat += m;
      animations.environment.loot('meat', e);
      if (e.type !== 'bird') { state.leather++; animations.environment.loot('leather', e); }
      notify(`${e.name} здобуто · +${m} м’яса${e.type === 'bird' ? '' : ' · +1 шкура'}`);
    } else if (e.type === 'scout') {
      const b = Math.floor(rand(2, 5)); state.bullets += b; state.berries += 2;
      animations.environment.loot('bullets', e); animations.environment.loot('berries', e);
      notify(`Розвідника переможено · +${b} набої · +2 ягоди`);
    } else if (e.type === 'warrior') {
      const b = Math.floor(rand(3, 6)); state.meat++; state.ore++; state.bullets += b; state.scrap++;
      animations.environment.loot('meat', e); animations.environment.loot('bullets', e);
      notify(`Воїна переможено · +1 руда · +1 брухт · +${b} набої`);
    } else if (e.type === 'berserker') {
      const b = Math.floor(rand(4, 8)); state.meat += 2; state.ore += 3; state.bullets += b; state.bandage++;
      animations.environment.loot('meat', e); animations.environment.loot('bullets', e); animations.environment.loot('bandage', e);
      notify(`Берсерка переможено · +3 руди · +1 бинт · +${b} набоїв`);
    } else if (e.type === 'shaman') {
      const b = Math.floor(rand(3, 6)); state.arrows += 4; state.ore += 2; state.bullets += b;
      animations.environment.loot('bullets', e); animations.environment.loot('ore', e);
      notify(`Шамана переможено · +4 стріли · +2 руди · +${b} набої`);
    } else if (e.type === 'sniper') {
      const b = Math.floor(rand(6, 11)); state.bullets += b; state.scrap += 2; state.cannedFood++;
      animations.environment.loot('bullets', e); animations.environment.loot('scrap', e);
      notify(`Мародера переможено · +${b} набоїв · +2 брухту · +1 консерви`);
    } else if (e.type === 'stalker') {
      const b = Math.floor(rand(4, 7)); state.bullets += b; state.leather++; state.ore += 2;
      animations.environment.loot('bullets', e); animations.environment.loot('ore', e);
      notify(`Нічного мисливця переможено · +${b} набоїв · +2 руди`);
    }
    refresh();
  }
}

function blockedLine(from, to) {
  if (state.cave) return false;
  const boxes = [...solidBoxes, ...state.structures.flatMap(buildingBoxes)];
  return boxes.some(box => [.2, .4, .6, .8].some(t => insideBox(from.x + (to.x - from.x) * t, from.z + (to.z - from.z) * t, box, .08)));
}

function breakStructure(struct, tool) {
  if (struct.hp === undefined) struct.hp = structureMaxHp(struct.type);
  const dmg = tool === 'crystalAxe' ? 6 : tool === 'axe' || tool === 'pickaxe' ? 4 : tool === 'spear' ? 2 : 1;
  struct.hp -= dmg;
  if (struct.hp <= 0) {
    const model = buildings.get(struct);
    if (model) scene.remove(model);
    buildings.delete(struct);
    const idx = state.structures.indexOf(struct);
    if (idx !== -1) state.structures.splice(idx, 1);
    const refund = dismantleRefund(struct.type, recipes);
    for (const [k, v] of Object.entries(refund)) state[k] += Math.max(1, Math.floor(v / 2));
    audio.play('build');
    notify(`Споруда (${labels[struct.type] || 'стіна'}) зруйнована!`);
    checkQuest(); refresh();
  } else {
    notify(`${labels[struct.type] || 'Споруда'}: міцність ${struct.hp}/${structureMaxHp(struct.type)}`);
  }
}

function fireGun(tool) {
  if (!state.bullets) { audio.play('empty'); notify('Немає набоїв. Їх можна знайти після бою або виготовити біля багаття!'); return; }
  state.bullets--;
  const isShotgun = tool === 'shotgun', isRifle = tool === 'rifle';
  audio.play(isShotgun ? 'shotgun' : isRifle ? 'rifle' : 'shoot');
  fpWeapon.recoil(isShotgun ? 1.4 : isRifle ? 0.65 : 0.9);
  recoilPitch = Math.min(.14, recoilPitch + (isShotgun ? .055 : isRifle ? .018 : .026));
  crossEl.classList.add('fired');
  setTimeout(() => crossEl.classList.remove('fired'), 110);

  muzzleLight.position.set(player.x - Math.sin(player.yaw) * .6, player.y + 1.5, player.z - Math.cos(player.yaw) * .6);
  muzzleLight.intensity = isShotgun ? 32 : 24;

  const { point: aimTargetPoint } = getCrosshairTargetPoint(100);
  const muzzleOrigin = aimBlend > 0.55
    ? camera.position.clone().add(new THREE.Vector3(0, -0.06, 0))
    : new THREE.Vector3(player.x - Math.sin(player.yaw) * .4, player.y + 1.45, player.z - Math.cos(player.yaw) * .4);
  const baseDir = aimTargetPoint.clone().sub(muzzleOrigin).normalize();

  const pellets = isShotgun ? 6 : 1;
  const spread = isShotgun ? 0.065 : aiming ? 0.004 : 0.015;
  const damage = isShotgun ? 8 : isRifle ? 16 : 20;
  const speed = isRifle ? 115 : isShotgun ? 85 : 98;

  for (let i = 0; i < pellets; i++) {
    const dir = baseDir.clone();
    dir.x += (Math.random() - .5) * spread;
    dir.y += (Math.random() - .5) * spread;
    dir.z += (Math.random() - .5) * spread;
    dir.normalize();
    const bullet = new THREE.Mesh(sharedBulletGeo, sharedBulletMat);
    bullet.position.copy(muzzleOrigin);
    bullet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    scene.add(bullet);
    projectiles.push({ mesh: bullet, direction: dir, life: isShotgun ? .7 : 1.2, damage, speed });
  }
  refresh();
}

function action() {
  if (hitCooldown > 0 || state.paused || state.hp <= 0) return;
  const tool = state.equipped;
  if (tool !== 'hands' && (state.durability[tool] ?? 100) <= 0) { hitCooldown = 1; notify('Спорядження зламано. Ремонт біля верстака'); return; }
  hitCooldown = tool === 'rifle' ? .14 : tool === 'pistol' ? .28 : tool === 'shotgun' ? .75 : tool === 'bow' ? .82 : (tool === 'axe' || tool === 'pickaxe' || tool === 'crystalAxe') ? .40 : tool === 'spear' ? .52 : .55;
  if (['pistol', 'shotgun', 'rifle'].includes(tool) && !state.bullets) { fireGun(tool); return; }
  if (tool === 'bow' && !state.arrows) { audio.play('empty'); notify('Немає стріл. Виготов їх у Q'); return; }
  const warning = wearTool(state, tool); if (warning) notify(warning);
  animations.player.strike();

  if (['pistol', 'shotgun', 'rifle'].includes(tool)) { fireGun(tool); return; }

  if (tool === 'bow') {
    if (!state.arrows) { audio.play('empty'); notify('Немає стріл. Виготов їх у Q'); return; }
    state.arrows--; audio.play('bow');
    fpWeapon.recoil(0.7);
    crossEl.classList.add('fired'); setTimeout(() => crossEl.classList.remove('fired'), 120);
    const { point: aimTargetPoint } = getCrosshairTargetPoint(85);
    const muzzlePos = aimBlend > 0.55 ? camera.position.clone() : new THREE.Vector3(player.x, player.y + 1.5, player.z);
    const direction = aimTargetPoint.clone().sub(muzzlePos).normalize();
    const arrow = new THREE.Mesh(sharedArrowGeo, sharedArrowMat);
    arrow.position.copy(muzzlePos);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    scene.add(arrow);
    projectiles.push({ mesh: arrow, direction, life: 1.6, damage: 9, speed: 38 });
    refresh();
    return;
  }

  audio.play('hit');
  fpWeapon.recoil(0.6);
  const reach = tool === 'spear' ? 6.0 : 5.4;
  const rayHit = getMeleeHit(reach);
  if (rayHit) {
    if (rayHit.kind === 'structure') { breakStructure(rayHit.target, tool); return; }
    if (rayHit.kind === 'enemy') {
      const dmg = tool === 'crystalAxe' ? 7 : tool === 'spear' ? 4 : tool === 'axe' ? (state.ironAxe ? 5 : 3) : tool === 'pickaxe' ? (state.ironPickaxe ? 4 : 2) : 1;
      damageEnemy(rayHit.target, dmg);
      return;
    }
    if (rayHit.kind === 'gather') { gather(rayHit.target); return; }
  }

  const target = closestTarget(reach);
  if (target) {
    if (enemies.includes(target)) {
      if (blockedLine(player, target)) { notify('Перешкода закриває ціль'); return; }
      const dmg = tool === 'crystalAxe' ? 7 : tool === 'spear' ? 4 : tool === 'axe' ? (state.ironAxe ? 5 : 3) : tool === 'pickaxe' ? (state.ironPickaxe ? 4 : 2) : 1;
      damageEnemy(target, dmg);
    } else {
      gather(target);
    }
    return;
  }

  const struct = closestStructure(4.5);
  if (struct) breakStructure(struct, tool);
}

function interact() {
  if (state.cave) {
    if (player.z < caveZ - 12 && player.x > caveX - 15) { notify(explore(state, 'artifact')); checkQuest(); saveGame(); return; }
    if (player.x > caveX - 5.5) { state.cave = false; player.x = caveX + 9; player.z = caveZ + 8; player.y = floorAt(player.x, player.z, 50); player.vy = 0; notify('Ти повертаєшся на острів'); }
    else if (player.x < caveX - 22) { state.caveExplored = true; state.ore += state.caveLoot ? 0 : 5; state.caveLoot = true; checkQuest(); notify('Печеру досліджено · знайдено поклади руди'); }
    else notify('Досліди західну частину печери. Вихід на сході, бічний прохід на півночі');
    return;
  }
  if (expansionUI.interact()) { refresh(); return; }
  // Check world loot chests!
  const wChest = worldChests.find(c => Math.hypot(player.x - c.x, player.z - c.z) < 3.6);
  if (wChest) {
    if (wChest.cooldown > 0) { notify(`Скриня порожня · поповниться за ${Math.ceil(wChest.cooldown)} с`); return; }
    const loot = rollChestLoot(state, wChest.tier);
    wChest.cooldown = 240;
    wChest.model.scale.y = 0.85;
    audio.play('loot');
    notify(`[${loot.rarity}] Знайдено: ${loot.items.map(k => labels[k] || k).join(', ')}`);
    saveGame(); refresh();
    return;
  }
  const place = nearbyLocation();
  if (place) {
    if (place.id === 'radio' && state.rescued) { state.escaped = true; checkQuest(); saveGame(); openMenu('victory'); return; }
    notify(explore(state, place.id)); checkQuest(); saveGame(); refresh(); return;
  }
  const b = state.structures.filter(b => ['door', 'reinforcedDoor', 'chest', 'bed', 'campfire', 'garden'].includes(b.type) && Math.hypot(player.x - b.x, player.z - b.z) < 3.5).sort((a, b) => Math.hypot(player.x - a.x, player.z - a.z) - Math.hypot(player.x - b.x, player.z - b.z))[0];
  if (b?.type === 'garden') { notify(garden(state, b)); updateGardenModels(); saveGame(); refresh(); return; }
  if (['door', 'reinforcedDoor'].includes(b?.type)) {
    if (b.open && insideBox(player.x, player.z, { ...b, halfX: 1.3, halfZ: .7 })) { notify('Відійди від дверного отвору'); return; }
    b.open = !b.open; buildings.get(b).getObjectByName('door-leaf').rotation.y = b.open ? -Math.PI / 2 : 0; saveGame(); return;
  }
  if (b?.type === 'chest') { activeChest = b; openMenu('chest'); return; }
  if (b?.type === 'bed') {
    if (state.time >= 20 || state.time < 6) {
      state.time = 6; state.day++; state.hp = Math.min(100, state.hp + 40); state.temp = 100; state.stamina = 100; state.bleeding = 0;
      notify('Ти добре відпочив у теплому ліжку. Настав ранок!');
      saveGame(); refresh(); return;
    }
    const spawn = { x: b.x + Math.cos(b.yaw) * 1.7, z: b.z - Math.sin(b.yaw) * 1.7 };
    if (worldBlocked(spawn.x, spawn.z, floorAt(spawn.x, spawn.z, 50), b)) { notify('Звільни місце біля ліжка для відродження'); return; }
    state.spawn = spawn; saveGame(); notify('Точку відродження збережено біля ліжка. Уночі натисни E для сну!'); return;
  }
  if (b?.type === 'campfire' || nearFire()) { openMenu('fire'); return; }
  if (atShore()) { openMenu('shore'); return; }
  if (Math.hypot(player.x - 24, player.z + 12) < 4) { collectWater(); return; }
  if (Math.hypot(caveX - player.x, caveZ - player.z) < 8) { state.cave = true; player.yaw = Math.PI / 2; player.pitch = .095; player.x = caveX - 16; player.z = caveZ; player.y = caveY - 5; player.vy = 0; notify('Печера · рухайся на захід і натисни E біля покладів. Північний прохід веде до артефакту'); return; }
  const cache = enemies.find(e => e.cacheOre > 0 && !e.alive && Math.hypot(player.x - e.spawnX, player.z - e.spawnZ) < 4);
  if (cache) { state.ore += cache.cacheOre; cache.cacheOre = 0; cache.cache.visible = false; notify('Схованка вартового · +3 руди'); return; }
  action();
}

function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]; p.life -= dt;
    const speed = p.speed || 36;
    p.mesh.position.addScaledVector(p.direction, speed * dt);
    const pos = p.mesh.position;
    let hit = false;
    if (p.isEnemy) {
      if (Math.hypot(pos.x - player.x, pos.z - player.z) < 1.05 && Math.abs(pos.y - (player.y + 1.1)) < 1.3) {
        const raw = p.damage || 8;
        const mult = state.exoArmor ? .15 : state.heavyArmor ? .25 : state.armor ? .6 : 1;
        const finalDmg = raw * mult * difficultyRules[state.difficulty].damage;
        state.hp = clamp(state.hp - finalDmg, 0, 100);
        animations.player.hit(); audio.play('hit');
        if (p.isFire) state.temp = Math.min(100, state.temp + 10);
        if (p.isPoison) state.sick = Math.max(state.sick, 10);
        notify(`${p.isFire ? 'Вогняна куля!' : p.isPoison ? 'Отруйний плювок!' : 'Влучання!'} −${Math.round(finalDmg)} HP`);
        hit = true;
      }
    } else if (!state.cave) {
      const hitEnemy = enemies.find(e => e.alive && Math.hypot(pos.x - e.x, pos.z - e.z) < (e.isBoss ? 1.9 : .95) && Math.abs(pos.y - (terrain(e.x, e.z) + 1.2)) < (e.isBoss ? 2.6 : 1.45));
      if (hitEnemy) { damageEnemy(hitEnemy, p.damage || 6); hit = true; }
    }
    if (hit || p.life <= 0 || pos.y < floorAt(pos.x, pos.z, pos.y) || (!state.cave && worldBlocked(pos.x, pos.z, pos.y))) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }
  // Boss ground shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i]; sw.age += dt;
    const rad = sw.age * 11;
    sw.mesh.scale.setScalar(Math.max(.1, rad));
    sw.mesh.material.opacity = Math.max(0, 1 - sw.age / .9);
    if (!sw.hitPlayer && Math.abs(Math.hypot(player.x - sw.x, player.z - sw.z) - rad) < 1.4 && player.y < sw.y + 1.1) {
      sw.hitPlayer = true;
      const mult = state.exoArmor ? .15 : state.heavyArmor ? .25 : state.armor ? .6 : 1;
      const dmg = 18 * mult * difficultyRules[state.difficulty].damage;
      state.hp = clamp(state.hp - dmg, 0, 100);
      player.vy = 6.5; player.ground = false;
      animations.player.hit(); audio.play('hit');
      notify(`Ударна хвиля голема! −${Math.round(dmg)} HP (перестрибни!)`);
    }
    if (sw.age >= .9) { scene.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mesh.material.dispose(); shockwaves.splice(i, 1); }
  }
}

let waveTimer = 180, bossTimer = 150, bossCycleIndex = 0, aiTick = 0;
const bossTypes = ['golem', 'pyro', 'reaper', 'commander', 'brood'];

function updateEnemies(dt) {
  aiTick++;
  if (state.cave || islandAt(player.x, player.z)) { bossHudEl.classList.add('hidden'); for (const e of enemies) e.group.visible = false; return; }
  // 3-Minute Wave Spawning
  if (state.difficulty !== 'peaceful') waveTimer -= dt;
  if (waveTimer <= 0) {
    waveTimer = 180;
    state.waveCount = (state.waveCount || 0) + 1;
    let revived = 0;
    const targetCount = Math.min(8, 4 + state.waveCount);
    for (const e of enemies) {
      if (!e.isBoss && !e.isAnimal && !e.alive && revived < targetCount) {
        const ang = Math.random() * Math.PI * 2;
        e.x = clamp(player.x + Math.cos(ang) * rand(38, 60), -260, 260);
        e.z = clamp(player.z + Math.sin(ang) * rand(38, 60), -260, 260);
        e.hp = e.maxHp; e.alive = true; e.group.position.set(e.x, ground(e.x, e.z), e.z);
        revived++;
      }
    }
    audio.play('wave');
    notify(`НАБІГ · кожні 3 хвилини наближається загін із (${Math.max(3, revived)} ворогів)!`);
  }

  // Frequent Boss Spawns (every 2.5 minutes or at nightfall)
  if (state.difficulty !== 'peaceful') bossTimer -= dt;
  const night = state.time >= 20 || state.time < 5;
  const anyBossAlive = enemies.some(e => e.isBoss && e.alive);
  if (!anyBossAlive && (bossTimer <= 0 || (night && state.day !== state.lastBossDay))) {
    bossTimer = 165;
    state.lastBossDay = state.day;
    const chosenType = state.artifact && !state.golemDefeated ? 'golem' : bossTypes[bossCycleIndex % bossTypes.length];
    bossCycleIndex++;
    const chosenBoss = enemies.find(e => e.bossType === chosenType);
    if (chosenBoss) {
      chosenBoss.hp = chosenBoss.maxHp; chosenBoss.alive = true;
      const ang = Math.random() * Math.PI * 2;
      chosenBoss.x = clamp(player.x + Math.cos(ang) * 48, -240, 240);
      chosenBoss.z = clamp(player.z + Math.sin(ang) * 48, -240, 240);
      chosenBoss.spawnX = chosenBoss.x; chosenBoss.spawnZ = chosenBoss.z;
      chosenBoss.group.position.set(chosenBoss.x, terrain(chosenBoss.x, chosenBoss.z), chosenBoss.z);
      audio.play('boss');
      notify(`ПРОКИНУВСЯ БОС: [${chosenBoss.name}]! Готуйся до бою!`);
    }
  }

  const activeBoss = enemies.find(e => e.isBoss && e.alive);
  if (activeBoss) {
    bossHudEl.classList.remove('hidden');
    bossNameEl.textContent = activeBoss.name;
    bossHpEl.style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
  } else {
    bossHudEl.classList.add('hidden');
  }

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive) {
      if (e.group.visible) animations.enemies.get(e).update(dt, { alive: false });
      e.respawn -= dt;
      if (e.respawn <= 0 && !e.isBoss) {
        e.x = e.spawnX; e.z = e.spawnZ; e.hp = e.maxHp || 10; e.alive = true; e.attack = 1;
        e.cacheOre = e.cache ? 3 : 0; if (e.cache) e.cache.visible = true;
      }
      continue;
    }

    const distToPlayer = Math.hypot(e.x - player.x, e.z - player.z);
    // Distance LOD culling & AI throttling for smooth FPS with 35 entities
    if (distToPlayer > 145) { e.group.visible = false; continue; }
    e.group.visible = true;
    const isFar = distToPlayer > 80;
    if (isFar && (aiTick + i) % 4 !== 0) continue;
    const stepDt = isFar ? dt * 4 : dt;

    const ox = e.x, oz = e.z;
    const intent = enemyIntent(e, { ...player, cave: state.cave || (state.difficulty === 'peaceful' && !e.isAnimal) }, state.time, elapsed);

    if (state.difficulty === 'peaceful') { intent.attack = false; intent.shoot = false; }
    e.trapped = Math.max(0, (e.trapped || 0) - stepDt);
    if (e.trapped) intent.speed = 0;
    for (const trap of state.structures) { const damage = triggerTrap(trap, e); if (damage) damageEnemy(e, damage); }
    if (!e.alive) continue;

    // Boss special abilities!
    if (e.bossType === 'golem' && distToPlayer < 22 && !state.cave && state.difficulty !== 'peaceful') {
      e.slamTimer = (e.slamTimer || 4) - stepDt;
      if (e.slamTimer <= 0) {
        e.slamTimer = 5.5;
        const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1.15, 24), new THREE.MeshBasicMaterial({ color: '#ff8822', side: THREE.DoubleSide, transparent: true, opacity: .9 }));
        ring.rotation.x = -Math.PI / 2;
        const gy = terrain(e.x, e.z);
        ring.position.set(e.x, gy + .25, e.z);
        scene.add(ring);
        shockwaves.push({ mesh: ring, x: e.x, y: gy, z: e.z, age: 0, hitPlayer: false });
        audio.play('slam');
      }
    }
    if (e.bossType === 'brood' && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + stepDt * .8);
    if (e.bossType === 'commander' && !e.summoned && e.hp <= e.maxHp * 0.5) {
      e.summoned = true;
      for (const s of enemies.filter(x => x.type === 'scout' && !x.alive).slice(0, 2)) {
        s.x = clamp(e.x + rand(-6, 6), -260, 260); s.z = clamp(e.z + rand(-6, 6), -260, 260);
        s.hp = s.maxHp; s.alive = true;
      }
      notify('Командир мародерів викликав підкріплення!');
    }

    // Ranged attacks (Shaman, Sniper, Pyro Boss, Commander Boss, Brood Boss)
    if (intent.shoot && !state.cave) {
      e.castTimer = (e.castTimer || 1) - stepDt;
      if (e.castTimer <= 0) {
        const isPyro = e.bossType === 'pyro', isCmd = e.bossType === 'commander', isBrood = e.bossType === 'brood', isSniper = e.type === 'sniper';
        e.castTimer = isCmd ? 1.4 : isPyro ? 2.4 : isSniper ? 2.2 : isBrood ? 2.1 : 2.6;
        const count = isPyro ? 3 : 1;
        for (let k = 0; k < count; k++) {
          const isGun = isSniper || isCmd;
          const orb = new THREE.Mesh(isGun ? sharedBulletGeo : sharedOrbGeo, isGun ? sharedEnemyBulletMat : isPyro ? sharedFireMat : isBrood ? sharedPoisonMat : sharedMagicMat);
          orb.position.set(e.x, terrain(e.x, e.z) + 1.6, e.z);
          const dir = new THREE.Vector3(player.x - e.x, (player.y + 1.1) - (terrain(e.x, e.z) + 1.6), player.z - e.z).normalize();
          if (count === 3) {
            const angleOffset = (k - 1) * .22;
            const cosA = Math.cos(angleOffset), sinA = Math.sin(angleOffset);
            dir.set(dir.x * cosA - dir.z * sinA, dir.y, dir.x * sinA + dir.z * cosA).normalize();
          }
          if (isGun) orb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          scene.add(orb);
          if (isPyro && k === 0) audio.play('fireball');
          else if (isGun) audio.play('rifle');
          projectiles.push({ mesh: orb, direction: dir, life: 2.5, isEnemy: true, isFire: isPyro, isPoison: isBrood, damage: isPyro ? 12 : isCmd ? 10 : isBrood ? 11 : isSniper ? 9 : 8, speed: isGun ? 52 : isPyro ? 24 : 20 });
        }
      }
    }

    const dx = intent.x - e.x, dz = intent.z - e.z, d = Math.hypot(dx, dz), step = Math.min(d, intent.speed * stepDt);
    if (d > .05) {
      const nx = e.x + dx / d * step, nz = e.z + dz / d * step;
      if (!worldBlocked(nx, e.z, terrain(nx, e.z))) e.x = nx;
      if (!worldBlocked(e.x, nz, terrain(e.x, nz))) e.z = nz;
      e.group.rotation.y = Math.atan2(dx, dz);
    }
    e.attack = (e.attack || 0) - stepDt;
    if (intent.attack && !state.cave && e.attack <= 0 && e.attackDmg > 0) {
      const clear = !blockedLine(e, player);
      if (clear) {
        const baseDmg = e.attackDmg || 7;
        const mult = state.exoArmor ? .15 : state.heavyArmor ? .25 : state.armor ? .6 : 1;
        const finalDmg = baseDmg * mult * difficultyRules[state.difficulty].damage;
        state.hp = clamp(state.hp - finalDmg, 0, 100);
        animations.enemies.get(e).strike(); audio.play('hit');
        if ((e.type === 'berserker' || e.type === 'wolf' || e.isBoss) && Math.random() < 0.4) {
          state.bleeding = 7;
          notify('Почалася кровотеча! Використай бинт або аптечку!');
        }
      }
      e.attack = e.isBoss ? 1.6 : 1.15;
    }
    e.group.position.set(e.x, ground(e.x, e.z), e.z);
    if (!isFar) animations.enemies.get(e).update(stepDt, { speed: Math.hypot(e.x - ox, e.z - oz) / Math.max(.001, stepDt) });
  }
}

const follow = createFollowCamera(camera, {
  caveY, solidBoxes,
  nearby: (x,z) => ({ trees: nearbyGrid(treeGrid,x,z), rocks: nearbyGrid(rockGrid,x,z) }),
});

function contextHint() {
  if (buildType) return `${labels[buildType]} · R поворот · ЛКМ поставити · ${invalidPlacement || 'Можна будувати'}`;
  if (state.cave) return 'E дослідити / вийти · Захід — руда · Північ, далі схід — артефакт';
  const nearbyHint = expansionUI.hint();
  if (nearbyHint) return nearbyHint;
  if (worldChests.some(c => Math.hypot(player.x - c.x, player.z - c.z) < 3.6)) return 'E відкрити скриню з припасами';
  const place = nearbyLocation();
  if (place) return `E: ${place.name}${place.id === 'radio' && state.rescued ? ' · залишити острів' : ''}`;
  const plot = nearbyBuilding('garden');
  if (plot) {
    const duration = crops[plot.crop]?.duration || 120;
    const status = !plot.planted ? 'посадити насіння' : plot.growth >= duration ? 'зібрати врожай'
      : !plot.moisture ? 'полити' : `росте ${Math.floor(plot.growth / duration * 100)}%`;
    return `E: грядка · ${status}`;
  }
  if (nearbyBuilding('bed')) return 'E ліжко · відродження або сон';
  if (nearFire()) return 'E багаття · приготувати їжу / очистити воду';
  if (nearbyBuilding()) return 'E взаємодія зі спорудою';
  if (atShore()) return state.fishing > 0 ? `Клюне за ${Math.ceil(state.fishing)} с · Залишайся біля моря` : 'E: риболовля / набрати воду';
  if (Math.hypot(caveX - player.x, caveZ - player.z) < 8) return 'E увійти в печеру';
  if (Math.hypot(player.x - 24, player.z + 12) < 4) return 'E набрати воду';
  const target = closestTarget(5);
  if (target?.id) return `ЛКМ · ${target.id.startsWith('tree-') ? 'Рубати дерево' : 'Видобувати камінь'}`;
  return '';
}

function update(dt) {
  const ox = player.x, oz = player.z, oldHp = state.hp;
  elapsed += dt; hitCooldown = Math.max(0, hitCooldown - dt); saveTimer += dt; uiTimer += dt; stepTimer -= dt;
  recoilPitch = Math.max(0, recoilPitch - dt * 0.14);
  aimBlend = THREE.MathUtils.damp(aimBlend, aiming && !buildType ? 1 : 0, 14, dt);
  if (!aiming && player.pitch < -0.16) player.pitch = THREE.MathUtils.damp(player.pitch, -0.16, 12, dt);

  state.time += dt / 45; if (state.time >= 24) { state.time -= 24; state.day++; }

  // Dynamic weather cycle
  weatherTimer -= dt;
  if (weatherTimer <= 0) {
    weatherTimer = rand(80, 150);
    const r = Math.random();
    weather = r < 0.55 ? 'clear' : r < 0.82 ? 'rain' : 'storm';
    if (weather !== 'clear') notify(weather === 'storm' ? 'Почався шторм! Сховайся в будинку або розпали багаття' : 'Почався дощ');
  }
  const raining = weather !== 'clear' && !state.cave;
  for (const c of worldChests) {
    if (c.cooldown > 0) { c.cooldown = Math.max(0, c.cooldown - dt); if (c.cooldown === 0) c.model.scale.y = 1; }
  }

  const completed = tickCraft(state, dt, recipes, stationContext());
  if (completed) { notify(`Готово: ${labels[completed]}`); checkQuest(); saveGame(); }
  const expansionMessage = tickExpansion(state, dt, player, raining);
  if (expansionMessage) { notify(expansionMessage); saveGame(); }
  expansionWorld.update(state, player, enemies, dt, elapsed);
  const region = state.cave ? null : islandAt(player.x, player.z), needs = difficultyRules[state.difficulty].needs;
  if (region?.id === 'snow' && !nearFire() && !state.torchOn) state.temp = Math.max(0, state.temp - dt * .65 * needs);
  if (region?.id === 'swamp') state.water = Math.max(0, state.water - dt * .12 * needs);
  if (region?.id === 'volcano') {
    state.water = Math.max(0, state.water - dt * .2 * needs);
    if (Math.hypot(player.x - region.x, player.z - region.z) < 7) state.hp = Math.max(0, state.hp - dt * 3 * difficultyRules[state.difficulty].damage);
  }
  const adventureMessage = updateAdventure(state, dt, atShore(), raining);
  if (adventureMessage) { notify(adventureMessage); saveGame(); }

  // Realistic Survival Mechanics
  let mx = (held('right') ? 1 : 0) - (held('left') ? 1 : 0), mz = (held('back') ? 1 : 0) - (held('forward') ? 1 : 0);
  const len = Math.hypot(mx, mz) || 1; mx /= len; mz /= len;
  const isMoving = held('forward') || held('back') || held('left') || held('right');
  const isSprinting = held('sprint') && isMoving && !aiming && state.stamina > 5 && state.temp > 15;

  state.food = clamp(state.food - dt * (isSprinting ? .07 : .042) * needs, 0, 100);
  state.water = clamp(state.water - dt * (isSprinting ? .095 : .06) * needs, 0, 100);

  if (state.sick > 0) {
    state.sick -= dt;
    state.food = clamp(state.food - dt * .08, 0, 100);
    state.water = clamp(state.water - dt * .1, 0, 100);
  }
  if (state.bleeding > 0) {
    state.bleeding -= dt;
    state.hp = clamp(state.hp - dt * 1.5 * difficultyRules[state.difficulty].damage, 0, 100);
    bleedEl.style.opacity = String(Math.min(0.6, state.bleeding / 6));
  } else {
    bleedEl.style.opacity = '0';
  }

  const night = state.time >= 20 || state.time < 5;
  const inOcean = Math.hypot(player.x, player.z) > 272 && player.y < 1.0;
  const byFire = nearFire();
  const sheltered = insideShelter();
  const torchWarmth = state.torch && state.torchOn;

  if (inOcean) state.temp = clamp(state.temp - dt * 1.3, 0, 100);
  else if (byFire) state.temp = clamp(state.temp + dt * 2.8, 0, 100);
  else if (torchWarmth || sheltered) state.temp = clamp(state.temp + dt * 0.45, 0, 100);
  else if (weather === 'storm' || night) {
    const rate = (weather === 'storm' ? 0.35 : 0.22) * (state.exoArmor ? 0.3 : state.heavyArmor ? 0.5 : state.armor ? 0.7 : 1);
    state.temp = clamp(state.temp - dt * rate, 0, 100);
  } else if (weather === 'rain') {
    state.temp = clamp(state.temp - dt * 0.12, 0, 100);
  } else {
    state.temp = clamp(state.temp + dt * 0.16, 0, 100);
  }

  if (state.temp < 25) {
    freezeEl.style.opacity = String((1 - state.temp / 25) * 0.6);
    state.hp = clamp(state.hp - dt * 1.2 * difficultyRules[state.difficulty].damage, 0, 100);
  } else {
    freezeEl.style.opacity = '0';
  }

  if (!state.food || !state.water) state.hp = clamp(state.hp - dt * 1.8 * difficultyRules[state.difficulty].damage, 0, 100);

  if (isSprinting) state.stamina = clamp(state.stamina - dt * 16, 0, 100);
  else if (isMoving) state.stamina = clamp(state.stamina + dt * 9, 0, 100);
  else state.stamina = clamp(state.stamina + dt * 20, 0, 100);

  const speedMultiplier = (region?.id === 'swamp' ? .7 : 1) * (state.temp < 20 ? 0.75 : 1.0) * (aiming ? 0.65 : 1.0) * (state.exoArmor ? 1.1 : 1.0);
  const speed = (isSprinting ? 9.5 : 5.9) * speedMultiplier;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const nx = player.x + (mx * cos + mz * sin) * speed * dt, nz = player.z + (-mx * sin + mz * cos) * speed * dt;

  // Step-up support for low rocks, floors, and steps (smooth traversal)
  if (!blockedAt(nx, player.z, player.y)) player.x = nx;
  else if (!blockedAt(nx, player.z, player.y + 0.65) && floorAt(nx, player.z, player.y + 0.65) <= player.y + 0.65) { player.x = nx; player.y = floorAt(nx, player.z, player.y + 0.65); }

  if (!blockedAt(player.x, nz, player.y)) player.z = nz;
  else if (!blockedAt(player.x, nz, player.y + 0.65) && floorAt(player.x, nz, player.y + 0.65) <= player.y + 0.65) { player.z = nz; player.y = floorAt(player.x, nz, player.y + 0.65); }

  // Height-aware rock pushback: never push player if they are jumping over / standing on top of rock!
  if (!state.cave) for (const r of nearbyGrid(rockGrid, player.x, player.z)) {
    if (player.y >= r.topY - 0.35) continue;
    const dx = player.x - r.x, dz = player.z - r.z, dist = Math.hypot(dx, dz), minDist = r.radius + .58;
    if (dist < minDist && dist > .01) {
      player.x = r.x + (dx / dist) * minDist;
      player.z = r.z + (dz / dist) * minDist;
    }
  }

  // Gravity, landing, coyote time & double jump reset
  const floor = floorAt(player.x, player.z, player.y);
  player.vy -= 22 * dt; player.y += player.vy * dt;
  if (player.y <= floor || (player.ground && player.vy <= 0 && player.y - floor < .18)) {
    if (player.vy < -16) state.hp = clamp(state.hp - 8 * difficultyRules[state.difficulty].damage, 0, 100);
    player.y = floor; player.vy = 0; player.ground = true; player.jumps = 0; player.coyote = 0.14;
  } else {
    player.coyote = Math.max(0, player.coyote - dt);
    if (player.y > floor + .15) player.ground = false;
  }

  // Ceiling collision inside structures
  for (const b of state.structures) {
    if (b.type === 'roof' && Math.abs(player.x - b.x) <= 2.05 && Math.abs(player.z - b.z) <= 2.05) {
      if (player.y < b.y + 2.8 && player.y + 1.9 >= b.y + 3.05) {
        player.y = b.y + 3.05 - 1.9;
        if (player.vy > 0) { player.vy = 0; audio.play('hit'); }
      }
    }
  }

  avatar.position.set(player.x, player.y, player.z); avatar.rotation.y = player.yaw + Math.PI;

  updateEnemies(dt); updateProjectiles(dt);
  const showAvatar = follow(player, state, aimBlend, recoilPitch, dt);

  torchLight.intensity = state.torchOn && state.torch ? 8 + Math.sin(elapsed * 17) * .7 : 0; torchLight.position.set(player.x, player.y + 2, player.z);
  if (muzzleLight.intensity > 0) muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 110);

  if (state.hp < oldHp) animations.player.hit();
  const movement = Math.hypot(player.x - ox, player.z - oz) / dt;
  equipment.update(state);
  fpWeapon.update(dt, state, aimBlend, movement > 0.3);
  animations.player.update(dt, { speed: movement, grounded: player.ground, alive: state.hp > 0, equipped: state.equipped === 'axe' || state.equipped === 'crystalAxe', hasTorch: !!state.torch, torchOn: state.torchOn });
  avatar.visible = showAvatar;
  animations.update(dt, elapsed);
  if (movement > .2 && player.ground && stepTimer <= 0) { audio.play('step'); stepTimer = isSprinting ? .24 : .4; }
  audio.update(Math.hypot(player.x, player.z), elapsed, state.cave);
  crystal.rotation.y = elapsed * .45; crystal.position.y = caveY + 1 + Math.sin(elapsed * 2) * .16; caveLight.intensity = 20 + Math.sin(elapsed * 2) * 5;
  for (const [record, model] of buildings) if (record.type === 'campfire') { const flames = model.getObjectByName('campfire-flames'); flames.scale.y = 1 + Math.sin(elapsed * 12) * .12; }
  if (mouseDown) action();

  crossEl.classList.toggle('ads', aimBlend > 0.5);

  if (uiTimer > .1) {
    crossEl.classList.toggle('hit', !!getCrosshairTargetPoint(85).enemyMesh);
    uiTimer = 0; checkQuest(); refresh(); updatePreview(); updateGardenModels();
    const message = touch.enabled
      ? contextHint().replace(/^E[: ]+/, '').replace(/ЛКМ[ ·]*/g, '').replace(/^R /, '↻ ')
      : boundText(contextHint());
    if (hint.textContent !== message) hint.textContent = message;
    hint.classList.toggle('show', !!message);
  }
  if (saveTimer > 20) { saveTimer = 0; if (state.hp > 0) saveGame(); }
  if (state.hp <= 0) { resetNight(); buildType = null; disposePreview(); openMenu('dead'); saveGame(); }
}

applySettings();
showSite();
refresh();
follow(player, state, aimBlend, recoilPitch);
updateGardenModels();
daylight(player, state, weather, elapsed);
let previous = performance.now(), accumulator = 0;
const fixed = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - previous) / 1000, .05); previous = now;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toast.classList.remove('show'); }
  if (drawTitle) {
    drawTitle.render(renderer, dt, camera.aspect);
    return;
  }
  if (!state.paused) {
    accumulator += dt;
    while (accumulator >= fixed) {
      update(fixed);
      accumulator -= fixed;
      if (state.paused) { accumulator = 0; break; }
    }
    island.material.userData.feet.value.copy(avatar.position);
    island.visible = ocean.visible = mountains.visible = !state.cave;
    minerals.visible = state.cave;
    daylight(player, state, weather, elapsed);
    meadow(player, islandAt(player.x,player.z), state.cave, state.settings.quality, elapsed);
    weatherEffects(player, weather, state.cave, state.time < 6 || state.time > 19, elapsed);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
