import type { NextFunction, Request, Response } from 'express';
import { db } from './supabase';
import { HttpError } from './http';

export interface AuthedUser {
  id: string;
  email: string | null;
  role: 'customer' | 'admin';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

/** Verifies the Supabase access token sent as `Authorization: Bearer <jwt>`. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Please sign in to continue.', 'auth_required');
  const supabase = db();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'Your session has expired. Please sign in again.', 'auth_invalid');
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  req.user = { id: data.user.id, email: data.user.email ?? null, role: profile?.role === 'admin' ? 'admin' : 'customer' };
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'This area is for gallery administrators only.', 'forbidden');
  next();
}
