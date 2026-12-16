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
      <a class="wordmark" href="#home" data-action="home" aria-label="Fortinex, головна">${mark}FORTINEX</a>
      <nav id="navigation" aria-label="Розділи">
        ${link('home', 'Головна')}${link('world', 'Світ гри')}${link('bestiary', 'Бестіарій')}
        <button data-action="guide">Як грати</button>
      </nav>
      <div class="tools">
        ${control('mute', volume ? 'sound' : 'mute', 'Звук гри', `aria-pressed="${!!volume}"`)}
        ${control('settings', 'settings', 'Налаштування')}
        ${document.fullscreenEnabled ? control('fullscreen', document.fullscreenElement ? 'exit' : 'full', 'На весь екран') : ''}
        ${control('navigation', 'menu', 'Меню', 'aria-controls="navigation" aria-expanded="false"')}
      </div>
    </header>
    <main class="intro" aria-live="polite">
      <div class="kicker"><i></i>${home ? 'Виживання у відкритому світі' : bestiary ? 'Бестіарій' : 'Острови архіпелагу'}</div>
      <h1>${home ? 'FORTINEX' : entry.name}</h1>
      <p>${home ? 'Досліджуй острови, будуй укриття й віднови радіозв’язок, щоб повернутися додому.' : entry.description}</p>
      ${home ? '' : `<ul class="facts"><li>${icon(bestiary ? 'paw' : 'compass')}${entry.feature}</li>${entry.resource ? `<li>${icon('map')}${entry.resource}</li>` : ''}</ul>`}
      <div class="play-actions">
        <button class="title-action primary" data-action="resume">${icon('play')}${resume ? 'Продовжити' : 'Почати гру'}</button>
        ${home ? `<button class="title-action" data-action="saves">${icon('folder')}Збереження</button>` : ''}
      </div>
    </main>
    <footer class="explorer">
      <div class="pager" role="group" aria-label="${bestiary ? 'Тварини' : 'Острови'}">
        ${control('prev', 'back', 'Назад')}${control('next', 'arrow', 'Далі')}
        <span class="counter"><b>${number(index + 1)}</b><span class="track"><i style="width:${100*(index+1)/collection.length}%"></i></span>${number(collection.length)}</span>
        <span class="location" aria-live="polite">${icon(bestiary ? 'paw' : 'pin')}${entry.name}</span>
      </div>
      <span class="drag-note">${icon('mouse')}Перетягни для огляду</span>
    </footer>
  </div>`;
}

export function guideMenu(bindings, keyName) {
  const row = (action, label) => `<div><kbd>${keyName(bindings[action])}</kbd>${label}</div>`;
  return `<h1>Як грати</h1>
    <p>Збери дерево й камінь, виготов сокиру та збудуй укриття до настання ночі. Біля багаття можна приготувати їжу й очистити воду. Шукай руїни та печеру на мапі.</p>
    <h2>Сенсорний екран</h2>
    <p>Рухай джойстик зліва, щоб іти, або відведи його до краю, щоб бігти. Проведи пальцем по сцені для огляду. Праворуч розташовані кнопки стрибка, взаємодії й основної дії. Зверху зліва можна відкрити паузу, інвентар, крафт і будівництво.</p>
    <h2>Клавіатура й миша</h2><div class="guide">
    <div><kbd>${['forward','left','back','right'].map(a => keyName(bindings[a])).join(' ')}</kbd>Рух</div>
    ${row('sprint','Біг')}${row('jump','Стрибок · натисни ще раз у повітрі')}
    <div><kbd>ЛКМ</kbd>Збір, удар, розміщення</div><div><kbd>ПКМ</kbd>Вид від першої особи</div>
    ${row('interact','Взаємодія')}${row('craft','Виготовлення')}${row('inventory','Інвентар')}
    ${row('build','Будівництво')}${row('rotate','Поворот')}${row('dismantle','Розібрати')}
    ${row('map','Мапа')}${row('marker','Позначка')}${row('torch','Смолоскип')}${row('cycle','Зміна зброї')}
    <div><kbd>1–8</kbd>Швидкий вибір</div>${row('use','Використати')}${row('pause','Пауза')}</div>
    <p>Коліщатко миші змінює відстань до героя. Призначення клавіш можна змінити в налаштуваннях.</p>`;
}
