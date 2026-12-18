import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, databaseConfigured } from './env';
import { HttpError } from './http';

let client: SupabaseClient | null = null;

/** Service-role client. Bypasses RLS, so it is only ever used server-side. */
export function db(): SupabaseClient {
  if (!databaseConfigured()) {
    throw new HttpError(503, 'The store database is not configured on this server yet.', 'db_not_configured');
  }
  client ??= createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export const PUBLIC_BUCKET = 'photos-public';
export const PRIVATE_BUCKET = 'photos-originals';

export const publicUrl = (path: string) =>
  `${env.supabaseUrl}/storage/v1/object/public/${PUBLIC_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;

/** Throw on a Supabase error, otherwise return the data. */
export function must<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) {
    console.error(`[db] ${what}:`, result.error.message);
    throw new HttpError(500, `Could not ${what}.`);
  }
  return result.data;
}
