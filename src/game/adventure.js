import { crops, plantCrop, harvestCrop } from './expansion.js';
// All timers use active simulation time, including after loading a save.
export const locations = [
  { id: 'ruins', name: 'Руїни', x: -30, z: 37 },
  { id: 'wreck', name: 'Затонулий корабель', x: 278, z: 12 },
  { id: 'abandoned', name: 'Покинутий табір', x: 95, z: -48 },
  { id: 'radio', name: 'Радіостанція', x: 18, z: 14 },
  { id: 'military', name: 'Військова база «Форт-Північ»', x: 18, z: -185 },
  { id: 'village', name: 'Покинуте село', x: -165, z: 118 },
  { id: 'bunker', name: 'Таємний бункер', x: 175, z: 135 },
  { id: 'dock', name: 'Рибальська пристань', x: -268, z: -65 },
  { id: 'hunters', name: 'Табір мисливців', x: 135, z: -95 },
  { id: 'crater', name: 'Кришталевий кратер', x: -145, z: -175 },
];

export function caveWalkable(x, z) {
  return (x >= -87 && x <= -64.5 && Math.abs(z + 24) <= 4.5)
    || (x >= -83.5 && x <= -78.5 && z >= -41.5 && z <= -24)
    || (x >= -81 && x <= -70.5 && z >= -41.5 && z <= -36.5);
}

export function fish(state, atShore) {
  if (!atShore || state.cave) return 'Рибалити можна лише на морському березі';
  if (!state.rod) return 'Спершу виготов вудку в меню крафту';
  if (!state.bait) return 'Потрібна наживка. Виготов її з ягід';
  if (state.fishing > 0) return 'Зачекай, риба ще не клюнула';
  state.bait--; state.fishing = 6;
  return 'Вудку закинуто! Залишайся біля берега 6 секунд';
}

export function garden(state, plot) {
  if (!plot.planted) return plantCrop(state, plot, plot.crop || 'vegetables');
  const duration = crops[plot.crop]?.duration || 120;
  if (plot.growth >= duration) return harvestCrop(state, plot);
  const water = state.dirtyWater > 0 ? 'dirtyWater' : 'cleanWater';
  if (!state.flask || !state[water]) return 'Набери у флягу воду для поливу';
  if (plot.moisture >= duration - plot.growth) return 'Грядка вже достатньо полита';
  state[water]--; plot.moisture = duration - plot.growth;
  return 'Грядка полита';
}

export function updateAdventure(state, dt, atShore, raining = false) {
  let message = '';
  if (state.fishing > 0) {
    if (!atShore || state.cave) { state.fishing = 0; message = 'Риболовлю перервано, бо ти далеко від берега'; }
    else {
      state.fishing = Math.max(0, state.fishing - dt);
      if (!state.fishing) { state.rawFish++; message = 'Улов · +1 сира риба! Приготуй її біля багаття'; }
    }
  }
  for (const plot of state.structures.filter(b => b.type === 'garden' && b.planted)) {
    const duration = crops[plot.crop]?.duration || 120;
    if (raining) plot.moisture = Math.min(duration - plot.growth, plot.moisture + dt * 2.5);
    const growth = Math.min(dt * (plot.fertilized ? 1.5 : 1), plot.moisture, duration - plot.growth);
    plot.growth += growth; plot.moisture -= growth;
  }
  if (state.signalSent && !state.rescued) {
    state.rescueTimer = Math.max(0, state.rescueTimer - dt);
    if (!state.rescueTimer) { state.rescued = true; message = 'Рятувальники прибули! Повернися до радіостанції'; }
  }
  return message;
}

export function rollChestLoot(state, tier = 'common', rand = Math.random) {
  const r = rand();
  const gains = [];
  const add = (key, amt, title) => { state[key] = (state[key] || 0) + amt; gains.push(title || `${amt}× ${key}`); };

  if (tier === 'legendary' || (tier === 'epic' && r > 0.72)) {
    const roll = rand();
    if (roll < 0.35 && !state.rifle) { state.rifle = 1; add('bullets', 24, '24 набої'); return { rarity: 'ЛЕГЕНДАРНИЙ', items: ['Штурмова гвинтівка', ...gains] }; }
    if (roll < 0.70 && !state.exoArmor) { state.exoArmor = 1; add('medkit', 2, '2 аптечки'); return { rarity: 'ЛЕГЕНДАРНИЙ', items: ['Екзоброня (−85% шкоди)', ...gains] }; }
    if (!state.crystalAxe) { state.crystalAxe = 1; add('ore', 6, '6 руди'); return { rarity: 'ЛЕГЕНДАРНИЙ', items: ['Кришталева сокира', ...gains] }; }
    add('bullets', 20, '20 набоїв'); add('medkit', 2, '2 аптечки'); add('ore', 5, '5 руди');
    return { rarity: 'ЛЕГЕНДАРНИЙ', items: gains };
  }
  if (tier === 'epic' || (tier === 'rare' && r > 0.75)) {
    const roll = rand();
    if (roll < 0.4 && !state.shotgun) { state.shotgun = 1; add('bullets', 12, '12 набоїв'); return { rarity: 'ЕПІЧНИЙ', items: ['Дробовик', ...gains] }; }
    if (roll < 0.75 && !state.heavyArmor) { state.heavyArmor = 1; add('medkit', 1, '1 аптечка'); return { rarity: 'ЕПІЧНИЙ', items: ['Важка броня', ...gains] }; }
    add('medkit', 2, '2 аптечки'); add('bullets', 14, '14 набоїв'); add('cannedFood', 2, '2 консерви');
    return { rarity: 'ЕПІЧНИЙ', items: gains };
  }
  if (tier === 'rare' || r > 0.55) {
    if (!state.pistol && rand() < 0.45) { state.pistol = 1; gains.push('Пістолет'); }
    add('bullets', 6 + Math.floor(rand() * 7), null);
    add('scrap', 2 + Math.floor(rand() * 3), null);
    add('cannedFood', 1 + Math.floor(rand() * 2), null);
    add('bandage', 2, null);
    return { rarity: 'РІДКІСНИЙ', items: gains };
  }
  add('wood', 3 + Math.floor(rand() * 4), null);
  add('stone', 2 + Math.floor(rand() * 3), null);
  add('bandage', 1, null);
  add('arrows', 4, null);
  if (rand() < 0.5) add('bullets', 3, null);
  return { rarity: 'ЗВИЧАЙНИЙ', items: gains };
}

export function explore(state, id) {
  if (id === 'radio') {
    if (state.rescued) return 'Рятувальники чекають. Можна залишити острів';
    if (state.signalSent) return `Сигнал надіслано. Прибуття за ${Math.ceil(state.rescueTimer)} с`;
    if (!state.ruinsExplored || !state.artifact || !state.golemDefeated || !state.circuit || !state.antenna || !state.battery)
      return 'Досліди руїни, знайди артефакт у печері, переможи стародавнього голема й збери три деталі радіо';
    state.signalSent = true; state.rescueTimer = 60;
    return 'Радіостанцію відновлено! Сигнал надіслано, рятувальники прибудуть за хвилину';
  }
  if (id === 'ruins') {
    if (state.ruinsExplored) return 'Руїни вже досліджено. Артефакт сховано в бічному проході печери';
    state.ruinsExplored = true; state.circuit = 1;
    return 'У руїнах знайдено плату радіо й записку про артефакт у печері';
  }
  if (id === 'wreck') {
    if (state.antenna) return 'Корабель уже досліджено. Перевір скриню з припасами';
    state.antenna = 1; state.bait += 3; state.scrap += 4;
    return 'З корабля дістали антену, 3 наживки й 4 одиниці металобрухту';
  }
  if (id === 'abandoned') {
    if (state.battery) return 'Покинутий табір уже досліджено';
    state.battery = 1; state.seeds += 3; state.cannedFood += 1;
    return 'У таборі знайдено акумулятор, 3 насінини й консерви';
  }
  if (id === 'military') {
    return 'Військова база «Форт-Північ» · Стережися снайперів і мародерів. Шукай військові скрині!';
  }
  if (id === 'village') {
    return 'Покинуте село · Шукай припаси в будинках і на грядках';
  }
  if (id === 'bunker') {
    return 'Таємний бункер · Усередині сховані рідкісні й легендарні трофеї!';
  }
  if (id === 'dock') {
    return 'Рибальська пристань · Тут зручно рибалити й поповнювати запаси';
  }
  if (id === 'hunters') {
    return 'Табір мисливців · Навколо багато оленів і кабанів';
  }
  if (id === 'crater') {
    return 'Кришталевий кратер · Великі поклади руди під охороною!';
  }
  if (id === 'artifact') {
    if (state.artifact) return 'Артефакт уже в тебе';
    state.artifact = 1;
    return 'Артефакт знайдено! Його охоронець, стародавній голем, прокидається вночі';
  }
  return '';
}
