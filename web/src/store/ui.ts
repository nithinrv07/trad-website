import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Zone = 'street' | 'entrance' | 'verandah' | 'hall' | 'courtyard' | 'corridor' | 'dining' | `room:${string}`;
export type DoorState = 'closed' | 'opening' | 'open';
export type AuthMode = 'signin' | 'signup' | 'forgot';

export interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
  action?: { label: string; run: () => void };
}

interface UIState {
  // overlays
  openPhotoId: string | null;
  cartOpen: boolean;
  authOpen: AuthMode | null;
  directoryOpen: boolean;
  toasts: Toast[];
  // experience
  entered: boolean;
  zone: Zone;
  doorState: DoorState;
  focusedPhotoId: string | null;
  focusedFrameKey: string | null;
  teleport: { x: number; z: number; yaw: number; id: number } | null;
  hintDismissed: boolean;
  soundOn: boolean;

  openPhoto: (id: string | null) => void;
  setCartOpen: (open: boolean) => void;
  openAuth: (mode: AuthMode | null) => void;
  setDirectoryOpen: (open: boolean) => void;
  toast: (message: string, tone?: Toast['tone'], action?: Toast['action']) => void;
  dismissToast: (id: number) => void;
  requestTeleport: (x: number, z: number, yaw: number) => void;
  /** Close the topmost overlay; returns true if something was closed. */
  closeTop: () => boolean;
}

let toastId = 1;

export const useUI = create<UIState>()(
  persist(
    (set, get) => ({
      openPhotoId: null,
      cartOpen: false,
      authOpen: null,
      directoryOpen: false,
      toasts: [],
      entered: false,
      zone: 'street',
      doorState: 'closed',
      focusedPhotoId: null,
      focusedFrameKey: null,
      teleport: null,
      hintDismissed: false,
      soundOn: true,

      openPhoto: (id) => set({ openPhotoId: id }),
      setCartOpen: (cartOpen) => set({ cartOpen }),
      openAuth: (authOpen) => set({ authOpen }),
      setDirectoryOpen: (directoryOpen) => set({ directoryOpen }),
      toast: (message, tone = 'info', action) => {
        const id = toastId++;
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone, action }] }));
        setTimeout(() => get().dismissToast(id), tone === 'error' ? 6500 : 3800);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      requestTeleport: (x, z, yaw) => set({ teleport: { x, z, yaw, id: Date.now() } }),
      closeTop: () => {
        const s = get();
        if (s.authOpen) return set({ authOpen: null }), true;
        if (s.openPhotoId) return set({ openPhotoId: null }), true;
        if (s.cartOpen) return set({ cartOpen: false }), true;
        if (s.directoryOpen) return set({ directoryOpen: false }), true;
        return false;
      },
    }),
    { name: 'karaikudi-ui', partialize: (s) => ({ soundOn: s.soundOn, hintDismissed: s.hintDismissed }) },
  ),
);

/** True while any overlay is open, so 3D controls should ignore input. */
export const overlayOpen = () => {
  const s = useUI.getState();
  return Boolean(s.openPhotoId || s.cartOpen || s.authOpen || s.directoryOpen);
};
