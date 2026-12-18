import type { CSSProperties } from 'react';
import type { FrameOption } from '@shared/types';

/** CSS moulding for each frame finish: layered gradients give bevel, grain and gilding. */
export function frameStyle(frame: FrameOption | null, px: number): CSSProperties {
  if (!frame) return { padding: 0, boxShadow: '0 18px 40px rgba(0,0,0,0.35)' };
  const finishes: Record<FrameOption['finish'], string> = {
    wood: `repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0 2px, transparent 2px 7px), linear-gradient(135deg, #8a5634, ${frame.color} 45%, #3e2414)`,
    rosewood: `repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 5px), linear-gradient(135deg, #6a2e26, ${frame.color} 50%, #240c08)`,
    gold: `linear-gradient(135deg, #f3dc94, ${frame.color} 35%, #7a5a1c 60%, #e6c66e 85%, #8a6420)`,
    black: `linear-gradient(135deg, #3a3634, ${frame.color} 50%, #050505)`,
    ivory: `repeating-linear-gradient(90deg, rgba(120,100,70,0.08) 0 2px, transparent 2px 9px), linear-gradient(135deg, #fbf6ea, ${frame.color} 50%, #c9bea6)`,
  };
  return {
    padding: px,
    background: finishes[frame.finish],
    boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.18), inset ${px / 3}px ${px / 3}px ${px / 2}px rgba(255,255,255,0.12), inset -${px / 3}px -${px / 3}px ${px / 2}px rgba(0,0,0,0.35), 0 22px 44px rgba(0,0,0,0.38)`,
  };
}

/** The photograph as it will arrive: frame, ivory mount, print. */
export function FramePreview({ src, alt, frame, showMat, className = '', maxHeight = '62vh' }: { src: string; alt: string; frame: FrameOption | null; showMat: boolean; className?: string; maxHeight?: string }) {
  const moulding = frame ? Math.max(10, frame.moulding_cm * 4) : 0;
  return (
    <div className={`inline-block transition-[padding,background] duration-500 ${className}`} style={frameStyle(frame, moulding)}>
      <div className="transition-[padding] duration-500" style={{ padding: showMat ? 'clamp(14px, 4%, 36px)' : 0, background: '#f6f0e2', boxShadow: frame ? 'inset 0 0 6px rgba(0,0,0,0.25)' : undefined }}>
        <img src={src} alt={alt} className="block h-auto w-auto max-w-full object-contain" style={{ maxHeight }} />
      </div>
    </div>
  );
}
