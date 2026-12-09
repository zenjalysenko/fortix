import { islands, islandAt, skillNames, level, crops, difficultyNames, eventNames, plantCrop, fertilize, trade, npcTask, npcFoodTask, structureUpgrades, upgradeStructure, expansionRecipes, missingMaterials, hireHelper, collectIsland, resolveEvent, repairTool, flaskSpace } from './expansion.js';
import { activeSlot, readSlot, writeSlot, selectSlot } from './save-slots.js';

export function createExpansionUI({ state, player, labels, weaponKeys, button, notify, saveGame, openMenu, renderMenu, start, loadSave, travel, reload, rebuildBuilding }) {
  let activePlot = null, activeStructure = null;
  const near = (x, z, radius = 5) => !state.cave && Math.hypot(player.x - x, player.z - z) < radius;
  const nearStation = type => !state.cave && state.structures.some(b => b.type === type && near(b.x, b.z));
  const boatHere = () => near(-274, -65, 14) || islands.some(i => near(i.x - 68, i.z, 12));
  const npcs = [{ x: 8, z: 12, name: 'Мира · мастер лагеря' }, { x: -258, z: -60, name: 'Лев · торговец' }];
  function menu(kind) {
    if (kind === 'skills') return `<h1>Навыки</h1><p>Опыт растёт от действий. Максимальный уровень — 5.</p>${Object.entries(skillNames).map(([k, name]) => `<div class="storage-row"><span>${name}<small>${Math.floor(state.skills[k])}/100 опыта · Уровень ${level(state, k)}/5</small></span></div>`).join('')}<p>Добыча: больше ресурсов. Строительство: быстрее крафт. Охота: больше урона животным. Земледелие: больше урожая.</p>${button('resume', 'Вернуться')}`;
    if (kind === 'npc') return `<h1>Выжившие</h1><p>Материалы обмениваются сразу. Помощник приносит дерево и восстанавливает базу каждую минуту активной игры.</p><div class="actions">${button('trade:ore', '5 дерева → 2 руды', state.wood < 5 ? 'disabled' : '')}${button('trade:herbs', '4 камня → 2 травы', state.stone < 4 ? 'disabled' : '')}${button('trade:crystal', '2 слитка → 1 кристалл', state.ingot < 2 ? 'disabled' : '')}</div><h2>Ремонт лагеря</h2><p>${state.npcQuest ? 'Выполнено: награда получена' : 'Принесите 15 дерева. Награда: 4 слитка.'}</p>${button('npc-task', 'Передать дерево', state.npcQuest || state.wood < 15 ? 'disabled' : '')}${button('hire', state.helper ? 'Помощник нанят' : 'Нанять помощника · 3 шкуры', state.helper || state.leather < 3 ? 'disabled' : '')}<h2>Поставка еды</h2><p>${state.npcFoodQuest ? 'Выполнено' : '6 моркови и 3 кукурузы → 3 кристалла'}</p>${button('npc-food', 'Передать урожай', state.npcFoodQuest || state.carrot < 6 || state.corn < 3 ? 'disabled' : '')}${button('resume', 'Вернуться')}`;
    if (kind === 'boat') return `<h1>Морские путешествия</h1><p>Изготовьте лодку у верстака и приходите на рыбацкую пристань. Переход занимает 2 игровых часа и 5 сытости. На островах есть лодка для возвращения.</p><p>Лодка: ${state.boat ? 'готова' : 'не изготовлена'}</p>${islands.map(i => `<div class="storage-row"><span>${i.name}<small>${i.hazard} · Ресурс: ${labels[i.resource]}</small></span>${button(`sail:${i.id}`, 'Отплыть', !state.boat || !boatHere() ? 'disabled' : '')}</div>`).join('')}${button('sail:home', 'Вернуться на пристань', !boatHere() || !state.boat || !islandAt(player.x, player.z) ? 'disabled' : '')}${button('resume', 'Вернуться')}`;
    if (kind === 'garden' && activePlot) {
      const p = activePlot, spec = crops[p.crop] || crops.vegetables;
      return `<h1>Грядка</h1><p>${p.planted ? `${spec.name}: ${Math.floor(p.growth / spec.duration * 100)}% · Влага ${Math.ceil(p.moisture)} · ${p.fertilized ? 'Удобрена' : 'Без удобрения'}` : 'Выберите культуру для посадки'}</p>${!p.planted ? Object.entries(crops).map(([key, c]) => button(`plant:${key}`, `${c.name} · семян ${state[c.seed]}`, !state[c.seed] ? 'disabled' : '')).join('') : button('tend', p.growth >= spec.duration ? 'Собрать урожай' : 'Полить') + button('fertilize', 'Удобрить · 1 удобрение', !state.fertilizer || p.fertilized ? 'disabled' : '')}${button('resume', 'Вернуться')}`;
    }
    if (kind === 'structure' && activeStructure) {
      const next = structureUpgrades[activeStructure.type], r = expansionRecipes[next];
      return `<h1>${labels[activeStructure.type]}</h1><p>Прочность: ${activeStructure.hp}</p>${r ? `<p>Улучшение: ${labels[next]} · ${Object.entries(r.cost).map(([k,n]) => `${labels[k]} ${n}`).join(' · ')}${r.station ? ' · Нужен верстак рядом' : ''}</p>${button('upgrade-structure', 'Улучшить', missingMaterials(state, r).length || (r.station && !nearStation('workbench')) ? 'disabled' : '')}` : '<p>Максимальное улучшение.</p>'}${button('resume', 'Вернуться')}`;
    }
    if (kind === 'saves') {
      let html = '<h1>Острова и сохранения</h1><p>Три независимых слота. При переключении текущий остров сохраняется. Экспортируйте файл для резервной копии.</p>';
      try {
        const current = activeSlot(localStorage);
        for (const slot of [1, 2, 3]) {
          const data = loadSave(readSlot(localStorage, slot));
          html += `<div class="storage-row"><span>Остров ${slot}${slot === current ? ' · текущий' : ''}<small>${data ? `День ${data.state.day} · ${difficultyNames[data.state.difficulty]}` : 'Новый остров'}</small></span>${button(`slot:${slot}`, 'Открыть', slot === current ? 'disabled' : '')}</div>`;
        }
      } catch { html += '<p>Хранилище браузера недоступно.</p>'; }
      return html + `${button('export-save', 'Экспорт JSON')}<label class="btn import-save">Импорт в текущий слот<input id="import-save" type="file" accept="application/json,.json"></label><p>Импорт заменяет текущий слот. Сначала экспортируйте его, если хотите сохранить оба острова.</p>${button('resume', 'Вернуться')}`;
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
      if (!state.flask || n < 1) notify('Нужна фляга со свободным местом и хотя бы порция дождевой воды');
      else { state.cleanWater += n; b.water -= n; notify(`Собрана чистая дождевая вода: ${n}`); saveGame(); }
      return true;
    }
    return false;
  }
  function click(action, key, tend) {
    let message = '';
    if (action === 'upgrade-nearby') {
      activeStructure = state.structures.filter(b => ['wall', 'stoneWall', 'metalWall', 'door', 'reinforcedDoor'].includes(b.type) && near(b.x, b.z, 6)).sort((a,b) => Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];
      if (activeStructure) openMenu('structure'); else notify('Подойдите к стене или двери');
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
      if (!state.boat || !boatHere()) { notify('Подойдите к лодке'); return true; }
      const i = islands.find(i => i.id === key);
      if (!i && key !== 'home') return true;
      if (state.food < 5) { notify('Для перехода нужны 5 сытости'); return true; }
      state.food -= 5; state.time += 2; if (state.time >= 24) { state.time -= 24; state.day++; }
      state.expedition = i?.id || null;
      travel(i ? i.x - 58 : -270, i ? i.z + 3 : -70);
      saveGame(); start(); notify(i ? `${i.name}. ${i.hazard}` : 'Вы вернулись на пристань'); return true;
    } else if (action === 'slot') {
      const n = Number(key); if (![1, 2, 3].includes(n) || !saveGame()) return true;
      try { selectSlot(localStorage, n); reload(); } catch { notify('Хранилище недоступно'); } return true;
    } else if (action === 'export-save') {
      if (!saveGame()) return true;
      try {
        const slot = activeSlot(localStorage), blob = new Blob([readSlot(localStorage, slot)], { type: 'application/json' });
        const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = `fortinex-island-${slot}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch { notify('Не удалось экспортировать сохранение'); } return true;
    } else return false;
    if (message) notify(message); saveGame(); renderMenu(); return true;
  }
  async function importFile(file) {
    if (!file) return;
    if (file.size > 2_000_000) { notify('Файл слишком большой (максимум 2 МБ)'); return; }
    try {
      const data = loadSave(await file.text());
      if (!data) { notify('Некорректное сохранение — файл не загружен'); return; }
      writeSlot(localStorage, activeSlot(localStorage), JSON.stringify({ version: 4, ...data })); reload();
    } catch { notify('Не удалось прочитать файл или записать сохранение'); }
  }
  function hint() {
    const i = islandAt(player.x, player.z);
    if (i && near(i.x + 12, i.z, 6)) return `E: добыть ${labels[i.resource]} · восстановление ${Math.ceil(state.islandHarvest[i.id] || 0)} с`;
    const npc = npcs.find(n => near(n.x, n.z, 3.5)); if (npc) return `E: ${npc.name} · обмен и задания`;
    if (boatHere()) return 'E: лодка · путешествие / возвращение';
    if (state.event && near(state.event.x, state.event.z, 5)) return `E: ${eventNames[state.event.type]}`;
    return '';
  }
  return { menu, interact, click, importFile, hint, npcs, nearStation };
}
