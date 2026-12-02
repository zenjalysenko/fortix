// All timers use active simulation time, including after loading a save.
export const locations = [
  { id: 'ruins', name: 'Руины', x: -30, z: 37 },
  { id: 'wreck', name: 'Затонувший корабль', x: 145, z: 0 },
  { id: 'abandoned', name: 'Заброшенный лагерь', x: 70, z: -35 },
  { id: 'radio', name: 'Радиостанция', x: 18, z: 14 },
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
export function updateAdventure(state, dt, atShore) {
  let message = '';
  if (state.fishing > 0) {
    if (!atShore || state.cave) { state.fishing = 0; message = 'Рыбалка прервана: вы отошли от берега'; }
    else {
      state.fishing = Math.max(0, state.fishing - dt);
      if (!state.fishing) { state.rawFish++; message = 'Улов: +1 сырая рыба! Приготовьте её у костра'; }
    }
  }
  for (const plot of state.structures.filter(b => b.type === 'garden' && b.planted)) {
    const growth = Math.min(dt, plot.moisture, 120 - plot.growth);
    plot.growth += growth; plot.moisture -= growth;
  }
  if (state.signalSent && !state.rescued) {
    state.rescueTimer = Math.max(0, state.rescueTimer - dt);
    if (!state.rescueTimer) { state.rescued = true; message = 'Спасатели прибыли! Вернитесь к радиостанции'; }
  }
  return message;
}
export function explore(state, id) {
  if (id === 'radio') {
    if (state.rescued) return 'Спасатели ждут. Можно покинуть остров';
    if (state.signalSent) return `Сигнал отправлен. Прибытие через ${Math.ceil(state.rescueTimer)} с`;
    if (!state.ruinsExplored || !state.artifact || !state.golemDefeated || !state.circuit || !state.antenna || !state.battery)
      return 'Исследуйте руины, найдите артефакт в боковом проходе пещеры, победите Древнего Голема и соберите три детали радио';
    state.signalSent = true; state.rescueTimer = 60;
    return 'Радиостанция восстановлена! Сигнал отправлен, спасатели прибудут через минуту';
  }
  if (id === 'ruins') {
    if (state.ruinsExplored) return 'Руины уже исследованы. Артефакт спрятан в боковом проходе пещеры';
    state.ruinsExplored = true; state.circuit = 1;
    return 'В руинах найдена плата радио и записка об артефакте в пещере';
  }
  if (id === 'wreck') {
    if (state.antenna) return 'Корабль уже исследован';
    state.antenna = 1; state.bait += 3;
    return 'С корабля достали антенну и 3 наживки';
  }
  if (id === 'abandoned') {
    if (state.battery) return 'Заброшенный лагерь уже исследован';
    state.battery = 1; state.seeds += 3;
    return 'В заброшенном лагере найдены аккумулятор и 3 семени';
  }
  if (id === 'artifact') {
    if (state.artifact) return 'Артефакт уже у вас';
    state.artifact = 1;
    return 'Найден артефакт! Его хранитель — Древний Голем, который просыпается ночью';
  }
  return '';
}
