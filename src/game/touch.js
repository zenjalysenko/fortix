import { icon } from './interface.js';
import '../../css/touch.css';

function button(action, label, glyph = action) {
  return `<button type="button" data-touch="${action}" aria-label="${label}">${icon(glyph)}</button>`;
}

// Capture each pointer separately so looking, running and acting can overlap.
export function createTouchControls(canvas, { paused, press, primary, look }) {
  const ui = document.querySelector('.ui');
  ui.insertAdjacentHTML('beforeend', `<div class="touch-hud">
    <div class="touch-tools">
      ${button('pause','Пауза')}${button('inventory','Инвентарь','bag')}${button('craft','Крафт','axe')}
      ${button('build','Строительство','house')}${button('rotate','Повернуть постройку','turn')}
    </div>
    <div class="stick" data-touch="walk"><i></i></div>
    <div class="touch-act">
      ${button('jump','Прыжок')}${button('interact','Взаимодействие')}${button('primary','Основное действие','pickaxe')}
    </div>
  </div>`);
  const hud = ui.querySelector('.touch-hud');
  const stick = hud.querySelector('.stick');
  const moving = new Set();
  let walkId, turnId, actionId, previous;
  function mode(touch) { ui.classList.toggle('touch', touch); }
  mode(matchMedia('(pointer: coarse)').matches);
  window.addEventListener('pointerdown', event => {
    if (event.isPrimary && paused()) mode(event.pointerType !== 'mouse');
  }, true);

  function walk(e) {
    const r = stick.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 2 - 1;
    const y = (e.clientY - r.top) / r.height * 2 - 1;
    const distance = Math.hypot(x,y);
    const scale = 27 / Math.max(1,distance);
    stick.firstElementChild.style.transform = `translate(${x*scale}px,${y*scale}px)`;
    moving.clear();
    if (distance < .16) return;
    if (Math.abs(x) > .38 * distance) moving.add(x < 0 ? 'left' : 'right');
    if (Math.abs(y) > .38 * distance) moving.add(y < 0 ? 'forward' : 'back');
    if (distance > .85) moving.add('sprint');
  }
  hud.addEventListener('pointerdown', e => {
    const button = e.target.closest('[data-touch]');
    if (!button || paused()) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    const action = button.dataset.touch;
    if (action === 'walk') { walkId = e.pointerId; walk(e); }
    else if (action === 'primary') { actionId = e.pointerId; primary(true); }
    else press(action);
  });
  stick.addEventListener('pointermove', e => { if (e.pointerId === walkId) walk(e); });
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || paused()) return;
    e.preventDefault();
    mode(true);
    turnId = e.pointerId;
    canvas.setPointerCapture(turnId);
    previous = e;
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== turnId || paused()) return;
    look((e.clientX-previous.clientX)*2.2,(e.clientY-previous.clientY)*2.2);
    previous = e;
  });
  function release(id) {
    if (id === walkId) { walkId = null; moving.clear(); stick.firstElementChild.style.transform = ''; }
    if (id === turnId) turnId = null;
    if (id === actionId) { actionId = null; primary(false); }
  }
  document.addEventListener('lostpointercapture', e => release(e.pointerId));
  return {
    get enabled() { return ui.classList.contains('touch'); },
    moving,
    reset() {
      moving.clear();
      walkId = turnId = actionId = null;
      stick.firstElementChild.style.transform = '';
    },
    building(enabled) { hud.classList.toggle('placing', enabled); },
  };
}
