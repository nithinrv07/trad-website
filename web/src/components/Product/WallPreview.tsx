import type { FrameOption, Photo, PrintSize } from '@shared/types';
import { frameStyle } from './FramePreview';

const WALL_H_IN = 96; // an 8-foot section of wall

/**
 * Shows the print at true scale on a lime-plaster wall above a teak bench, so the chosen
 * size can be judged against familiar furniture.
 */
export function WallPreview({ photo, size, frame, src }: { photo: Photo; size: PrintSize | null; frame: FrameOption | null; src: string }) {
  const landscape = photo.width >= photo.height;
  const long = size ? Math.max(size.width_in, size.height_in) : 16;
  const short = size ? Math.min(size.width_in, size.height_in) : 12;
  const wIn = landscape ? long : short;
  const hIn = landscape ? short : long;
  const pct = (inches: number) => `${(inches / WALL_H_IN) * 100}%`;
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[3px]" style={{ background: 'radial-gradient(ellipse at 50% 30%, #efe3c8, #d8c6a2 70%, #c4b08a)' }}>
      <div className="absolute inset-x-0 bottom-0 h-[9%]" style={{ background: 'repeating-linear-gradient(90deg, #7e3328 0 18px, #ddd0b2 18px 36px)' }} />
      <div className="absolute inset-x-0 bottom-[9%] h-[1.2%] bg-[#6b5644]" />
      {/* Teak bench, 18 in high and 60 in wide, for scale */}
      <div className="absolute bottom-[9%] left-1/2 -translate-x-1/2" style={{ width: `calc(${pct(60)} * 0.75)`, height: pct(18) }}>
        <div className="absolute inset-x-0 top-0 h-[18%] rounded-[2px] bg-gradient-to-b from-[#7a4a2a] to-[#4a2a16]" />
        <div className="absolute bottom-0 left-[6%] h-[82%] w-[4%] bg-[#3a2214]" />
        <div className="absolute bottom-0 right-[6%] h-[82%] w-[4%] bg-[#3a2214]" />
      </div>
      <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: `calc(9% + ${pct(18 + 14)})`, width: `calc(${pct(wIn)} * 0.75)`, height: pct(hIn) }}>
        <div className="h-full w-full" style={frameStyle(frame, frame ? 6 : 0)}>
          <img src={src} alt="" className="h-full w-full object-cover" />
        </div>
      </div>
      <p className="absolute left-3 top-3 rounded-[2px] bg-ivory/80 px-2 py-1 text-[11px] text-muted">
        {size ? `${size.label} print` : 'Print'} · bench is 5 ft wide for scale
      </p>
    </div>
  );
}
