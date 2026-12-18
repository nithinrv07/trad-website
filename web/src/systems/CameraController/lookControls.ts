/**
 * Click-and-drag look for mouse, pen and touch. A press that barely moves is left alone so
 * it still counts as a click on a framed photograph.
 */
import { input } from '../input';
import { overlayOpen } from '../../store/ui';

export function attachLookControls(el: HTMLElement) {
  let active: number | null = null;
  let lastX = 0;
  let lastY = 0;
  el.style.cursor = 'grab';
  el.style.touchAction = 'none';

  const onDown = (e: PointerEvent) => {
    if (overlayOpen() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    active = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    el.style.cursor = 'grabbing';
  };
  const onMove = (e: PointerEvent) => {
    if (active !== e.pointerId) return;
    const scale = e.pointerType === 'touch' ? 1.5 : 1;
    input.lookDX += (e.clientX - lastX) * scale;
    input.lookDY += (e.clientY - lastY) * scale;
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    if (active !== e.pointerId) return;
    active = null;
    el.style.cursor = 'grab';
  };
  el.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  return () => {
    el.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
}
