/** Shared, mutable input state read by the player controller every frame. */
import { overlayOpen } from '../store/ui';

export const input = {
  keys: new Set<string>(),
  joy: { x: 0, y: 0 },
  lookDX: 0,
  lookDY: 0,
  interact: false,
};

const typing = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return Boolean(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
};

let attached = 0;
function down(e: KeyboardEvent) {
  if (typing(e) || overlayOpen()) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
  if ((k === 'e' || k === 'Enter') && !e.repeat) input.interact = true;
  input.keys.add(k);
}
function up(e: KeyboardEvent) {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  input.keys.delete(k);
}
function blur() {
  input.keys.clear();
  input.joy.x = input.joy.y = 0;
}

export function attachKeyboard() {
  if (attached++ === 0) {
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
  }
  return () => {
    if (--attached === 0) {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      blur();
    }
  };
}

export const resetInput = blur;
