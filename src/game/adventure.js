import { crops, plantCrop, harvestCrop } from './expansion.js';
// All timers use active simulation time, including after loading a save.
export const locations = [
  { id: 'ruins', name: 'Руины', x: -30, z: 37 },
  { id: 'wreck', name: 'Затонувший корабль', x: 278, z: 12 },
  { id: 'abandoned', name: 'Заброшенный лагерь', x: 95, z: -48 },
  { id: 'radio', name: 'Радиостанция', x: 18, z: 14 },
  { id: 'military', name: 'Военная база «Форт-Север»', x: 18, z: -185 },
  { id: 'village', name: 'Заброшенная деревня', x: -165, z: 118 },
  { id: 'bunker', name: 'Тайный бункер', x: 175, z: 135 },
  { id: 'dock', name: 'Рыбацкий причал', x: -268, z: -65 },
  { id: 'hunters', name: 'Лагерь охотников', x: 135, z: -95 },
  { id: 'crater', name: 'Кристальный кратер', x: -145, z: -175 },
];

export function caveWalkable(x, z) {
  return (x >= -87 && x <= -64.5 && Math.abs(z + 24) <= 4.5)
    || (x >= -83.5 && x <= -78.5 && z >= -41.5 && z <= -24)
    || (x >= -81 && x <= -70.5 && z >= -41.5 && z <= -36.5);
}

export function fish(state, atShore) {
  if (!atShore || state.cave) return 'Рыбачить можно только на морском берегу';
  if (!state.rod) return 'Сначала изготовь удочку в меню крафта';
  if (!state.bait) return 'Нужна наживка. Изготовь её из ягод';
  if (state.fishing > 0) return 'Подожди, рыба ещё не клюнула';
  state.bait--; state.fishing = 6;
  return 'Удочка заброшена! Оставайся у берега 6 секунд';
}

export function garden(state, plot) {
  if (!plot.planted) return plantCrop(state, plot, plot.crop || 'vegetables');
  const duration = crops[plot.crop]?.duration || 120;
  if (plot.growth >= duration) return harvestCrop(state, plot);
  const water = state.dirtyWater > 0 ? 'dirtyWater' : 'cleanWater';
  if (!state.flask || !state[water]) return 'Набери во флягу воды для полива';
  if (plot.moisture >= duration - plot.growth) return 'Грядка уже достаточно полита';
  state[water]--; plot.moisture = duration - plot.growth;
  return 'Грядка полита';
}

export function updateAdventure(state, dt, atShore, raining = false) {
  let message = '';
  if (state.fishing > 0) {
    if (!atShore || state.cave) { state.fishing = 0; message = 'Рыбалка прервана, потому что ты отошёл от берега'; }
    else {
      state.fishing = Math.max(0, state.fishing - dt);
      if (!state.fishing) { state.rawFish++; message = 'Улов · +1 сырая рыба! Приготовь её у костра'; }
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
    if (!state.rescueTimer) { state.rescued = true; message = 'Спасатели прибыли! Вернись к радиостанции'; }
  }
  return message;
}

export function rollChestLoot(state, tier = 'common', rand = Math.random) {
  const r = rand();
  const gains = [];
  const add = (key, amt, title) => { state[key] = (state[key] || 0) + amt; gains.push(title || `${amt}× ${key}`); };

  if (tier === 'legendary' || (tier === 'epic' && r > 0.72)) {
    const roll = rand();
    if (roll < 0.35 && !state.rifle) { state.rifle = 1; add('bullets', 24, '24 патрона'); return { rarity: 'ЛЕГЕНДАРНЫЙ', items: ['Штурмовая винтовка', ...gains] }; }
    if (roll < 0.70 && !state.exoArmor) { state.exoArmor = 1; add('medkit', 2, '2 аптечки'); return { rarity: 'ЛЕГЕНДАРНЫЙ', items: ['Экзоброня (−85% урона)', ...gains] }; }
    if (!state.crystalAxe) { state.crystalAxe = 1; add('ore', 6, '6 руды'); return { rarity: 'ЛЕГЕНДАРНЫЙ', items: ['Кристальный топор', ...gains] }; }
    add('bullets', 20, '20 патронов'); add('medkit', 2, '2 аптечки'); add('ore', 5, '5 руды');
    return { rarity: 'ЛЕГЕНДАРНЫЙ', items: gains };
  }
  if (tier === 'epic' || (tier === 'rare' && r > 0.75)) {
    const roll = rand();
    if (roll < 0.4 && !state.shotgun) { state.shotgun = 1; add('bullets', 12, '12 патронов'); return { rarity: 'ЭПИЧЕСКИЙ', items: ['Дробовик', ...gains] }; }
    if (roll < 0.75 && !state.heavyArmor) { state.heavyArmor = 1; add('medkit', 1, '1 аптечка'); return { rarity: 'ЭПИЧЕСКИЙ', items: ['Тяжёлая броня', ...gains] }; }
    add('medkit', 2, '2 аптечки'); add('bullets', 14, '14 патронов'); add('cannedFood', 2, '2 консервы');
    return { rarity: 'ЭПИЧЕСКИЙ', items: gains };
  }
  if (tier === 'rare' || r > 0.55) {
    if (!state.pistol && rand() < 0.45) { state.pistol = 1; gains.push('Пистолет'); }
    add('bullets', 6 + Math.floor(rand() * 7), null);
    add('scrap', 2 + Math.floor(rand() * 3), null);
    add('cannedFood', 1 + Math.floor(rand() * 2), null);
    add('bandage', 2, null);
    return { rarity: 'РЕДКИЙ', items: gains };
  }
  add('wood', 3 + Math.floor(rand() * 4), null);
  add('stone', 2 + Math.floor(rand() * 3), null);
  add('bandage', 1, null);
  add('arrows', 4, null);
  if (rand() < 0.5) add('bullets', 3, null);
  return { rarity: 'ОБЫЧНЫЙ', items: gains };
}

export function explore(state, id) {
  if (id === 'radio') {
    if (state.rescued) return 'Спасатели ждут. Можно покинуть остров';
    if (state.signalSent) return `Сигнал отправлен. Прибытие через ${Math.ceil(state.rescueTimer)} с`;
    if (!state.ruinsExplored || !state.artifact || !state.golemDefeated || !state.circuit || !state.antenna || !state.battery)
      return 'Исследуй руины, найди артефакт в пещере, победи древнего голема и собери три детали радио';
    state.signalSent = true; state.rescueTimer = 60;
    return 'Радиостанция восстановлена! Сигнал отправлен, спасатели прибудут через минуту';
  }
  if (id === 'ruins') {
    if (state.ruinsExplored) return 'Руины уже исследованы. Артефакт спрятан в боковом проходе пещеры';
    state.ruinsExplored = true; state.circuit = 1;
    return 'В руинах найдены плата радио и записка об артефакте в пещере';
  }
  if (id === 'wreck') {
    if (state.antenna) return 'Корабль уже исследован. Проверь ящик с припасами';
    state.antenna = 1; state.bait += 3; state.scrap += 4;
    return 'С корабля достали антенну, 3 наживки и 4 металлолома';
  }
  if (id === 'abandoned') {
    if (state.battery) return 'Заброшенный лагерь уже исследован';
    state.battery = 1; state.seeds += 3; state.cannedFood += 1;
    return 'В лагере найдены аккумулятор, 3 семени и консервы';
  }
  if (id === 'military') {
    return 'Военная база «Форт-Север» · Остерегайся снайперов и мародёров. Ищи военные ящики!';
  }
  if (id === 'village') {
    return 'Заброшенная деревня · Ищи припасы в домах и на грядках';
  }
  if (id === 'bunker') {
    return 'Тайный бункер · Внутри спрятаны редкие и легендарные трофеи!';
  }
  if (id === 'dock') {
    return 'Рыбацкий причал · Здесь удобно рыбачить и пополнять запасы';
  }
  if (id === 'hunters') {
    return 'Лагерь охотников · Вокруг много оленей и кабанов';
  }
  if (id === 'crater') {
    return 'Кристальный кратер · Крупные залежи руды под охраной!';
  }
  if (id === 'artifact') {
    if (state.artifact) return 'Артефакт уже у тебя';
    state.artifact = 1;
    return 'Артефакт найден! Его страж, древний голем, просыпается ночью';
  }
  return '';
}
