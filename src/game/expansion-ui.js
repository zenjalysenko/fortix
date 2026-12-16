import { islands, islandAt, skillNames, level, crops, eventNames, plantCrop, fertilize, trade, npcTask, npcFoodTask, structureUpgrades, upgradeStructure, expansionRecipes, missingMaterials, hireHelper, collectIsland, resolveEvent, repairTool, flaskSpace } from './expansion.js';
import { activeSlot, readSlot, writeSlot, selectSlot } from './save-slots.js';

export function createExpansionUI({ state, player, labels, weaponKeys, button, notify, saveGame, openMenu, renderMenu, start, loadSave, travel, reload, rebuildBuilding }) {
  let activePlot = null, activeStructure = null;
  const near = (x, z, radius = 5) => !state.cave && Math.hypot(player.x - x, player.z - z) < radius;
  const nearStation = type => !state.cave && state.structures.some(b => b.type === type && near(b.x, b.z));
  const boatHere = () => near(-274, -65, 14) || islands.some(i => near(i.x - 68, i.z, 12));
  const npcs = [{ x: 8, z: 12, name: 'Міра · майстриня табору' }, { x: -258, z: -60, name: 'Лев · торговець' }];
  function menu(kind) {
    if (kind === 'skills') return `<h1>Навички</h1><p>Досвід зростає з кожною дією. Найвищий рівень — 5.</p>${Object.entries(skillNames).map(([k, name]) => `<div class="storage-row"><span>${name}<small>${Math.floor(state.skills[k])}/100 досвіду · Рівень ${level(state, k)}/5</small></span></div>`).join('')}<p>Видобуток дає більше ресурсів, будівництво прискорює крафт, полювання збільшує шкоду тваринам, а рільництво покращує врожай.</p>${button('resume', 'Повернутися')}`;
    if (kind === 'npc') return `<h1>Уцілілі</h1><p>Обмін відбувається одразу. Помічник приносить деревину й ремонтує базу щохвилини активної гри.</p><div class="actions">${button('trade:ore', '5 деревини → 2 руди', state.wood < 5 ? 'disabled' : '')}${button('trade:herbs', '4 каменю → 2 трави', state.stone < 4 ? 'disabled' : '')}${button('trade:crystal', '2 зливки → 1 кристал', state.ingot < 2 ? 'disabled' : '')}</div><h2>Ремонт табору</h2><p>${state.npcQuest ? 'Виконано · нагороду отримано' : 'Принеси 15 одиниць деревини й отримай 4 зливки.'}</p>${button('npc-task', 'Віддати деревину', state.npcQuest || state.wood < 15 ? 'disabled' : '')}${button('hire', state.helper ? 'Помічника найнято' : 'Найняти помічника · 3 шкури', state.helper || state.leather < 3 ? 'disabled' : '')}<h2>Постачання їжі</h2><p>${state.npcFoodQuest ? 'Виконано' : '6 морквин і 3 качани кукурудзи → 3 кристали'}</p>${button('npc-food', 'Передати врожай', state.npcFoodQuest || state.carrot < 6 || state.corn < 3 ? 'disabled' : '')}${button('resume', 'Повернутися')}`;
    if (kind === 'boat') return `<h1>Морські подорожі</h1><p>Виготов човен біля верстака й приходь на рибальську пристань. Переправа триває 2 ігрові години та забирає 5 одиниць ситості. На островах є човен для повернення.</p><p>Човен: ${state.boat ? 'готовий' : 'ще не виготовлено'}</p>${islands.map(i => `<div class="storage-row"><span>${i.name}<small>${i.hazard} · Ресурс: ${labels[i.resource]}</small></span>${button(`sail:${i.id}`, 'Відплисти', !state.boat || !boatHere() ? 'disabled' : '')}</div>`).join('')}${button('sail:home', 'Повернутися на пристань', !boatHere() || !state.boat || !islandAt(player.x, player.z) ? 'disabled' : '')}${button('resume', 'Повернутися')}`;
    if (kind === 'garden' && activePlot) {
      const p = activePlot, spec = crops[p.crop] || crops.vegetables;
      return `<h1>Грядка</h1><p>${p.planted ? `${spec.name}: ${Math.floor(p.growth / spec.duration * 100)}% · Вологість ${Math.ceil(p.moisture)} · ${p.fertilized ? 'Удобрена' : 'Без добрива'}` : 'Вибери культуру для посадки'}</p>${!p.planted ? Object.entries(crops).map(([key, c]) => button(`plant:${key}`, `${c.name} · насінин ${state[c.seed]}`, !state[c.seed] ? 'disabled' : '')).join('') : button('tend', p.growth >= spec.duration ? 'Зібрати врожай' : 'Полити') + button('fertilize', 'Удобрити · 1 добриво', !state.fertilizer || p.fertilized ? 'disabled' : '')}${button('resume', 'Повернутися')}`;
    }
    if (kind === 'structure' && activeStructure) {
      const next = structureUpgrades[activeStructure.type], r = expansionRecipes[next];
      return `<h1>${labels[activeStructure.type]}</h1><p>Міцність: ${activeStructure.hp}</p>${r ? `<p>Поліпшення: ${labels[next]} · ${Object.entries(r.cost).map(([k,n]) => `${labels[k]} ${n}`).join(' · ')}${r.station ? ' · Поряд потрібен верстак' : ''}</p>${button('upgrade-structure', 'Поліпшити', missingMaterials(state, r).length || (r.station && !nearStation('workbench')) ? 'disabled' : '')}` : '<p>Найвище поліпшення.</p>'}${button('resume', 'Повернутися')}`;
    }
    return null;
  }
  function interact() {
    if (state.cave) return false;
    const i = islandAt(player.x, player.z);
    if (i && near(i.x + 12, i.z, 6)) { notify(collectIsland(state, i.id)); saveGame(); return true; }
    if (npcs.some(n => near(n.x, n.z, 3.5))) { openMenu('npc'); return true; }
    if (boatHere()) { openMenu('boat'); return true; }
    if (state.event && near(state.event.x, state.event.z, 5)) {
      if (state.event.type === 'trader') openMenu('npc');
      else { notify(resolveEvent(state)); saveGame(); }
      return true;
    }
    const b = state.structures.filter(b => !['floor', 'roof'].includes(b.type) && near(b.x, b.z, 3.6)).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
    if (['wall', 'stoneWall', 'metalWall'].includes(b?.type)) { activeStructure = b; openMenu('structure'); return true; }
    if (b?.type === 'garden') { activePlot = b; openMenu('garden'); return true; }
    if (['workbench', 'furnace'].includes(b?.type)) { openMenu('craft'); return true; }
    if (b?.type === 'rainCollector') {
      const n = Math.min(Math.floor(b.water || 0), flaskSpace(state));
      if (!state.flask || n < 1) notify('Потрібна фляга з вільним місцем і хоча б порція дощової води');
      else { state.cleanWater += n; b.water -= n; notify(`Зібрано чистої дощової води: ${n}`); saveGame(); }
      return true;
    }
    return false;
  }
  function click(action, key, tend) {
    let message = '';
    if (action === 'upgrade-nearby') {
      activeStructure = state.structures.filter(b => ['wall', 'stoneWall', 'metalWall', 'door', 'reinforcedDoor'].includes(b.type) && near(b.x, b.z, 6)).sort((a,b) => Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];
      if (activeStructure) openMenu('structure'); else notify('Підійди до стіни або дверей');
      return true;
    }
    if (['skills', 'saves', 'boat'].includes(action)) { openMenu(action); return true; }
    if (action === 'trade') message = trade(state, key);
    else if (action === 'upgrade-structure' && activeStructure) { message = upgradeStructure(state, activeStructure, nearStation('workbench')); rebuildBuilding(activeStructure); }
    else if (action === 'npc-food') message = npcFoodTask(state);
    else if (action === 'npc-task') message = npcTask(state);
    else if (action === 'hire') message = hireHelper(state);
    else if (action === 'repair' && weaponKeys.includes(key)) message = repairTool(state, key, nearStation('workbench'));
    else if (action === 'plant' && activePlot) message = plantCrop(state, activePlot, key);
    else if (action === 'tend' && activePlot) message = tend(state, activePlot);
    else if (action === 'fertilize' && activePlot) message = fertilize(state, activePlot);
    else if (action === 'sail') {
      if (!state.boat || !boatHere()) { notify('Підійди до човна'); return true; }
      const i = islands.find(i => i.id === key);
      if (!i && key !== 'home') return true;
      if (state.food < 5) { notify('Для переправи потрібно 5 одиниць ситості'); return true; }
      state.food -= 5; state.time += 2; if (state.time >= 24) { state.time -= 24; state.day++; }
      state.expedition = i?.id || null;
      travel(i ? i.x - 58 : -270, i ? i.z + 3 : -70);
      saveGame(); start(); notify(i ? `${i.name}. ${i.hazard}` : 'Ти знову на пристані'); return true;
    } else if (action === 'slot') {
      const n = Number(key); if (![1, 2, 3].includes(n) || !saveGame()) return true;
      try { selectSlot(localStorage, n); reload(); } catch { notify('Сховище недоступне'); } return true;
    } else if (action === 'export-save') {
      if (!saveGame()) return true;
      try {
        const slot = activeSlot(localStorage), blob = new Blob([readSlot(localStorage, slot)], { type: 'application/json' });
        const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = `fortinex-island-${slot}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch { notify('Не вдалося експортувати збереження'); } return true;
    } else return false;
    if (message) notify(message); saveGame(); renderMenu(); return true;
  }
  async function importFile(file) {
    if (!file) return;
    if (file.size > 2_000_000) { notify('Файл завеликий (максимум 2 МБ)'); return; }
    try {
      const data = loadSave(await file.text());
      if (!data) { notify('Некоректне збереження. Файл не завантажено'); return; }
      writeSlot(localStorage, activeSlot(localStorage), JSON.stringify({ version: 4, ...data })); reload();
    } catch { notify('Не вдалося прочитати файл або записати збереження'); }
  }
  function hint() {
    const i = islandAt(player.x, player.z);
    if (i && near(i.x + 12, i.z, 6)) return `E: зібрати ${labels[i.resource]} · відновлення ${Math.ceil(state.islandHarvest[i.id] || 0)} с`;
    const npc = npcs.find(n => near(n.x, n.z, 3.5)); if (npc) return `E: ${npc.name} · обмін і завдання`;
    if (boatHere()) return 'E: човен · подорож / повернення';
    if (state.event && near(state.event.x, state.event.z, 5)) return `E: ${eventNames[state.event.type]}`;
    return '';
  }
  return { menu, interact, click, importFile, hint, npcs, nearStation };
}
