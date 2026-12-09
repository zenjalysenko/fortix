// All timers use active simulation time, including after loading a save.
export const locations = [
  { id: 'ruins', name: 'Руины', x: -30, z: 37 },
  { id: 'wreck', name: 'Затонувший корабль', x: 278, z: 12 },
  { id: 'abandoned', name: 'Заброшенный лагерь', x: 95, z: -48 },
  { id: 'radio', name: 'Радиостанция', x: 18, z: 14 },
  { id: 'military', name: 'Военная база «Форт-Север»', x: 18, z: -185 },
  { id: 'village', name: 'Заброшенная деревня', x: -165, z: 118 },
  { id: 'bunker', name: 'Секретный бункер', x: 175, z: 135 },
  { id: 'dock', name: 'Рыбацкая пристань', x: -268, z: -65 },
  { id: 'hunters', name: 'Лагерь охотников', x: 135, z: -95 },
  { id: 'crater', name: 'Кристальный кратер', x: -145, z: -175 },
];

export function caveWalkable(x, z) {
  return (x >= -87 && x <= -64.5 && Math.abs(z + 24) <= 4.5)
    || (x >= -83.5 && x <= -78.5 && z >= -41.5 && z <= -24)
    || (x >= -81 && x <= -70.5 && z >= -41.5 && z <= -36.5);
}

export function fish(state, atShore) {
  if (!atShore || state.cave) return 'Рыбачить можно только у морского берега';
  if (!state.rod) return 'Сначала изготовьте удочку в меню крафта';
  if (!state.bait) return 'Нужна наживка: изготовьте её из ягод';
  if (state.fishing > 0) return 'Подождите: рыба ещё не клюнула';
  state.bait--; state.fishing = 6;
  return 'Удочка заброшена! Оставайтесь у берега 6 секунд';
}

export function garden(state, plot) {
  if (!plot.planted) {
    if (!state.seeds) return 'Нужны семена: изготовьте их из ягод';
    state.seeds--; plot.planted = true; plot.growth = 0; plot.moisture = 0;
    return 'Семена посажены. Для полива нужна вода во фляге';
  }
  if (plot.growth >= 120) {
    state.vegetables += 3; state.seeds += 2;
    plot.planted = false; plot.growth = 0; plot.moisture = 0;
    return 'Урожай: +3 овоща и +2 семени';
  }
  const water = state.dirtyWater > 0 ? 'dirtyWater' : 'cleanWater';
  if (!state.flask || !state[water]) return 'Наберите воду во флягу для полива';
  if (plot.moisture >= 120 - plot.growth) return 'Грядка уже достаточно полита';
  state[water]--; plot.moisture = 120 - plot.growth;
  return 'Грядка полита. Урожай созревает за 2 минуты активной игры';
}

export function updateAdventure(state, dt, atShore, raining = false) {
  let message = '';
  if (state.fishing > 0) {
    if (!atShore || state.cave) { state.fishing = 0; message = 'Рыбалка прервана: вы отошли от берега'; }
    else {
      state.fishing = Math.max(0, state.fishing - dt);
      if (!state.fishing) { state.rawFish++; message = 'Улов: +1 сырая рыба! Приготовьте её у костра'; }
    }
  }
  for (const plot of state.structures.filter(b => b.type === 'garden' && b.planted)) {
    if (raining) plot.moisture = Math.min(120 - plot.growth, plot.moisture + dt * 2.5);
    const growth = Math.min(dt, plot.moisture, 120 - plot.growth);
    plot.growth += growth; plot.moisture -= growth;
  }
  if (state.signalSent && !state.rescued) {
    state.rescueTimer = Math.max(0, state.rescueTimer - dt);
    if (!state.rescueTimer) { state.rescued = true; message = 'Спасатели прибыли! Вернитесь к радиостанции'; }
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
    if (roll < 0.70 && !state.exoArmor) { state.exoArmor = 1; add('medkit', 2, '2 аптечки'); return { rarity: 'ЛЕГЕНДАРНЫЙ', items: ['Экзо-броня (−85% урона)', ...gains] }; }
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
      return 'Исследуйте руины, найдите артефакт в пещере, победите Древнего Голема и соберите три детали радио';
    state.signalSent = true; state.rescueTimer = 60;
    return 'Радиостанция восстановлена! Сигнал отправлен, спасатели прибудут через минуту';
  }
  if (id === 'ruins') {
    if (state.ruinsExplored) return 'Руины уже исследованы. Артефакт спрятан в боковом проходе пещеры';
    state.ruinsExplored = true; state.circuit = 1;
    return 'В руинах найдена плата радио и записка об артефакте в пещере';
  }
  if (id === 'wreck') {
    if (state.antenna) return 'Корабль уже исследован. Проверьте сундук с припасами';
    state.antenna = 1; state.bait += 3; state.scrap += 4;
    return 'С корабля достали антенну, 3 наживки и 4 металлолома';
  }
  if (id === 'abandoned') {
    if (state.battery) return 'Заброшенный лагерь уже исследован';
    state.battery = 1; state.seeds += 3; state.cannedFood += 1;
    return 'В лагере найдены аккумулятор, 3 семени и консервы';
  }
  if (id === 'military') {
    return 'Военная база «Форт-Север» · Опасно: снайперы и мародёры. Ищите военные сундуки!';
  }
  if (id === 'village') {
    return 'Заброшенная деревня · В домах и на грядках можно найти припасы';
  }
  if (id === 'bunker') {
    return 'Секретный бункер · Внутри спрятаны редкие и легендарные трофеи!';
  }
  if (id === 'dock') {
    return 'Рыбацкая пристань · Удобное место для рыбалки и пополнения запасов';
  }
  if (id === 'hunters') {
    return 'Лагерь охотников · В округе много оленей и кабанов';
  }
  if (id === 'crater') {
    return 'Кристальный кратер · Огромные залежи руды, но место охраняется!';
  }
  if (id === 'artifact') {
    if (state.artifact) return 'Артефакт уже у вас';
    state.artifact = 1;
    return 'Найден артефакт! Его хранитель — Древний Голем, который просыпается ночью';
  }
  return '';
}
