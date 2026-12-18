import { useMemo } from 'react';
import { quote, type Quote } from '@shared/pricing';
import type { CartLine } from '@shared/types';
import { catalogLookup, useCatalog } from '../store/catalog';

/** Prices the cart with the same rule the server uses. Lines that can't be priced are reported. */
export function useQuote(lines: CartLine[]): { quote: Quote | null; error: string | null } {
  const catalog = useCatalog((s) => s.catalog);
  return useMemo(() => {
    if (!catalog) return { quote: null, error: null };
    try {
      return { quote: quote(lines, catalogLookup(catalog)), error: null };
    } catch (e) {
      return { quote: null, error: e instanceof Error ? e.message : 'Your cart could not be priced.' };
    }
  }, [catalog, lines]);
}
