import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { getProfile, type Profile } from '../services/account';

interface AuthState {
  ready: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  ready: !supabase,
  session: null,
  user: null,
  profile: null,
  refreshProfile: async () => {
    const user = get().user;
    if (!user) return set({ profile: null });
    try {
      set({ profile: await getProfile(user.id) });
    } catch {
      set({ profile: null });
    }
  },
}));

let started = false;
/** Subscribe to Supabase auth once for the lifetime of the app. */
export function startAuth(onSignedIn: (user: User) => void) {
  if (started || !supabase) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => {
    useAuth.setState({ ready: true, session: data.session, user: data.session?.user ?? null });
    if (data.session?.user) {
      void useAuth.getState().refreshProfile();
      onSignedIn(data.session.user);
    }
  });
  supabase.auth.onAuthStateChange((event, session) => {
    const prev = useAuth.getState().user;
    useAuth.setState({ ready: true, session, user: session?.user ?? null });
    if (session?.user && (!prev || prev.id !== session.user.id)) {
      void useAuth.getState().refreshProfile();
      onSignedIn(session.user);
    }
    if (event === 'SIGNED_OUT') useAuth.setState({ profile: null });
  });
}
