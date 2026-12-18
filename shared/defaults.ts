import type { FrameOption, PrintSize } from './types';

/** Default print sizes and frames, used to seed the database and in sample mode. */
export const DEFAULT_SIZES: PrintSize[] = [
  { id: '8x10', label: '8 × 10 in', width_in: 8, height_in: 10, price_multiplier: 1, frame_multiplier: 1, sort: 1, active: true },
  { id: '12x18', label: '12 × 18 in', width_in: 12, height_in: 18, price_multiplier: 1.8, frame_multiplier: 1.5, sort: 2, active: true },
  { id: '16x24', label: '16 × 24 in', width_in: 16, height_in: 24, price_multiplier: 2.8, frame_multiplier: 2.1, sort: 3, active: true },
  { id: '20x30', label: '20 × 30 in', width_in: 20, height_in: 30, price_multiplier: 4, frame_multiplier: 2.8, sort: 4, active: true },
];

export const DEFAULT_FRAMES: FrameOption[] = [
  { id: 'athangudi-teak', name: 'Athangudi Teak', description: 'Hand-finished Burma teak moulding with a warm satin oil finish.', color: '#6b3f22', finish: 'wood', moulding_cm: 4, base_price_paise: 180_000, sort: 1, active: true },
  { id: 'antique-gold', name: 'Antique Gold Leaf', description: 'Temple-inspired gilded moulding with softly aged edges.', color: '#b8892f', finish: 'gold', moulding_cm: 5, base_price_paise: 260_000, sort: 2, active: true },
  { id: 'rosewood', name: 'Rosewood Carved', description: 'Deep rosewood with a fine carved bead, as on Chettinad doorframes.', color: '#4a1f1a', finish: 'rosewood', moulding_cm: 5, base_price_paise: 320_000, sort: 3, active: true },
  { id: 'ebony-black', name: 'Ebony Gallery Black', description: 'Slim matte-black gallery frame for a contemporary wall.', color: '#1c1a18', finish: 'black', moulding_cm: 2.5, base_price_paise: 140_000, sort: 4, active: true },
  { id: 'ivory-limewash', name: 'Ivory Limewash', description: 'Pale limewashed wood that echoes kumminam plaster walls.', color: '#e9e0cc', finish: 'ivory', moulding_cm: 3, base_price_paise: 150_000, sort: 5, active: true },
];
