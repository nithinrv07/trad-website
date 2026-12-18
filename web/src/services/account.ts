import type { Address } from '@shared/types';
import { supabase } from './supabase';

function client() {
  if (!supabase) throw new Error('Accounts are not connected on this deployment yet.');
  return supabase;
}
const check = <T>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: 'customer' | 'admin';
}

export async function getProfile(userId: string): Promise<Profile | null> {
  return check(await client().from('profiles').select('id, full_name, phone, role').eq('id', userId).maybeSingle()) as Profile | null;
}
export async function updateProfile(userId: string, patch: { full_name: string; phone: string }) {
  check(await client().from('profiles').update(patch).eq('id', userId));
}

export async function listAddresses(): Promise<Address[]> {
  return check(await client().from('addresses').select('*').order('is_default', { ascending: false }).order('created_at')) as Address[];
}
export async function saveAddress(userId: string, a: Address): Promise<Address> {
  const row = { ...a, user_id: userId };
  if (a.is_default) check(await client().from('addresses').update({ is_default: false }).eq('user_id', userId));
  const q = a.id ? client().from('addresses').update(row).eq('id', a.id) : client().from('addresses').insert(row);
  return check(await q.select().single()) as Address;
}
export async function deleteAddress(id: string) {
  check(await client().from('addresses').delete().eq('id', id));
}

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

/** Merge a device wishlist into the account and return the combined set. */
export async function syncWishlist(userId: string, local: string[]): Promise<string[]> {
  const ids = local.filter(isUuid);
  if (ids.length) {
    check(await client().from('wishlist_items').upsert(ids.map((photo_id) => ({ user_id: userId, photo_id })), { ignoreDuplicates: true }));
  }
  const rows = check(await client().from('wishlist_items').select('photo_id')) as { photo_id: string }[];
  return Array.from(new Set([...local, ...rows.map((r) => r.photo_id)]));
}
export async function setWishlisted(userId: string, photoId: string, on: boolean) {
  if (!isUuid(photoId)) return; // sample items only live on this device
  if (on) check(await client().from('wishlist_items').upsert({ user_id: userId, photo_id: photoId }, { ignoreDuplicates: true }));
  else check(await client().from('wishlist_items').delete().eq('user_id', userId).eq('photo_id', photoId));
}
