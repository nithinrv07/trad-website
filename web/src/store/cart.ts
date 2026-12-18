import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartLine } from '@shared/types';
import { MAX_QUANTITY } from '@shared/pricing';

export const lineKey = (l: Pick<CartLine, 'photoId' | 'format' | 'sizeId' | 'frameId'>) =>
  [l.photoId, l.format, l.sizeId ?? '-', l.frameId ?? '-'].join('|');

interface CartState {
  lines: CartLine[];
  add: (line: CartLine) => void;
  setQuantity: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line) =>
        set((s) => {
          const key = lineKey(line);
          const existing = s.lines.find((l) => lineKey(l) === key);
          if (existing) {
            return { lines: s.lines.map((l) => (lineKey(l) === key ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) } : l)) };
          }
          return { lines: [...s.lines, { ...line, quantity: Math.min(MAX_QUANTITY, Math.max(1, line.quantity)) }] };
        }),
      setQuantity: (key, qty) =>
        set((s) => ({ lines: s.lines.map((l) => (lineKey(l) === key ? { ...l, quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.round(qty))) } : l)) })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => lineKey(l) !== key) })),
      clear: () => set({ lines: [] }),
    }),
    { name: 'karaikudi-cart', version: 1 },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
