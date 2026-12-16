import { expansionLabels, expansionRecipes, expansionBuildings, expansionState, hydrateExpansion, validLand, crops, maxStructureHp } from './expansion.js';
import { loadBindings } from './controls.js';
import { caveWalkable } from './adventure.js';
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const labels = { ...expansionLabels,
  rod: 'Удочка', bait: 'Наживка', rawFish: 'Сырая рыба', cookedFish: 'Жареная рыба',
  garden: 'Грядка', seeds: 'Семена', vegetables: 'Овощи', artifact: 'Артефакт',
  circuit: 'Плата радио', antenna: 'Антенна', battery: 'Аккумулятор',
  wood: 'Древесина', stone: 'Камень', ore: 'Руда', scrap: 'Металлолом', leather: 'Шкура',
  berries: 'Ягоды', meat: 'Сырое мясо', cookedMeat: 'Жареное мясо', cannedFood: 'Консервы',
  dirtyWater: 'Грязная вода', cleanWater: 'Чистая вода',
  bandage: 'Бинт', medkit: 'Аптечка',
  axe: 'Топор', pickaxe: 'Кирка', ironAxe: 'Железный топор (улучшение)', ironPickaxe: 'Железная кирка (улучшение)', spear: 'Копьё', crystalAxe: 'Кристальный топор',
  bow: 'Лук', arrows: 'Стрелы',
  pistol: 'Пистолет', shotgun: 'Дробовик', rifle: 'Штурмовая винтовка', bullets: 'Патроны',
  armor: 'Броня', heavyArmor: 'Тяжёлая броня', exoArmor: 'Экзоброня',
  torch: 'Факел', flask: 'Фляга',
  wall: 'Стена', floor: 'Пол', door: 'Дверь', roof: 'Крыша', chest: 'Сундук', bed: 'Кровать', campfire: 'Костёр',
};
export const weaponKeys = ['axe', 'pickaxe', 'spear', 'crystalAxe', 'bow', 'pistol', 'shotgun', 'rifle'];
export const buildingTypes = [...expansionBuildings, 'floor', 'wall', 'door', 'roof', 'chest', 'bed', 'campfire', 'garden'];
export const hotbar = ['berries', 'cookedMeat', 'cleanWater', 'bandage', 'axe', 'pickaxe', 'bow', 'pistol'];
export const recipes = { ...expansionRecipes,
  rod: { cost: { wood: 4, stone: 1 }, unique: true },
  bait: { cost: { berries: 1 }, amount: 3 },
  seeds: { cost: { berries: 1 }, amount: 2 },
  garden: { cost: { wood: 4, stone: 2 } },
  cookedFish: { cost: { rawFish: 1, wood: 1 }, fire: true },
  bandage: { cost: { berries: 1, wood: 1 }, amount: 2 },
  medkit: { cost: { bandage: 2, ore: 2, cleanWater: 1 }, fire: true },
  axe: { cost: { wood: 3, stone: 2 }, unique: true },
  pickaxe: { cost: { wood: 3, stone: 4 }, unique: true },
  spear: { cost: { wood: 4, stone: 2 }, unique: true },
  bow: { cost: { wood: 6, ore: 2 }, unique: true },
  arrows: { cost: { wood: 1, stone: 1 }, amount: 5 },
  armor: { cost: { wood: 4, ore: 6 }, unique: true },
  ironAxe: { cost: { ore: 5, wood: 2 }, requires: 'axe', unique: true, fire: true },
  ironPickaxe: { cost: { ore: 5, wood: 2 }, requires: 'pickaxe', unique: true, fire: true },
  torch: { cost: { wood: 1, ore: 1 }, unique: true },
  flask: { cost: { wood: 2, stone: 2 }, unique: true },
  pistol: { cost: { ore: 8, wood: 4 }, unique: true, fire: true },
  shotgun: { cost: { ore: 10, scrap: 4, wood: 4 }, unique: true, fire: true },
  rifle: { cost: { ore: 14, scrap: 6, wood: 4 }, unique: true, fire: true },
  bullets: { cost: { ore: 1, wood: 1 }, amount: 8, fire: true },
  heavyArmor: { cost: { ore: 10, wood: 5 }, requires: 'armor', unique: true, fire: true },
  floor: { cost: { wood: 4 } }, wall: { cost: { wood: 4 } }, door: { cost: { wood: 3, stone: 1 } },
  roof: { cost: { wood: 5 } }, chest: { cost: { wood: 4, stone: 1 } },
  bed: { cost: { wood: 5, berries: 2 } }, campfire: { cost: { wood: 3, stone: 3 } },
  cookedMeat: { cost: { meat: 1, wood: 1 }, fire: true },
  cleanWater: { cost: { dirtyWater: 1, wood: 1 }, fire: true },
};
for (const key of ['pistol', 'shotgun', 'rifle', 'heavyArmor', 'ironAxe', 'ironPickaxe']) {
  recipes[key].station = 'workbench'; delete recipes[key].fire;
}
recipes.bullets = { cost: { ingot: 1, sulfur: 1 }, amount: 12, station: 'workbench' };
recipes.medkit.cost.herbs = 1;

export function createState() {
  const inventory = Object.fromEntries(Object.keys(labels).map(key => [key, 0]));
  return { ...expansionState(), ...inventory, berries: 2, bandage: 1, bullets: 12, hp: 100, food: 88, water: 92, temp: 100, stamina: 100,
    bleeding: 0, sick: 0, waveTimer: 180, waveCount: 0, day: 1, time: 8,
    paused: true, cave: false, torchOn: false, equipped: 'hands', quest: 0,
    gatheredWood: 0, gatheredStone: 0, nightDay: 0, caveExplored: false,
    fishing: 0, ruinsExplored: false, golemDefeated: false, signalSent: false, rescued: false, escaped: false, rescueTimer: 0,
    spawn: null, markers: [], structures: [], harvested: [], enemyState: [], seed: 1, grove: true,
    settings: { volume: .35, sensitivity: 1, quality: 'medium', language: 'ru', bindings: loadBindings() } };
}

export function craftReason(state, key, nearFire = false, context = {}) {
  const r = recipes[key];
  if (!r) return 'Неизвестный рецепт';
  if (r.unique && state[key]) return 'Уже изготовлено';
  if (r.requires && !state[r.requires]) return `Сначала: ${labels[r.requires]}`;
  if (r.station && !context[r.station]) return `Нужна станция: ${labels[r.station]}`;
  if (state.craftQueue.some(q => q.key === key) && r.unique) return 'Уже стоит в очереди';
  if (r.fire && !nearFire) return 'Подойди к костру';
  if (Object.entries(r.cost).some(([item, count]) => state[item] < count)) return 'Недостаточно материалов';
  return '';
}

export function craftItem(state, key, nearFire, context = {}) {
  if (craftReason(state, key, nearFire, context)) return false;
  const r = recipes[key];
  for (const [item, count] of Object.entries(r.cost)) state[item] -= count;
  state[key] += r.amount || 1;
  return true;
}

export function useItem(state, key) {
  if (!state[key]) return 'Предмета нет. Изготовь или найди его';
  if (['berries', 'cookedMeat', 'cookedFish', 'vegetables', 'carrot', 'corn', 'cannedFood'].includes(key)) {
    if (state.food >= 100) return 'Ты уже сыт';
    state[key]--;
    state.food = clamp(state.food + ({ berries: 22, cookedMeat: 48, cookedFish: 40, vegetables: 28, cannedFood: 60, carrot: 20, corn: 35 }[key]), 0, 100);
    if (key === 'berries') state.water = clamp(state.water + 7, 0, 100);
    if (key === 'cannedFood') state.water = clamp(state.water + 15, 0, 100);
    if (state.bleeding > 0) state.bleeding = Math.max(0, state.bleeding - 4);
    return `Использовано: ${labels[key]}`;
  }
  if (key === 'bandage') {
    if (state.hp >= 100 && state.bleeding <= 0) return 'У тебя нет ранений';
    state.bandage--;
    state.bleeding = 0;
    state.hp = clamp(state.hp + 20, 0, 100);
    return 'Бинт использован. Кровотечение остановлено (+20 HP)';
  }
  if (key === 'medkit') {
    if (state.hp >= 100 && state.bleeding <= 0 && state.sick <= 0) return 'Твоё здоровье в норме';
    state.medkit--;
    state.bleeding = 0; state.sick = 0;
    state.hp = clamp(state.hp + 60, 0, 100);
    return 'Аптечка использована. Травмы и болезни вылечены (+60 HP)';
  }
  if (key === 'cleanWater') {
    if (state.water >= 100) return 'Ты не чувствуешь жажды';
    state.cleanWater--; state.water = clamp(state.water + 45, 0, 100);
    state.stamina = clamp(state.stamina + 25, 0, 100);
    return 'Ты выпил чистой воды · выносливость восстановлена';
  }
  if (key === 'dirtyWater') {
    state.dirtyWater--;
    state.water = clamp(state.water + 25, 0, 100);
    if (Math.random() < 0.5) {
      state.sick = 14;
      return 'От сырой воды тебя тошнит!';
    }
    return 'Ты выпил сырой воды';
  }
  if (key === 'torch') { state.torchOn = !state.torchOn; return state.torchOn ? 'Факел зажжён (согревает)' : 'Факел потушен'; }
  if (weaponKeys.includes(key)) {
    if (state.equipped === key) { state.equipped = 'hands'; return 'Оружие убрано · Руки'; }
    state.equipped = key;
    return `Снаряжено: ${labels[key]}`;
  }
  return 'Этот предмет используется через меню';
}

export const quests = [
  'Собери древесину (3) и камень (2)', 'Изготовь топор в меню Q',
  'Укрытие · пол, 3 стены, дверь и крыша', 'Переживи ночь до рассвета',
  'Войди в пещеру и исследуй её глубины', 'Найди в руинах плату радио и записку',
  'Найди артефакт в северном проходе пещеры, далее на восток',
  'Победи древнего голема, который просыпается ночью',
  'Собери детали радио в руинах, на затонувшем корабле и в заброшенном лагере',
  'Восстанови радиостанцию у первого лагеря и подай сигнал',
  'Дождись спасателей и вернись к радиостанции',
  'Ты спасён! Можешь продолжить свободную игру',
];
export function advanceQuest(state) {
  const old = state.quest;
  if (state.quest === 0 && state.gatheredWood >= 3 && state.gatheredStone >= 2) state.quest++;
  if (state.quest === 1 && state.axe) state.quest++;
  if (state.quest === 2 && state.structures.some(floor => {
    if (floor.type !== 'floor' || !state.structures.some(b => b.type === 'roof' && Math.hypot(b.x-floor.x,b.z-floor.z)<.1)) return false;
    const edges = [[0,2,0],[0,-2,0],[2,0,Math.PI/2],[-2,0,Math.PI/2]];
    const frames = edges.map(([x,z,yaw]) => state.structures.find(b => ['wall','door','stoneWall','metalWall','reinforcedDoor'].includes(b.type) && Math.hypot(b.x-floor.x-x,b.z-floor.z-z)<.1 && Math.abs(Math.sin(b.yaw-yaw))<.1));
    return frames.every(Boolean) && frames.some(b => ['door','reinforcedDoor'].includes(b.type));
  })) state.quest++;
  if (state.quest === 3 && state.hp > 0) {
    if (state.time >= 20 && !state.nightDay) state.nightDay = state.day;
    if (state.nightDay && state.day > state.nightDay && state.time >= 6 && state.time < 20) state.quest++;
  }
  if (state.quest === 4 && state.caveExplored) state.quest++;
  if (state.quest === 5 && state.ruinsExplored) state.quest++;
  if (state.quest === 6 && state.artifact) state.quest++;
  if (state.quest === 7 && state.golemDefeated) state.quest++;
  if (state.quest === 8 && state.circuit && state.antenna && state.battery) state.quest++;
  if (state.quest === 9 && state.signalSent) state.quest++;
  if (state.quest === 10 && state.escaped) state.quest++;
  return state.quest !== old;
}

export function seededRandom(seed) {
  let value = seed >>> 0;
  return () => { value += 0x6D2B79F5; let t = value; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function insideBox(x, z, box, radius = .53) {
  const c = Math.cos(box.yaw || 0), s = Math.sin(box.yaw || 0), dx = x - box.x, dz = z - box.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return (lx - clamp(lx, -box.halfX, box.halfX)) ** 2 + (lz - clamp(lz, -box.halfZ, box.halfZ)) ** 2 < radius ** 2;
}

export function enemyIntent(enemy, player, time, elapsed) {
  const dx = player.x - enemy.x, dz = player.z - enemy.z, d = Math.hypot(dx, dz);
  const night = time >= 20 || time < 6;
  if (player.cave) return { x: enemy.spawnX, z: enemy.spawnZ, speed: .8, attack: false };

  // Support legacy types for unit tests
  if (enemy.type === 'nocturnal' && !night) return { x: enemy.spawnX, z: enemy.spawnZ, speed: .7, attack: false };
  if (enemy.type === 'skittish' && (d < 10 || enemy.hp < 3)) return { x: enemy.x - dx, z: enemy.z - dz, speed: 3.5, attack: false };
  const guardRange = Math.hypot(player.x - enemy.spawnX, player.z - enemy.spawnZ);
  if (enemy.type === 'guard' && guardRange >= 20) return { x: enemy.spawnX, z: enemy.spawnZ, speed: .9, attack: false };

  // Wildlife AI
  if (enemy.isAnimal) {
    if (enemy.type === 'deer' || enemy.type === 'bird') {
      if (d < 22 || enemy.hp < enemy.maxHp) return { x: enemy.x - dx, z: enemy.z - dz, speed: 6.5, attack: false };
    } else if (enemy.type === 'boar') {
      if (d < 14 || enemy.hp < enemy.maxHp) return { x: player.x, z: player.z, speed: d < 1.8 ? 0 : 4.2, attack: d < 1.9 };
    } else if (enemy.type === 'wolf') {
      if (d < (night ? 45 : 26) || enemy.hp < enemy.maxHp) return { x: player.x, z: player.z, speed: d < 1.7 ? 0 : 4.8, attack: d < 1.9 };
    }
    return {
      x: enemy.spawnX + Math.sin(elapsed * .22 + enemy.phase) * 14,
      z: enemy.spawnZ + Math.cos(elapsed * .22 + enemy.phase) * 14,
      speed: 1.4,
      attack: false,
    };
  }

  // Hostiles & Bosses
  const aggroRange = enemy.isBoss ? 140 : night ? 75 : enemy.type === 'sniper' ? 58 : enemy.type === 'stalker' ? 60 : enemy.type === 'berserker' ? 56 : (enemy.type === 'guard' ? 18 : 48);

  if (d < aggroRange) {
    if (enemy.type === 'shaman' || enemy.type === 'sniper') {
      const minD = enemy.type === 'sniper' ? 14 : 7;
      const maxD = enemy.type === 'sniper' ? 32 : 18;
      if (d < minD) return { x: enemy.x - dx, z: enemy.z - dz, speed: 3.1, attack: false, shoot: d < maxD + 6 };
      if (d > maxD) return { x: player.x, z: player.z, speed: 2.5, attack: false, shoot: enemy.type === 'sniper' && d < 38 };
      return { x: enemy.x, z: enemy.z, speed: 0, attack: d < 2.0, shoot: true };
    }
    if (enemy.bossType === 'pyro' || enemy.bossType === 'commander' || enemy.bossType === 'brood') {
      const ideal = enemy.bossType === 'commander' ? 15 : 11;
      if (d > ideal) return { x: player.x, z: player.z, speed: enemy.bossType === 'commander' ? 2.6 : 2.5, attack: false, shoot: d < 42 };
      return { x: player.x, z: player.z, speed: 1.8, attack: d < 3.2, shoot: true };
    }

    const speed = enemy.isBoss
      ? (enemy.bossType === 'reaper' ? 3.8 : (night ? 2.9 : 2.5))
      : enemy.type === 'stalker' ? (night ? 4.8 : 4.0)
      : enemy.type === 'scout' ? (night ? 4.2 : 3.6)
      : enemy.type === 'berserker' ? 3.3
      : (night ? 2.9 : 2.4);
    const attackRange = enemy.isBoss ? 3.2 : 1.95;
    return {
      x: player.x,
      z: player.z,
      speed: d < attackRange * 0.85 ? 0 : speed,
      attack: d < attackRange,
    };
  }

  const wanderRadius = enemy.isBoss ? 18 : enemy.type === 'scout' ? 14 : 8;
  return {
    x: enemy.spawnX + Math.sin(elapsed * .25 + enemy.phase) * wanderRadius,
    z: enemy.spawnZ + Math.cos(elapsed * .25 + enemy.phase) * wanderRadius,
    speed: 1.1,
    attack: false,
  };
}

// Only accept bounded, known values from browser storage; older saves retain inventory and position.
export function loadSave(raw) {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw), source = data.state;
    if (!source || typeof source !== 'object' || Array.isArray(source)) return null;
    const state = createState();
    // Original islands can have buildings in the former spawn clearing.
    state.grove = source.grove === true;
    for (const key of Object.keys(labels)) {
      if (Number.isFinite(source[key])) state[key] = clamp(Math.floor(source[key]), 0, 100000);
      if (recipes[key]?.unique) state[key] = source[key] === true || state[key] > 0 ? 1 : 0;
    }
    hydrateExpansion(state, source, recipes, weaponKeys);
    for (const key of ['hp', 'food', 'water', 'temp', 'stamina', 'day', 'time', 'quest', 'gatheredWood', 'gatheredStone', 'nightDay', 'seed']) {
      if (Number.isFinite(source[key])) state[key] = clamp(source[key], 0, ['hp', 'food', 'water', 'temp', 'stamina'].includes(key) ? 100 : 4294967295);
    }
    state.seed = Math.floor(state.seed); state.nightDay = Math.floor(state.nightDay);
    state.day = Math.max(1, Math.floor(state.day)); state.time %= 24; state.quest = Math.min(quests.length - 1, Math.floor(state.quest));
    for (const key of ['cave', 'torchOn', 'caveExplored', 'caveLoot', 'ruinsExplored', 'golemDefeated', 'signalSent', 'rescued', 'escaped']) state[key] = source[key] === true;
    state.rescueTimer = Number.isFinite(source.rescueTimer) ? clamp(source.rescueTimer, 0, 60) : 60;
    state.fishing = Number.isFinite(source.fishing) ? clamp(source.fishing, 0, 6) : 0;
    if (weaponKeys.includes(source.equipped) && state[source.equipped]) state.equipped = source.equipped;
    if (source.weapon === 1) state.axe = Math.max(1, state.axe);
    if (Number.isFinite(source.wallKit)) state.wall = Math.max(state.wall, clamp(Math.floor(source.wallKit),0,100000));
    if (!state.flask) state.dirtyWater = state.cleanWater = 0;
    state.cleanWater = Math.min(4,state.cleanWater); state.dirtyWater = Math.min(4-state.cleanWater,state.dirtyWater);
    const position = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && validLand(p.x, p.z);
    state.spawn = position(source.spawn) && validLand(source.spawn.x,source.spawn.z) ? { x: source.spawn.x, z: source.spawn.z } : null;
    state.markers = (Array.isArray(source.markers) ? source.markers : []).filter(position).slice(0, 20).map(p => ({ x: p.x, z: p.z }));
    state.structures = (Array.isArray(source.structures) ? source.structures : []).filter(b => position(b) && buildingTypes.includes(b.type) && Number.isFinite(b.y) && b.y >= -10 && b.y < 50 && Number.isFinite(b.yaw)).slice(0, 500).map(b => ({ type: b.type, x: b.x, y: b.y, z: b.z, yaw: b.yaw, open: b.open === true,
      hp: Number.isFinite(b.hp) ? clamp(b.hp, 1, maxStructureHp(b.type)) : maxStructureHp(b.type),
      water: Number.isFinite(b.water) ? clamp(b.water, 0, 12) : 0,
      cooldown: Number.isFinite(b.cooldown) ? clamp(b.cooldown, 0, 30) : 0,
      crop: Object.hasOwn(crops, b.crop) ? b.crop : 'vegetables', fertilized: b.fertilized === true,
      planted: b.type === 'garden' && b.planted === true,
      growth: Number.isFinite(b.growth) ? clamp(b.growth, 0, crops[b.crop]?.duration || 120) : 0,
      moisture: Number.isFinite(b.moisture) ? clamp(b.moisture, 0, crops[b.crop]?.duration || 120) : 0,
      items: b.type==='chest' ? Object.fromEntries(['ingot', 'crystal', 'sulfur', 'herbs', 'fertilizer', 'carrotSeeds', 'cornSeeds', 'carrot', 'corn', 'wood', 'stone', 'ore', 'scrap', 'leather', 'berries', 'meat', 'cookedMeat', 'cannedFood', 'rawFish', 'cookedFish', 'seeds', 'vegetables', 'bait', 'dirtyWater', 'cleanWater', 'arrows', 'bullets', 'bandage', 'medkit'].map(k => [k, Number.isFinite(b.items?.[k]) ? clamp(Math.floor(b.items[k]), 0, 100000) : 0])) : {} }));
    state.harvested = [...new Set((Array.isArray(source.harvested) ? source.harvested : []).filter(id => typeof id === 'string' && /^(tree|rock)-\d{1,3}$/.test(id)))].slice(0,850);
    state.enemyState = (Array.isArray(source.enemyState) ? source.enemyState : []).slice(0,50).map(e => position(e) && Number.isFinite(e.hp) && Number.isFinite(e.respawn) ? {
      x:e.x,z:e.z,hp:clamp(e.hp,0,200),alive:e.alive===true&&e.hp>0,respawn:clamp(e.respawn,0,300),attack:Number.isFinite(e.attack)?clamp(e.attack,0,1.2):1,cacheOre:clamp(Number(e.cacheOre)||0,0,3),
    } : null);
    state.settings.volume = Number.isFinite(source.settings?.volume) ? clamp(source.settings.volume, 0, 1) : .35;
    state.settings.sensitivity = Number.isFinite(source.settings?.sensitivity) ? clamp(source.settings.sensitivity, .3, 2.5) : 1;
    state.settings.quality = ['low', 'medium', 'high'].includes(source.settings?.quality) ? source.settings.quality : 'medium';
    state.settings.bindings = loadBindings(source.settings?.bindings);
    const player = position(data.player) && validLand(data.player.x,data.player.z) ? { x: data.player.x, z: data.player.z } : { x: 0, z: 0 };
    if (state.cave && !caveWalkable(player.x,player.z)) state.cave=false;
    return { state, player };
  } catch { return null; }
}

/** Roll and apply inventory loot when an enemy or animal is defeated. */
export function rollEnemyDrops(state, enemy, rand = Math.random) {
  const drops = [];
  const grant = (key, amount = 1) => {
    state[key] = (state[key] || 0) + amount;
    drops.push({ key, amount });
  };
  if (enemy.isAnimal) {
    grant('meat', enemy.type === 'bird' ? 1 : 2);
    if (enemy.type !== 'bird') grant('leather', 1);
    return { drops, weapon: null, bullets: 0 };
  }
  let weapon = null;
  if (enemy.weapon && weaponKeys.includes(enemy.weapon)) {
    weapon = enemy.weapon;
    grant(weapon, 1);
    if (state.durability) state.durability[weapon] = 100;
  }
  const hasFirearm = ['pistol', 'shotgun', 'rifle'].includes(enemy.weapon);
  const bulletChance = enemy.isBoss ? 0.8 : hasFirearm ? 0.55 : 0.25;
  let bullets = 0;
  if (rand() < bulletChance) {
    bullets = hasFirearm ? (enemy.isBoss ? 10 : 3 + Math.floor(rand() * 5)) : 2 + Math.floor(rand() * 3);
    grant('bullets', bullets);
  }
  if (enemy.isBoss) {
    if (enemy.bossType === 'golem') {
      state.golemDefeated = true;
      if (!state.crystalAxe) grant('crystalAxe', 1);
      if (!state.heavyArmor) grant('heavyArmor', 1);
      grant('crystal', 3);
    } else if (enemy.bossType === 'pyro') {
      if (!state.exoArmor && rand() < 0.65) grant('exoArmor', 1);
      grant('sulfur', 4);
      grant('medkit', 1);
    } else if (enemy.bossType === 'reaper') {
      if (!state.heavyArmor) grant('heavyArmor', 1);
      grant('crystal', 2);
      grant('medkit', 1);
    } else if (enemy.bossType === 'commander') {
      grant('scrap', 4);
      grant('medkit', 1);
    } else if (enemy.bossType === 'brood') {
      grant('herbs', 4);
      grant('crystal', 2);
      grant('medkit', 1);
    }
  } else {
    if ((hasFirearm || enemy.type === 'warrior') && rand() < 0.35) grant('scrap', 1);
    if (rand() < 0.2) grant('bandage', 1);
  }
  return { drops, weapon, bullets };
}
