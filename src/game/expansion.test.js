import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createState, loadSave, recipes, labels, buildingTypes, craftItem, useItem, advanceQuest, rollEnemyDrops } from './rules.js';
import { createResource } from '../models/props.js';
import { enqueueCraft, cancelCraft, tickCraft, plantCrop, harvestCrop, fertilize, gainSkill, level, repairTool, wearTool, tickExpansion, trade, npcTask, npcFoodTask, hireHelper, collectIsland, triggerTrap, transferResources, islands, validLand, difficultyRules, upgradeStructure, flaskSpace } from './expansion.js';
import { activeSlot, readSlot, writeSlot, selectSlot, clearSlot } from './save-slots.js';
import { createBuilding, buildingBoxes, structureMaxHp, placement, placementReason } from './buildings.js';
import { updateAdventure } from './adventure.js';
import { terrain, createIsland } from '../models/terrain.js';
import { createWildlife } from './expansion-world.js';
import { animateCharacter } from '../animations/characters.js';

const context = { fire: true, workbench: true, furnace: true };
function stocked() { const s = createState(); for (const k of Object.keys(labels)) s[k] = recipes[k]?.unique ? 0 : 100; return s; }
const roundTrip = (s, player = { x: 0, z: 0 }) => loadSave(JSON.stringify({ state: s, player }));

test('stations gate advanced recipes, queue pays once and refunds on cancellation', () => {
  const s = stocked(), ore = s.ore;
  assert.match(enqueueCraft(s, 'ingot', 5, recipes, {}), /станція/);
  assert.equal(s.ore, ore);
  assert.equal(enqueueCraft(s, 'ingot', 5, recipes, context), '');
  assert.equal(s.ore, ore - 10); assert.equal(s.craftQueue.length, 5);
  assert.equal(tickCraft(s, 20, recipes, {}), ''); assert.equal(s.craftQueue[0].remaining, 6);
  assert.equal(tickCraft(s, 6, recipes, context), 'ingot'); assert.equal(s.ingot, 101);
  assert.equal(cancelCraft(s, 0, recipes), true); assert.equal(s.ore, ore - 8);
  assert.equal(cancelCraft(s, -1, recipes), false);
  s.axe = 0;
  assert.equal(enqueueCraft(s, 'axe', 1, recipes, context), '');
  assert.match(enqueueCraft(s, 'axe', 1, recipes, context), /черзі/);
  assert.equal(craftItem(s, 'rifle', false), false);
  assert.equal(craftItem(s, 'rifle', false, context), true);
});

test('queue survives reload, unique jobs remain unique, limits and invalid data are rejected', () => {
  const s = stocked(); enqueueCraft(s, 'boat', 1, recipes, context); tickCraft(s, 2, recipes, context);
  const restored = roundTrip(s).state;
  assert.equal(restored.craftQueue[0].remaining, 10);
  assert.equal(tickCraft(restored, 10, recipes, context), 'boat'); assert.equal(restored.boat, 1);
  assert.match(enqueueCraft(restored, 'boat', 1, recipes, context), /виготовлено/);
  assert.match(enqueueCraft(s, 'ingot', 999, recipes, context), /кількість/);
  s.craftQueue = [{ key: '__proto__', remaining: 1 }, { key: 'toString' }, ...Array(30).fill({ key: 'boat', remaining: -8 })];
  s.skills.mining = 10000; s.difficulty = 'invalid'; s.durability.axe = -20;
  const clean = roundTrip(s).state;
  assert.equal(clean.craftQueue.length, 1); assert.equal(clean.skills.mining, 100);
  assert.equal(clean.difficulty, 'normal'); assert.equal(clean.durability.axe, 0);
});

test('loot acquired during a unique crafting job refunds the paid job after reload', () => {
  const s = stocked(), before = s.wood;
  enqueueCraft(s, 'boat', 1, recipes, context); s.boat = 1;
  const loaded = roundTrip(s).state; assert.equal(loaded.craftQueue.length, 1);
  tickCraft(loaded, 1, recipes, context);
  assert.equal(loaded.boat, 1); assert.equal(loaded.wood, before); assert.equal(loaded.craftQueue.length, 0);
});

test('all three crops grow, use rain and fertilizer, grant seeds and farming experience', () => {
  for (const crop of ['vegetables', 'carrot', 'corn']) {
    const s = stocked(), p = { type: 'garden' }; s.structures = [p];
    assert.match(plantCrop(s, p, crop), /Посаджено/);
    assert.match(fertilize(s, p), /удобрена/);
    updateAdventure(s, 180, false, true);
    const before = s[crop]; assert.match(harvestCrop(s, p), /Урожай/);
    assert.ok(s[crop] >= before + 5); assert.equal(p.planted, false); assert.equal(s.skills.farming, 4);
  }
  const s = stocked(); s.food = 10;
  assert.match(useItem(s, 'corn'), /Використано/); assert.equal(s.food, 45);
});

test('rain collectors and helper update only through active simulation time', () => {
  const s = stocked(); s.structures = [{ type: 'rainCollector', hp: 10 }, { type: 'metalWall', hp: 100 }];
  assert.match(hireHelper(s), /найнято/); const before = s.wood;
  tickExpansion(s, 60, { x: 0, z: 0 }, true, () => .1);
  assert.equal(s.wood, before + 2); assert.equal(s.structures[0].water, 6); assert.equal(s.structures[1].hp, 105);
  assert.equal(roundTrip(s).state.structures.length, 0); // Unpositioned input is not accepted as a building.
});

test('equipment breaks, repair needs a workbench and resources; skills are bounded', () => {
  const s = stocked(); s.axe = 1; s.durability.axe = 21;
  assert.match(wearTool(s, 'axe'), /20%/);
  for (let n = 0; n < 20; n++) wearTool(s, 'axe');
  assert.match(wearTool(s, 'axe'), /зламано/); assert.equal(s.durability.axe, 0);
  assert.match(repairTool(s, 'axe', false), /верстака/);
  assert.match(repairTool(s, 'axe', true), /відремонтовано/); assert.equal(s.durability.axe, 100);
  gainSkill(s, 'mining', 200); assert.equal(level(s, 'mining'), 5);
  assert.equal(roundTrip(s).state.durability.axe, 100);
});

test('NPC exchange, task and helper charge resources once; bulk storage preserves totals', () => {
  const s = stocked(); const wood = s.wood;
  assert.match(trade(s, 'ore'), /завершено/); assert.equal(s.wood, wood - 5);
  assert.match(npcTask(s), /відновлено/); const after = s.ingot;
  npcTask(s); assert.equal(s.ingot, after);
  hireHelper(s); const leather = s.leather; hireHelper(s); assert.equal(s.leather, leather);
  const chest = { items: { wood: 3 } }, total = s.wood + 3;
  transferResources(s, chest); assert.equal(s.wood, 0); assert.equal(chest.items.wood, total); assert.equal(s.berries, 100);
});

test('events spawn, persist, expire; island resources have persistent cooldowns', () => {
  const s = createState(); s.eventTimer = 0;
  assert.match(tickExpansion(s, 1, { x: 0, z: 0 }, false, () => 0), /Вантаж/);
  assert.equal(roundTrip(s).state.event.type, 'cargo');
  tickExpansion(s, 181, { x: 0, z: 0 }, false); assert.equal(s.event, null);
  for (const i of islands) {
    assert.match(collectIsland(s, i.id), /Здобуто/);
    assert.match(collectIsland(s, i.id), /відновлюється/);
    assert.equal(roundTrip(s).state.islandHarvest[i.id], 180);
  }
});

test('neighbor island geometry agrees with terrain, positions survive save and sea is blocked', () => {
  assert.equal(validLand(340, 0), false);
  for (const i of islands) {
    assert.equal(validLand(i.x, i.z), true);
    const restored = roundTrip(createState(), { x: i.x, z: i.z }); assert.equal(restored.player.x, i.x);
    const model = createIsland(i), pos = model.geometry.attributes.position;
    for (let n = 0; n < pos.count; n += 17) assert.ok(Math.abs(pos.getY(n) - terrain(pos.getX(n), pos.getZ(n))) < .001);
  }
});

test('new buildings have finite geometry, reinforced doors open and save full durability', () => {
  for (const type of buildingTypes) {
    const model = createBuilding(type);
    assert.ok(!new THREE.Box3().setFromObject(model).isEmpty(), type);
    model.traverse(o => { if (o.isMesh) for (const value of o.geometry.attributes.position.array) assert.ok(Number.isFinite(value)); });
  }
  const door = { type: 'reinforcedDoor', x: 0, z: 0, y: 2, yaw: 0, hp: 130 };
  assert.equal(buildingBoxes(door).length, 1); door.open = true; assert.equal(buildingBoxes(door).length, 2);
  const s = createState(); s.structures = [door, { ...door, type: 'metalWall', hp: 180 }];
  assert.equal(roundTrip(s).state.structures[1].hp, 180);
  assert.ok(structureMaxHp('metalWall') > structureMaxHp('stoneWall'));
});

test('traps damage only nearby live enemies and respect rearming cooldown', () => {
  const e = { x: 1, z: 0, alive: true }, trap = { type: 'bearTrap', x: 0, z: 0 };
  assert.equal(triggerTrap(trap, e), 12); assert.equal(e.trapped, 4);
  assert.equal(triggerTrap(trap, e), 0);
  assert.equal(triggerTrap({ ...trap, cooldown: 0, x: 20 }, e), 0);
  assert.equal(triggerTrap({ ...trap, cooldown: 0 }, { ...e, alive: false }), 0);
});

test('existing walls and doors upgrade in place, preserve opening state and persist', () => {
  const s = stocked(), wall = { type: 'wall', x: 8, z: 10, y: 2, yaw: 0, hp: 3, open: false };
  assert.match(upgradeStructure(s, wall, false), /Поліпшено/); assert.equal(wall.type, 'stoneWall');
  const snapshot = { ...wall };
  assert.match(upgradeStructure(s, wall, false), /верстак/); assert.deepEqual(wall, snapshot);
  assert.match(upgradeStructure(s, wall, true), /Поліпшено/); assert.equal(wall.hp, 180);
  const door = { ...wall, type: 'door', open: true };
  upgradeStructure(s, door, true); assert.equal(door.type, 'reinforcedDoor'); assert.equal(door.open, true);
  s.structures = [wall, door]; assert.equal(roundTrip(s).state.structures[1].hp, 130);
});

test('upgraded wall corners can be placed and still complete the shelter objective', () => {
  const s = stocked(), wall = { type: 'metalWall', x: 0, z: 2, y: 0, yaw: 0 };
  s.structures = [{ type: 'stoneWall', x: 2, z: 0, y: 0, yaw: Math.PI / 2 }];
  assert.equal(placementReason(wall, s, { x: 0, z: -5 }, () => 0, []), '');
  s.quest = 2;
  s.structures = [ { type: 'floor', x: 0, z: 0 }, { type: 'roof', x: 0, z: 0 }, wall,
    { type: 'reinforcedDoor', x: 0, z: -2, yaw: 0 },
    { type: 'stoneWall', x: 2, z: 0, yaw: Math.PI / 2 }, { type: 'metalWall', x: -2, z: 0, yaw: Math.PI / 2 } ];
  assert.equal(advanceQuest(s), true); assert.equal(s.quest, 3);
});

test('food delivery is paid once and queued purification reserves flask space', () => {
  const s = stocked(); assert.match(npcFoodTask(s), /нагодовано/);
  const crystal = s.crystal; npcFoodTask(s); assert.equal(s.crystal, crystal);
  s.flask = 1; s.cleanWater = 0; s.dirtyWater = 4;
  enqueueCraft(s, 'cleanWater', 1, recipes, context);
  assert.equal(flaskSpace(s), 0); tickCraft(s, 3, recipes, context); assert.equal(flaskSpace(s), 0);
});

test('wildlife has its own geometry and animation, including birds', () => {
  for (const type of ['bird', 'deer', 'boar', 'wolf']) {
    const g = createWildlife(type), animation = animateCharacter(g, { enemy: true });
    animation.update(.1, { speed: 5 }); animation.hit(); animation.strike();
    assert.ok(g.userData.animal); assert.ok(g.children.length > 2);
    animation.update(1, { alive: false }); assert.equal(g.visible, false);
    animation.update(1, { alive: true }); assert.equal(g.visible, true);
  }
});

test('slots stay independent, old saves migrate only to slot one and clear is scoped', () => {
  const data = new Map([['fortinex-save', 'legacy']]);
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k) };
  assert.equal(activeSlot(storage), 1); assert.equal(readSlot(storage, 1), 'legacy'); assert.equal(readSlot(storage, 2), null);
  writeSlot(storage, 1, 'one'); writeSlot(storage, 2, 'two'); selectSlot(storage, 2);
  assert.equal(activeSlot(storage), 2); clearSlot(storage, 2);
  assert.equal(readSlot(storage, 1), 'one'); assert.equal(readSlot(storage, 2), null);
  clearSlot(storage, 1); assert.equal(readSlot(storage, 1), null);
  assert.throws(() => selectSlot(storage, 8));
  const old = loadSave(JSON.stringify({ state: { wood: 12, axe: true }, player: { x: 5, z: 6 } }));
  assert.equal(old.state.wood, 12); assert.equal(old.state.axe, 1); assert.equal(old.state.difficulty, 'normal');
});

test('difficulty modifiers distinguish peaceful, ordinary and hardcore survival', () => {
  assert.equal(difficultyRules.peaceful.damage, 0);
  assert.ok(difficultyRules.hardcore.damage > difficultyRules.normal.damage);
  assert.ok(difficultyRules.hardcore.needs > difficultyRules.normal.needs);
});

test('armed enemies drop their held weapon and occasionally drop bullets', () => {
  const s = createState();
  s.durability.pistol = 15;
  const armed = { type: 'warrior', weapon: 'pistol' };
  const armedHit = rollEnemyDrops(s, armed, () => 0.1);
  assert.equal(armedHit.weapon, 'pistol');
  assert.equal(s.pistol, 1);
  assert.equal(s.durability.pistol, 100);
  assert.ok(armedHit.bullets > 0 && s.bullets === 12 + armedHit.bullets);

  const beforeBullets = s.bullets;
  const noBulletsRoll = rollEnemyDrops(s, { type: 'sniper', weapon: 'rifle' }, () => 0.9);
  assert.equal(noBulletsRoll.weapon, 'rifle');
  assert.equal(s.rifle, 1);
  assert.equal(noBulletsRoll.bullets, 0);
  assert.equal(s.bullets, beforeBullets);

  const unarmed = rollEnemyDrops(s, { type: 'scout' }, () => 0.1);
  assert.equal(unarmed.weapon, null);
  assert.ok(unarmed.bullets > 0);

  for (const kind of ['axe', 'pickaxe', 'spear', 'bow', 'pistol', 'shotgun', 'rifle', 'crystalAxe', 'bullets']) {
    const mesh = createResource(kind);
    assert.ok(mesh.children.length > 0, `resource mesh for ${kind}`);
  }
});
