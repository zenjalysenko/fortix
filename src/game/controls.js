export const defaultBindings = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  interact: 'KeyE',
  use: 'KeyX',
  torch: 'KeyF',
  inventory: 'KeyI',
  craft: 'KeyQ',
  build: 'KeyB',
  rotate: 'KeyR',
  map: 'KeyM',
  marker: 'KeyP',
  dismantle: 'KeyV',
  cycle: 'KeyG',
  pause: 'Escape',
};

export const controlLabels = {
  forward: 'Уперед',
  back: 'Назад',
  left: 'Ліворуч',
  right: 'Праворуч',
  sprint: 'Біг',
  jump: 'Стрибок',
  interact: 'Взаємодія',
  use: 'Використати',
  torch: 'Смолоскип',
  inventory: 'Інвентар',
  craft: 'Виготовлення',
  build: 'Будівництво',
  rotate: 'Поворот',
  map: 'Мапа',
  marker: 'Позначка',
  dismantle: 'Розібрати',
  cycle: 'Зміна зброї',
  pause: 'Пауза',
};

const SPECIAL_NAMES = {
  Space: 'Пробіл',
  Escape: 'Esc',
  ShiftLeft: 'Shift',
  ShiftRight: 'RShift',
  ControlLeft: 'Ctrl',
  ControlRight: 'RCtrl',
  AltLeft: 'Alt',
  AltRight: 'RAlt',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Tab: 'Tab',
  Enter: 'Enter',
  Backspace: 'Backspace',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
};

export function isValidKey(code) {
  if (typeof code !== 'string') return false;
  if (/^Digit[1-8]$/.test(code)) return false;
  return /^Key[A-Z]$/.test(code) || /^Digit[09]$/.test(code) || Object.hasOwn(SPECIAL_NAMES, code);
}

export function keyName(code) {
  if (!code) return '?';
  if (Object.hasOwn(SPECIAL_NAMES, code)) return SPECIAL_NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export function rebind(bindings, action, code) {
  if (!bindings || !Object.hasOwn(defaultBindings, action) || !isValidKey(code)) return false;
  const previous = bindings[action];
  const conflict = Object.keys(defaultBindings).find(k => k !== action && bindings[k] === code);
  if (conflict) bindings[conflict] = previous;
  bindings[action] = code;
  return true;
}

export function loadBindings(source) {
  const result = { ...defaultBindings };
  if (!source || typeof source !== 'object' || Array.isArray(source)) return result;
  for (const action of Object.keys(defaultBindings)) {
    const code = source[action];
    if (isValidKey(code)) rebind(result, action, code);
  }
  return result;
}
