import { activeSlot, readSlot } from '../game/save-slots.js';
import { loadSave } from '../game/rules.js';
import { controlLabels, defaultBindings, keyName } from '../game/controls.js';
import { difficultyNames } from '../game/expansion.js';
import { icon } from '../game/interface.js';

export function settingsMenu(settings, bindingAction) {
  return `<h1>Налаштування</h1>
    <label class="setting">Складність
      <select id="difficulty">${Object.entries(difficultyNames).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select>
    </label>
    <p>У мирному режимі ти не зазнаєш шкоди й отримуєш удвічі більше ресурсів. У хардкорному режимі шкода зростає на 65%, а голод і спрага настають на 60% швидше.</p>
    <label class="setting">Гучність <input id="volume" type="range" min="0" max="1" step="0.05" value="${settings.volume}"></label>
    <label class="setting">Чутливість миші <input id="sensitivity" type="range" min="0.3" max="2.5" step="0.1" value="${settings.sensitivity}"></label>
    <label class="setting">Якість графіки
      <select id="quality"><option value="low">Низька</option><option value="medium">Середня</option><option value="high">Висока</option></select>
    </label>
    <p>Низька якість вимикає тіні та зменшує роздільну здатність.</p>
    <details class="bindings"><summary>Керування</summary>
      <p>Вибери дію й натисни потрібну клавішу. Цифри 1–8 відповідають за швидкий вибір предметів.</p>
      <div class="binding-grid">${Object.keys(defaultBindings).map(action => `
        <button class="btn" data-action="bind:${action}" aria-pressed="${action === bindingAction}">
          ${controlLabels[action]} <kbd>${action === bindingAction ? 'Натисни клавішу' : keyName(settings.bindings[action])}</kbd>
        </button>`).join('')}
      </div>
      <button class="btn" data-action="reset-bindings">Відновити стандартні клавіші</button>
    </details>
    <div class="dialog-actions">
      <button class="btn" data-action="sound">${icon('sound')}Перевірити звук</button>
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
        <div>Острів ${slot}<small>${data ? `День ${data.state.day} · ${difficultyNames[data.state.difficulty]}` : 'Новий острів'}</small></div>
        ${slot === current ? '<strong>Поточний</strong>' : `<button class="btn" data-action="slot:${slot}">Відкрити</button>`}
      </div>`;
    }
  } catch {
    slots = '<p>Сховище браузера недоступне.</p>';
  }
  return `<h1>Збереження</h1>
    <p>Три незалежні острови в цьому браузері. Перед переходом на інший острів прогрес зберігається автоматично.</p>
    ${slots}
    <div class="dialog-actions">
      <button class="btn" data-action="confirm-new">${icon('plus')}Новий острів</button>
      <button class="btn" data-action="resume"></button>
    </div>
    <details class="backup"><summary>Резервна копія</summary>
      <p>Імпорт замінить поточний острів. Завантаж копію на пристрій, щоб зберегти його.</p>
      <button class="btn" data-action="export-save">Експорт JSON</button>
      <label class="btn import-save">Імпорт JSON<input id="import-save" type="file" accept="application/json,.json"></label>
    </details>`;
}

export function pauseMenu(day) {
  const links = [
    ['resume','play','Продовжити'], ['save','folder','Зберегти'], ['map','map','Мапа'],
    ['skills','compass','Навички'], ['saves','folder','Збереження'], ['settings','settings','Налаштування'],
  ];
  return `<div class="eyebrow">FORTINEX · ДЕНЬ ${day}</div><h1>Привал</h1>
    <div class="pause-actions">${links.map(([id, glyph, label]) => `<button class="btn" data-action="${id}">${icon(glyph)}${label}</button>`).join('')}</div>
    <button class="back-link" data-action="website">${icon('back')}Зберегти й вийти на головну</button>`;
}
