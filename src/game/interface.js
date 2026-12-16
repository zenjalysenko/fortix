const paths = {
  play: '<path d="M5 3.8q0-1.8 1.6-1L21 11.1q1.4.9 0 1.8L6.6 21.2Q5 22 5 20.2z" fill="currentColor" stroke="none"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  map: '<path d="m2 5 6.5-2.5 7 3L22 3v16l-6.5 2.5-7-3L2 21zm6.5-2.5v16m7-13v16"/>',
  settings: '<circle cx="12" cy="12" r="3.3"/><path d="m9.5 4 1-2h3l1 2 2 .85 2.15-.7 2.2 2.2-.7 2.15.85 2 2 1v2l-2 1-.85 2 .7 2.15-2.2 2.2-2.15-.7-2 .85-1 2h-3l-1-2-2-.85-2.15.7-2.2-2.2.7-2.15-.85-2-2-1v-2l2-1 .85-2-.7-2.15 2.2-2.2 2.15.7z" transform="translate(.6 .1) scale(.95)"/>',
  guide: '<path d="M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15"/>',
  sound: '<path d="M11 3 5 8H2v8h3l6 5zM15 8q4 4 0 8m3-12q8 8 0 16"/>',
  mute: '<path d="M11 3 5 8H2v8h3l6 5zm5 6 6 6m-6 0 6-6"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  exit: '<path d="M9 3v6H3m12-6v6h6m-6 12v-6h6m-12 6v-6H3"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16 6-2 8-7 4 2-8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path d="M21 14A9.5 9.5 0 0 1 10 2a10 10 0 1 0 11 12Z"/>',
  berries: '<circle cx="7" cy="13" r="4"/><circle cx="16" cy="12" r="4"/><circle cx="12" cy="18" r="4"/><path d="M10 9Q3 8 4 2q6 0 6 7 2-7 9-7 0 4-5 6"/>',
  cookedMeat: '<path d="M9 13C4 7 14 0 19 5s1 14-7 11l-4 4q-1 4-4 1-4-2-1-5l2 .1z"/><circle cx="16" cy="8" r="1.5"/>',
  cleanWater: '<path d="M12 2C10 6 4 12 5 16a7 7 0 0 0 14 0C20 12 14 6 12 2Zm-3 13q0 3 3 3"/>',
  bandage: '<rect x="7" y="1" width="10" height="22" rx="4" transform="rotate(45 12 12)"/><path d="m8 11 5 5m-2-8 5 5"/>',
  axe: '<path d="M3 21 16 3m-5 3 6-4 5 4q-4 1-5 8L9 8z"/>',
  pickaxe: '<path d="M3 21 17 4M6 3q14-2 15 15L14 9z"/>',
  bow: '<path d="M2 3q18-1 19 19L2 3zm1 18L20 4m-5 0h5v5"/>',
  pistol: '<path d="M4 6h18v5H11l-4 8H2l3-9H3zm8 5v4H9"/>',
};

export function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${paths[name]}</svg>`;
}

const crest = `<svg class="crest" viewBox="0 0 236 74" fill="currentColor" aria-hidden="true">
  <circle cx="119" cy="37" r="32" fill="#ffb048"/>
  <path fill="#102327" d="m55 61 36-34 9 9 18-24 24 30 7-10 33 31-59 2z"/>
  <path d="M18 66 68 54l23-23 10 10 17-25 23 32 9-12 22 20 45 10H18Zm53-9 21-10-1-10zm22 0 19-13 5-15 2 15 21 13-22-35zm48-2 9-9 10 7-10-12z" fill-rule="evenodd"/>
  <g id="fir"><path d="m36 68 12-15-7 2 9-13-5 2 9-17 9 17-5-2 9 13-7-2 11 15z"/><path d="m7 68 10-10-4 1 7-8-4 2 8-13 7 13-4-2 6 8-4-1 9 10z"/></g>
  <use href="#fir" transform="translate(236 0) scale(-1 1)"/>
  <path d="M1 69q118-14 234 0H1ZM63 13q5-2 10 3 5-6 12-5-8 2-12 9-4-6-10-7Zm95-4q4 0 8 3 5-4 10-3-6 2-10 7-3-5-8-7Z"/>
</svg>`;

export function titleMenu(saved, volume) {
  const entry = (id, glyph, text) => `<button class="title-action" data-action="${id}">${icon(glyph)}<span>${text}</span>${id === 'resume' ? icon('arrow') : ''}</button>`;
  return `<div class="title-screen">
    <header>${crest}<h1>FORTINEX</h1><div class="subtitle">Остров выживания</div></header>
    <nav aria-label="Главное меню">
      ${entry('resume', 'play', saved ? 'Продолжить' : 'Начать игру')}
      ${entry('saves','map','Мои острова')}
      ${entry('settings','settings','Настройки')}
      ${entry('guide','guide','Как играть')}
    </nav>
  </div>
  <div class="utility">
    <button data-action="mute" aria-label="Звук" aria-pressed="${!!volume}" title="Звук">${icon(volume ? 'sound' : 'mute')}</button>
    ${document.fullscreenEnabled ? `<button data-action="fullscreen" aria-label="Полный экран" title="Полный экран">${icon(document.fullscreenElement ? 'exit' : 'full')}</button>` : ''}
  </div>
  <div class="title-keys"><kbd>↑</kbd><kbd>↓</kbd> Выбор <kbd>Enter</kbd> Подтвердить</div>
  <div class="version">v1.0.0</div>`;
}

export function guideMenu(bindings, keyName) {
  const row = (action, label) => `<div><kbd>${keyName(bindings[action])}</kbd>${label}</div>`;
  return `<h1>Как играть</h1>
    <p>Соберите дерево и камень, сделайте топор и постройте убежище до наступления ночи. У костра можно приготовить еду и очистить воду. Загляните на карту, чтобы найти руины и пещеру.</p>
    <h2>Управление</h2><div class="guide">
    <div><kbd>${['forward','left','back','right'].map(a => keyName(bindings[a])).join(' ')}</kbd>Движение</div>
    ${row('sprint','Бег')}${row('jump','Прыжок · дважды в воздухе')}
    <div><kbd>ЛКМ</kbd>Добыча, атака, установка</div><div><kbd>ПКМ</kbd>Вид от первого лица</div>
    ${row('interact','Взаимодействие')}${row('craft','Крафт')}${row('inventory','Инвентарь')}
    ${row('build','Постройки')}${row('rotate','Поворот')}${row('dismantle','Разбор')}
    ${row('map','Карта')}${row('marker','Метка')}${row('torch','Факел')}${row('cycle','Смена оружия')}
    <div><kbd>1–8</kbd>Быстрый выбор</div>${row('use','Использовать')}${row('pause','Пауза')}</div>
    <p>Колесо мыши меняет расстояние до героя. Клавиши можно изменить в настройках.</p>`;
}
