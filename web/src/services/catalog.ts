import type { Catalog } from '@shared/types';
import { api } from './api';

/**
 * Loads the live catalogue from the API. When the API isn't deployed (for example a
 * static preview), falls back to the bundled sample catalogue, which is flagged
 * `sample_mode` so the UI labels it as sample inventory.
 */
export async function fetchCatalog(): Promise<Catalog> {
  try {
    return await api<Catalog>('/api/catalog', { timeoutMs: 5000 });
  } catch {
    const res = await fetch('/samples/catalog.json');
    if (!res.ok) throw new Error('The gallery collection could not be loaded.');
    const data = (await res.json()) as Catalog;
    return { ...data, sample_mode: true };
  }
}
