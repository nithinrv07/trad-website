import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setWishlisted, syncWishlist } from '../services/account';
import { useAuth } from './auth';

interface WishlistState {
  ids: string[];
  syncing: boolean;
  toggle: (photoId: string) => Promise<boolean>;
  has: (photoId: string) => boolean;
  syncWithAccount: (userId: string) => Promise<void>;
}

/**
 * Works on this device without an account; once signed in, items are merged into the
 * account wishlist and every change is written through.
 */
export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      syncing: false,
      has: (id) => get().ids.includes(id),
      toggle: async (id) => {
        const on = !get().ids.includes(id);
        set((s) => ({ ids: on ? [...s.ids, id] : s.ids.filter((x) => x !== id) }));
        const user = useAuth.getState().user;
        if (user) {
          try {
            await setWishlisted(user.id, id, on);
          } catch (e) {
            set((s) => ({ ids: on ? s.ids.filter((x) => x !== id) : [...s.ids, id] }));
            throw e;
          }
        }
        return on;
      },
      syncWithAccount: async (userId) => {
        set({ syncing: true });
        try {
          set({ ids: await syncWishlist(userId, get().ids) });
        } finally {
          set({ syncing: false });
        }
      },
    }),
    { name: 'karaikudi-wishlist', partialize: (s) => ({ ids: s.ids }) },
  ),
);
