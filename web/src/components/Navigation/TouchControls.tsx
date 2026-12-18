import { useRef, useState } from 'react';
import { input } from '../../systems/input';

/** Virtual joystick for phones and tablets; looking around is a drag anywhere else. */
export function TouchControls() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);

  const update = (cx: number, cy: number) => {
    const r = base.current!.getBoundingClientRect();
    const max = r.width / 2;
    let dx = cx - (r.left + max), dy = cy - (r.top + max);
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnob({ x: dx, y: dy });
    input.joy.x = dx / max;
    input.joy.y = dy / max;
  };
  const end = () => {
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    input.joy.x = input.joy.y = 0;
  };

  return (
    <div
      ref={base}
      className="teak-glass pointer-events-auto fixed bottom-[calc(env(safe-area-inset-bottom)+28px)] left-6 z-20 h-32 w-32 touch-none rounded-full"
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => pointer.current === e.pointerId && update(e.clientX, e.clientY)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="Move joystick"
      role="application"
    >
      <div className="absolute inset-0 m-auto h-3 w-3 rounded-full bg-gold/30" />
      <div
        className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full border border-gold/60 bg-gold/25"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}
