export const slotKey = slot => `fortinex-slot-${slot}`;
export function activeSlot(storage) {
  const n = Number(storage.getItem('fortinex-active-slot'));
  return [1, 2, 3].includes(n) ? n : 1;
}
export function readSlot(storage, slot) {
  return storage.getItem(slotKey(slot)) || (slot === 1 ? storage.getItem('fortinex-save') : null);
}
export function writeSlot(storage, slot, data) { storage.setItem(slotKey(slot), data); }
export function selectSlot(storage, slot) {
  if (![1, 2, 3].includes(slot)) throw new Error('Неверный слот');
  storage.setItem('fortinex-active-slot', String(slot));
}
export function clearSlot(storage, slot) {
  storage.removeItem(slotKey(slot));
  if (slot === 1) storage.removeItem('fortinex-save');
}
