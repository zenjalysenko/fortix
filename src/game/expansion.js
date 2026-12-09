// Shared gameplay rules; no renderer or browser storage dependencies.
export const islands = [
  { id: 'swamp', name: 'Топяной остров', x: -440, z: 0, radius: 65, color: '#435e38', resource: 'herbs', hazard: 'Ядовитые испарения: расход воды', reward: 4 },
  { id: 'snow', name: 'Снежные горы', x: 0, z: -440, radius: 65, color: '#dce9ee', resource: 'crystal', hazard: 'Мороз: держите факел или ищите костёр', reward: 3 },
  { id: 'volcano', name: 'Вулканический остров', x: 440, z: 0, radius: 65, color: '#57433f', resource: 'sulfur', hazard: 'Жара: расход воды; центр кратера обжигает', reward: 4 },
];
export const expansionBuildings = ['workbench', 'furnace', 'stoneWall', 'metalWall', 'reinforcedDoor', 'spikes', 'bearTrap', 'tripwire', 'rainCollector'];
export const expansionLabels = {
  ingot: 'Металлический слиток', crystal: 'Горный кристалл', sulfur: 'Сера', herbs: 'Лечебные травы',
  workbench: 'Верстак', furnace: 'Плавильня', stoneWall: 'Каменная стена', metalWall: 'Металлическая стена', reinforcedDoor: 'Укреплённая дверь',
  spikes: 'Колья', bearTrap: 'Капкан', tripwire: 'Растяжка', boat: 'Лодка', rainCollector: 'Сборщик дождя',
  fertilizer: 'Удобрение', carrotSeeds: 'Семена моркови', cornSeeds: 'Семена кукурузы', carrot: 'Морковь', corn: 'Кукуруза',
};
export const expansionRecipes = {
  workbench: { cost: { wood: 10, stone: 4 } }, furnace: { cost: { stone: 12, wood: 4 } },
  ingot: { cost: { ore: 2, wood: 1 }, station: 'furnace', duration: 6 },
  stoneWall: { cost: { stone: 8, wood: 2 } }, metalWall: { cost: { ingot: 4, wood: 2 }, station: 'workbench' },
  reinforcedDoor: { cost: { ingot: 3, wood: 4 }, station: 'workbench' },
  spikes: { cost: { wood: 5, stone: 2 } }, bearTrap: { cost: { ingot: 2 }, station: 'workbench' },
  tripwire: { cost: { ingot: 1, sulfur: 2 }, station: 'workbench' },
  boat: { cost: { wood: 18, ingot: 3, leather: 2 }, station: 'workbench', unique: true, duration: 12 },
  crystalAxe: { cost: { crystal: 5, ingot: 4, wood: 4 }, station: 'workbench', unique: true },
  exoArmor: { cost: { crystal: 8, ingot: 10, sulfur: 4 }, station: 'workbench', unique: true, requires: 'heavyArmor' },
  rainCollector: { cost: { wood: 6, leather: 2 } }, fertilizer: { cost: { berries: 2, herbs: 1 }, amount: 2 },
  carrotSeeds: { cost: { berries: 2 }, amount: 3 }, cornSeeds: { cost: { berries: 3 }, amount: 3 },
};
export const skillNames = { mining: 'Добыча', building: 'Строительство', hunting: 'Охота', farming: 'Земледелие' };
export const crops = {
  vegetables: { name: 'Овощи', seed: 'seeds', duration: 120, yield: 3, food: 28 },
  carrot: { name: 'Морковь', seed: 'carrotSeeds', duration: 90, yield: 4, food: 20 },
  corn: { name: 'Кукуруза', seed: 'cornSeeds', duration: 180, yield: 5, food: 35 },
};
export const resources = ['wood', 'stone', 'ore', 'scrap', 'leather', 'ingot', 'crystal', 'sulfur', 'herbs'];
export const difficultyNames = { peaceful: 'Спокойное строительство', normal: 'Обычное выживание', hardcore: 'Хардкор' };
export const difficultyRules = {
  peaceful: { damage: 0, needs: .25, yield: 2 }, normal: { damage: 1, needs: 1, yield: 1 }, hardcore: { damage: 1.65, needs: 1.6, yield: 1 },
};
const bounded = (value, max, fallback = 0) => Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : fallback;
export const level = (state, skill) => Math.min(5, Math.floor((state.skills[skill] || 0) / 20));
export function gainSkill(state, skill, amount = 1) { state.skills[skill] = Math.min(100, state.skills[skill] + amount); }
export function islandAt(x, z) { return islands.find(i => Math.hypot(x - i.x, z - i.z) < i.radius); }
export function validLand(x, z) { return Math.hypot(x, z) <= 286 || islands.some(i => Math.hypot(x - i.x, z - i.z) <= i.radius - 4); }
export function expansionState() {
  return { skills: { mining: 0, building: 0, hunting: 0, farming: 0 }, durability: {}, craftQueue: [], difficulty: 'normal',
    helper: false, helperTimer: 60, npcQuest: false, npcFoodQuest: false, eventTimer: 100, event: null, islandHarvest: {}, expedition: null };
}
export function hydrateExpansion(state, source, recipes, weapons) {
  state.difficulty = Object.hasOwn(difficultyRules, source.difficulty) ? source.difficulty : 'normal';
  for (const key of Object.keys(skillNames)) state.skills[key] = bounded(source.skills?.[key], 100);
  for (const key of weapons) state.durability[key] = bounded(source.durability?.[key], 100, 100);
  state.helper = source.helper === true; state.npcQuest = source.npcQuest === true; state.npcFoodQuest = source.npcFoodQuest === true;
  state.helperTimer = bounded(source.helperTimer, 60, 60); state.eventTimer = bounded(source.eventTimer, 240, 100);
  const position = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && validLand(p.x, p.z);
  if (['cargo', 'distress', 'trader'].includes(source.event?.type) && position(source.event))
    state.event = { type: source.event.type, x: source.event.x, z: source.event.z, remaining: bounded(source.event.remaining, 180, 180) };
  if (islands.some(i => i.id === source.expedition)) state.expedition = source.expedition;
  for (const i of islands) state.islandHarvest[i.id] = bounded(source.islandHarvest?.[i.id], 180);
  state.craftQueue = (Array.isArray(source.craftQueue) ? source.craftQueue : []).slice(0, 20)
    .filter(q => q && Object.hasOwn(recipes, q.key))
    .map(q => ({ key: q.key, remaining: bounded(q.remaining, recipes[q.key].duration || 3, recipes[q.key].duration || 3) }));
  // Ingredients were paid before saving; keep at most one job per unique item.
  const seen = new Set();
  state.craftQueue = state.craftQueue.filter(q => !recipes[q.key].unique || (!seen.has(q.key) && seen.add(q.key)));
}
export function missingMaterials(state, recipe, count = 1) {
  return Object.entries(recipe.cost).filter(([key, amount]) => (state[key] || 0) < amount * count)
    .map(([key, amount]) => [key, amount * count - (state[key] || 0)]);
}
export function enqueueCraft(state, key, count, recipes, context) {
  const r = Object.hasOwn(recipes, key) ? recipes[key] : null;
  if (!r || ![1, 5, 10].includes(count)) return 'Неверный рецепт или количество';
  if (r.unique && (count !== 1 || state[key] || state.craftQueue.some(q => q.key === key))) return 'Уже изготовлено или стоит в очереди';
  if (state.craftQueue.length + count > 20) return 'Очередь вмещает 20 предметов';
  if (r.requires && !state[r.requires]) return 'Сначала изготовьте базовый инструмент';
  if (r.station && !context[r.station]) return `Нужна станция: ${expansionLabels[r.station]}`;
  if (r.fire && !context.fire) return 'Подойдите к костру';
  if (missingMaterials(state, r, count).length) return 'Недостаточно материалов';
  for (const [k, n] of Object.entries(r.cost)) state[k] -= n * count;
  for (let i = 0; i < count; i++) state.craftQueue.push({ key, remaining: (r.duration || 3) / (1 + level(state, 'building') * .1) });
  return '';
}
export function cancelCraft(state, index, recipes) {
  if (!Number.isInteger(index) || index < 0 || index >= state.craftQueue.length) return false;
  const [q] = state.craftQueue.splice(index, 1);
  for (const [k, n] of Object.entries(recipes[q.key].cost)) state[k] += n;
  return true;
}
export function tickCraft(state, dt, recipes, context) {
  const q = state.craftQueue[0]; if (!q) return '';
  const r = recipes[q.key];
  // Loot can grant a unique item while its paid crafting job is still waiting.
  if (r.unique && state[q.key]) { cancelCraft(state, 0, recipes); return ''; }
  if ((r.station && !context[r.station]) || (r.fire && !context.fire)) return '';
  q.remaining -= dt;
  if (q.remaining > 0) return '';
  state[q.key] += r.amount || 1; state.craftQueue.shift(); gainSkill(state, 'building');
  if (Object.hasOwn(state.durability, q.key)) state.durability[q.key] = 100;
  return q.key;
}
export function wearTool(state, key) {
  if (key === 'hands') return '';
  const hp = state.durability[key] ?? 100;
  if (hp <= 0) return 'Инструмент сломан. Почините его у верстака в инвентаре';
  state.durability[key] = Math.max(0, hp - 1);
  return hp > 20 && hp - 1 <= 20 ? 'Осталось 20% прочности — скоро потребуется ремонт' : '';
}
export function repairTool(state, key, nearWorkbench) {
  if (!state[key] || !nearWorkbench) return 'Для ремонта подойдите к верстаку';
  if ((state.durability[key] ?? 100) >= 100) return 'Ремонт не требуется';
  if (state.wood < 2 || state.ore < 1) return 'Для ремонта нужны 2 дерева и 1 руда';
  state.wood -= 2; state.ore--; state.durability[key] = 100; return 'Снаряжение отремонтировано';
}
export function transferResources(state, chest) {
  for (const k of resources) { chest.items[k] = (chest.items[k] || 0) + state[k]; state[k] = 0; }
}
export function flaskSpace(state) {
  const reserved = state.craftQueue.filter(q => q.key === 'cleanWater').length;
  return state.flask ? Math.max(0, 4 - state.cleanWater - state.dirtyWater - reserved) : 0;
}
export function plantCrop(state, plot, crop) {
  const spec = crops[crop];
  if (!spec || plot.planted) return 'Грядка уже занята';
  if (!state[spec.seed]) return 'Нет семян';
  state[spec.seed]--; Object.assign(plot, { planted: true, crop, growth: 0, moisture: 0, fertilized: false });
  return 'Посажено. Полейте грядку или дождитесь дождя';
}
export function harvestCrop(state, plot) {
  const crop = crops[plot.crop] ? plot.crop : 'vegetables', spec = crops[crop];
  if (!plot.planted || plot.growth < spec.duration) return 'Урожай ещё не созрел';
  const amount = spec.yield + Math.floor(level(state, 'farming') / 2) + (plot.fertilized ? 2 : 0);
  state[crop] += amount; state[spec.seed] += 2; plot.planted = false; plot.growth = 0; plot.fertilized = false;
  gainSkill(state, 'farming', 4); return `Урожай: ${spec.name} ×${amount}, семена ×2`;
}
export function fertilize(state, plot) {
  if (!plot.planted || plot.fertilized || !state.fertilizer) return 'Нужны посевы без удобрения и удобрение';
  state.fertilizer--; plot.fertilized = true; return 'Грядка удобрена: рост быстрее, урожай +2';
}
export function trade(state, offer) {
  const offers = { ore: ['wood', 5, 'ore', 2], herbs: ['stone', 4, 'herbs', 2], crystal: ['ingot', 2, 'crystal', 1] };
  const r = offers[offer]; if (!r || state[r[0]] < r[1]) return 'Недостаточно ресурсов для обмена';
  state[r[0]] -= r[1]; state[r[2]] += r[3]; return 'Обмен завершён';
}
export function npcTask(state) {
  if (state.npcQuest) return 'Спасибо! Задание уже выполнено';
  if (state.wood < 15) return 'Принесите 15 дерева для ремонта лагеря. Награда: 4 слитка';
  state.wood -= 15; state.ingot += 4; state.npcQuest = true; return 'Лагерь восстановлен! Получено 4 слитка';
}
export function npcFoodTask(state) {
  if (state.npcFoodQuest) return 'Поставка еды уже завершена';
  if (state.carrot < 6 || state.corn < 3) return 'Принесите 6 моркови и 3 кукурузы. Награда: 3 кристалла';
  state.carrot -= 6; state.corn -= 3; state.crystal += 3; state.npcFoodQuest = true;
  return 'Выжившие накормлены! Получено 3 кристалла';
}
export const structureUpgrades = { wall: 'stoneWall', stoneWall: 'metalWall', door: 'reinforcedDoor' };
export function upgradeStructure(state, building, nearWorkbench) {
  const next = structureUpgrades[building.type], recipe = expansionRecipes[next];
  if (!recipe) return 'Постройка уже максимально улучшена';
  if (recipe.station && !nearWorkbench) return 'Поставьте верстак рядом с постройкой';
  if (missingMaterials(state, recipe).length) return 'Недостаточно материалов для улучшения';
  for (const [key, n] of Object.entries(recipe.cost)) state[key] -= n;
  building.type = next; building.hp = maxStructureHp(next); gainSkill(state, 'building', 3);
  return `Улучшено: ${expansionLabels[next]}`;
}
export function hireHelper(state) {
  if (state.helper) return 'Помощник уже нанят';
  if (state.leather < 3) return 'Помощнику нужны 3 шкуры';
  state.leather -= 3; state.helper = true; return 'Помощник нанят: каждые 60 секунд приносит дерево и чинит базу';
}
export function collectIsland(state, id) {
  const i = islands.find(i => i.id === id);
  if (!i || state.islandHarvest[id] > 0) return 'Месторождение восстанавливается';
  state[i.resource] += i.reward; state.islandHarvest[id] = 180; gainSkill(state, 'mining', 3);
  return `Добыто: ${expansionLabels[i.resource]} ×${i.reward}`;
}
export function tickExpansion(state, dt, player, raining, random = Math.random) {
  for (const i of islands) state.islandHarvest[i.id] = Math.max(0, (state.islandHarvest[i.id] || 0) - dt);
  for (const b of state.structures) {
    if (b.type === 'rainCollector' && raining) b.water = Math.min(12, (b.water || 0) + dt / 10);
    if (b.cooldown) b.cooldown = Math.max(0, b.cooldown - dt);
  }
  if (state.helper) {
    state.helperTimer -= dt;
    if (state.helperTimer <= 0) {
      state.helperTimer = 60; state.wood += 2;
      for (const b of state.structures) if (b.hp < maxStructureHp(b.type)) b.hp = Math.min(maxStructureHp(b.type), b.hp + 5);
    }
  }
  if (state.event) {
    state.event.remaining -= dt;
    if (state.event.remaining <= 0) state.event = null;
    return '';
  }
  state.eventTimer -= dt;
  if (state.eventTimer > 0 || state.cave || islandAt(player.x, player.z)) return '';
  const types = ['cargo', 'distress', 'trader'], type = types[Math.min(2, Math.floor(random() * 3))];
  const angle = random() * Math.PI * 2;
  const x = type === 'cargo' ? Math.cos(angle) * 276 : 30 + Math.cos(angle) * 18;
  const z = type === 'cargo' ? Math.sin(angle) * 276 : 10 + Math.sin(angle) * 18;
  state.event = { type, x, z, remaining: 180 }; state.eventTimer = 180 + random() * 60;
  return `Событие: ${eventNames[type]}. Место отмечено на карте на 3 минуты`;
}
export const eventNames = { cargo: 'Груз на берегу', distress: 'Сигнал бедствия', trader: 'Странствующий торговец' };
export function resolveEvent(state) {
  const type = state.event?.type;
  if (type === 'cargo') { state.scrap += 5; state.ingot += 2; }
  else if (type === 'distress') { state.medkit++; state.herbs += 3; gainSkill(state, 'hunting', 3); }
  else return '';
  state.event = null; return type === 'cargo' ? 'Груз найден: 5 лома и 2 слитка' : 'Вы помогли выжившему: аптечка и 3 травы';
}
export function maxStructureHp(type) {
  return { floor: 35, wall: 30, door: 25, roof: 30, chest: 30, bed: 25, campfire: 25, garden: 20,
    stoneWall: 90, metalWall: 180, reinforcedDoor: 130, workbench: 60, furnace: 90, spikes: 35, bearTrap: 45, tripwire: 20, rainCollector: 40 }[type] || 30;
}
export const trapTypes = ['spikes', 'bearTrap', 'tripwire'];
export function triggerTrap(trap, enemy) {
  if (!trapTypes.includes(trap.type) || trap.cooldown > 0 || !enemy.alive || Math.hypot(trap.x - enemy.x, trap.z - enemy.z) > 1.7) return 0;
  const damage = { spikes: 5, bearTrap: 12, tripwire: 24 }[trap.type];
  trap.cooldown = trap.type === 'spikes' ? 2 : 30;
  if (trap.type === 'bearTrap') enemy.trapped = 4;
  return damage;
}
