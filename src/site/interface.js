import { icon } from '../game/interface.js';

const mark = `<svg viewBox="0 0 68 48" aria-hidden="true" class="mark" fill="currentColor">
  <path fill="#ffab42" d="M13 26a21 21 0 1 1 42 0l-8-9-5 6-10-14-12 17-3-4z"/>
  <path fill-rule="evenodd" d="M0 43l17-18 3 4 12-17 11 15 4-6 21 22H0Zm9-4 8-8-1 6 15-18-6 15 7-4 12 9-11-18 14 14-2-5 2-3 10 12-10-6 4 7z"/>
</svg>`;

const number = i => String(i).padStart(2, '0');
function control(action, glyph, label, extra = '') {
  return `<button data-action="${action}" aria-label="${label}" title="${label}" ${extra}>${icon(glyph)}</button>`;
}

export function titleMenu(site, resume, volume) {
  const { page, entry, collection, index } = site;
  const home = page === 'home', bestiary = page === 'bestiary';
  function link(id, label) {
    return `<a href="#${id}" data-action="${id}" ${id === page ? 'aria-current="page"' : ''}>${label}</a>`;
  }
  return `<div class="title-screen" data-page="${page}">
    <header class="masthead">
      <a class="wordmark" href="#home" data-action="home" aria-label="Fortinex, главная">${mark}FORTINEX</a>
      <nav id="navigation" aria-label="Разделы">
        ${link('home', 'Главная')}${link('world', 'Мир игры')}${link('bestiary', 'Бестиарий')}
        <button data-action="guide">Как играть</button>
      </nav>
      <div class="tools">
        ${control('mute', volume ? 'sound' : 'mute', 'Звук игры', `aria-pressed="${!!volume}"`)}
        ${control('settings', 'settings', 'Настройки')}
        ${document.fullscreenEnabled ? control('fullscreen', document.fullscreenElement ? 'exit' : 'full', 'На весь экран') : ''}
        ${control('navigation', 'menu', 'Меню', 'aria-controls="navigation" aria-expanded="false"')}
      </div>
    </header>
    <main class="intro" aria-live="polite">
      <div class="kicker"><i></i>${home ? 'Выживание в открытом мире' : bestiary ? 'Бестиарий' : 'Острова архипелага'}</div>
      <h1>${home ? 'FORTINEX' : entry.name}</h1>
      <p>${home ? 'Исследуй острова, строй укрытия и восстанови радиосвязь, чтобы вернуться домой.' : entry.description}</p>
      ${home ? '' : `<ul class="facts"><li>${icon(bestiary ? 'paw' : 'compass')}${entry.feature}</li>${entry.resource ? `<li>${icon('map')}${entry.resource}</li>` : ''}</ul>`}
      <div class="play-actions">
        <button class="title-action primary" data-action="resume">${icon('play')}${resume ? 'Продолжить' : 'Начать игру'}</button>
        ${home ? `<button class="title-action" data-action="saves">${icon('folder')}Сохранения</button>` : ''}
      </div>
    </main>
    <footer class="explorer">
      <div class="pager" role="group" aria-label="${bestiary ? 'Животные' : 'Острова'}">
        ${control('prev', 'back', 'Назад')}${control('next', 'arrow', 'Далее')}
        <span class="counter"><b>${number(index + 1)}</b><span class="track"><i style="width:${100*(index+1)/collection.length}%"></i></span>${number(collection.length)}</span>
        <span class="location" aria-live="polite">${icon(bestiary ? 'paw' : 'pin')}${entry.name}</span>
      </div>
      <span class="drag-note">${icon('mouse')}Потяни для обзора</span>
    </footer>
  </div>`;
}

export function guideMenu(bindings, keyName) {
  const row = (action, label) => `<div><kbd>${keyName(bindings[action])}</kbd>${label}</div>`;
  return `<h1>Как играть</h1>
    <p>Собери дерево и камень, изготовь топор и построй укрытие до наступления ночи. У костра можно приготовить еду и очистить воду. Ищи руины и пещеру на карте.</p>
    <h2>Сенсорный экран</h2>
    <p>Двигай джойстик слева, чтобы идти, или отведи его к краю, чтобы бежать. Проведи пальцем по экрану для обзора. Справа находятся кнопки прыжка, взаимодействия и основного действия. Сверху слева можно открыть паузу, инвентарь, крафт и строительство.</p>
    <h2>Клавиатура и мышь</h2><div class="guide">
    <div><kbd>${['forward','left','back','right'].map(a => keyName(bindings[a])).join(' ')}</kbd>Движение</div>
    ${row('sprint','Бег')}${row('jump','Прыжок · нажми ещё раз в воздухе')}
    <div><kbd>ЛКМ</kbd>Добыча, удар, установка</div><div><kbd>ПКМ</kbd>Режим от первого лица</div>
    ${row('interact','Взаимодействие')}${row('craft','Крафт')}${row('inventory','Инвентарь')}
    ${row('build','Строительство')}${row('rotate','Поворот')}${row('dismantle','Разобрать')}
    ${row('map','Карта')}${row('marker','Метка')}${row('torch','Факел')}${row('cycle','Смена оружия')}
    <div><kbd>1–8</kbd>Быстрый выбор</div>${row('use','Использовать')}${row('pause','Пауза')}</div>
    <p>Колёсико мыши меняет дистанцию камеры. Назначение клавиш можно изменить в настройках.</p>`;
}
