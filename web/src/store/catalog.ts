import { create } from 'zustand';
import type { Catalog, FrameOption, Photo, PrintSize } from '@shared/types';
import { fetchCatalog } from '../services/catalog';

interface CatalogState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  catalog: Catalog | null;
  load: () => Promise<void>;
}

export const useCatalog = create<CatalogState>((set, get) => ({
  status: 'idle',
  error: null,
  catalog: null,
  load: async () => {
    if (get().status === 'loading' || get().status === 'ready') return;
    set({ status: 'loading', error: null });
    try {
      const catalog = await fetchCatalog();
      catalog.sizes = catalog.sizes.filter((s) => s.active).sort((a, b) => a.sort - b.sort);
      catalog.frames = catalog.frames.filter((f) => f.active).sort((a, b) => a.sort - b.sort);
      catalog.photos = catalog.photos.filter((p) => p.is_published);
      set({ status: 'ready', catalog });
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : 'The collection could not be loaded.' });
    }
  },
}));

export const findPhoto = (c: Catalog | null, id: string): Photo | undefined => c?.photos.find((p) => p.id === id || p.slug === id);
export const findSize = (c: Catalog | null, id: string | null): PrintSize | undefined => (id ? c?.sizes.find((s) => s.id === id) : undefined);
export const findFrame = (c: Catalog | null, id: string | null): FrameOption | undefined => (id ? c?.frames.find((f) => f.id === id) : undefined);

export const catalogLookup = (c: Catalog | null) => ({
  photo: (id: string) => findPhoto(c, id),
  size: (id: string) => findSize(c, id),
  frame: (id: string) => findFrame(c, id),
});
