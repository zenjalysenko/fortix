import { activeSlot, readSlot } from '../game/save-slots.js';
import { loadSave } from '../game/rules.js';
import { controlLabels, defaultBindings, keyName } from '../game/controls.js';
import { difficultyNames } from '../game/expansion.js';
import { icon } from '../game/interface.js';

export function settingsMenu(settings, bindingAction) {
  return `<h1>Настройки</h1>
    <label class="setting">Сложность
      <select id="difficulty">${Object.entries(difficultyNames).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select>
    </label>
    <p>В мирном режиме ты не получаешь урон и добываешь вдвое больше ресурсов. В хардкорном режиме урон выше на 65%, а голод и жажда наступают на 60% быстрее.</p>
    <label class="setting">Громкость <input id="volume" type="range" min="0" max="1" step="0.05" value="${settings.volume}"></label>
    <label class="setting">Чувствительность мыши <input id="sensitivity" type="range" min="0.3" max="2.5" step="0.1" value="${settings.sensitivity}"></label>
    <label class="setting">Качество графики
      <select id="quality"><option value="low">Низкое</option><option value="medium">Среднее</option><option value="high">Высокое</option></select>
    </label>
    <p>Низкое качество отключает тени и снижает разрешение.</p>
    <details class="bindings"><summary>Управление</summary>
      <p>Выбери действие и нажми нужную клавишу. Цифры 1–8 отвечают за быстрый выбор предметов.</p>
      <div class="binding-grid">${Object.keys(defaultBindings).map(action => `
        <button class="btn" data-action="bind:${action}" aria-pressed="${action === bindingAction}">
          ${controlLabels[action]} <kbd>${action === bindingAction ? 'Нажми клавишу' : keyName(settings.bindings[action])}</kbd>
        </button>`).join('')}
      </div>
      <button class="btn" data-action="reset-bindings">Сбросить клавиши</button>
    </details>
    <div class="dialog-actions">
      <button class="btn" data-action="sound">${icon('sound')}Проверить звук</button>
      <button class="btn" data-action="resume"></button>
    </div>`;
}

export function saveMenu() {
  let slots = '';
  try {
    const current = activeSlot(localStorage);
    for (const slot of [1, 2, 3]) {
      const data = loadSave(readSlot(localStorage, slot));
      slots += `<div class="save-slot">
        ${icon('map')}
        <div>Остров ${slot}<small>${data ? `День ${data.state.day} · ${difficultyNames[data.state.difficulty]}` : 'Новый остров'}</small></div>
        ${slot === current ? '<strong>Текущий</strong>' : `<button class="btn" data-action="slot:${slot}">Открыть</button>`}
      </div>`;
    }
  } catch {
    slots = '<p>Хранилище браузера недоступно.</p>';
  }
  return `<h1>Сохранения</h1>
    <p>Три независимых острова в этом браузере. Перед переходом на другой остров прогресс сохраняется автоматически.</p>
    ${slots}
    <div class="dialog-actions">
      <button class="btn" data-action="confirm-new">${icon('plus')}Новый остров</button>
      <button class="btn" data-action="resume"></button>
    </div>
    <details class="backup"><summary>Резервная копия</summary>
      <p>Импорт заменит текущий остров. Скачай копию на устройство, чтобы сохранить его.</p>
      <button class="btn" data-action="export-save">Экспорт JSON</button>
      <label class="btn import-save">Импорт JSON<input id="import-save" type="file" accept="application/json,.json"></label>
    </details>`;
}

export function pauseMenu(day) {
  const links = [
    ['resume','play','Продолжить'], ['save','folder','Сохранить'], ['map','map','Карта'],
    ['skills','compass','Навыки'], ['saves','folder','Сохранения'], ['settings','settings','Настройки'],
  ];
  return `<div class="eyebrow">FORTINEX · ДЕНЬ ${day}</div><h1>Привал</h1>
    <div class="pause-actions">${links.map(([id, glyph, label]) => `<button class="btn" data-action="${id}">${icon(glyph)}${label}</button>`).join('')}</div>
    <button class="back-link" data-action="website">${icon('back')}Сохранить и выйти на главную</button>`;
}
