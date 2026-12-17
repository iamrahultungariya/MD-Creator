import { create } from 'zustand';
import { supabase, isSupabaseConfigured, syncAllDocuments, pullLatestCloudChanges } from '../lib/supabase';
import { queryClient } from '../lib/queryClient';
import { getDefaultAvatar } from '../components/auth/avatarPresets';
import {
  clearOfflineLicense,
  getValidOfflineLicense,
  saveOfflineLicense,
  type SignedOfflineLicense,
} from '../services/offlineLicenseService';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  subscriptionTier?: 'free' | 'pro' | 'team' | 'lifetime';
  proExpiresAt?: string | null;
}

// ─── Environment-driven configuration ────────────────────────────────────────

/**
 * Beta Phase Flag:
 * Set to false for standard production tiering.
 * Specific features in beta (PDF Studio, Word DOCX) carry their own [Beta] indicators.
 */
export const IS_BETA = false;

/** Optional promotional window expiry (ISO 8601). Configured via env if needed. */
export const PROMO_FREE_PRO_UNTIL: string | null =
  import.meta.env?.VITE_FREE_PRO_UNTIL || null;

/** Returns true if an active global promotional reward window is configured. */
export const isHolidayFreeProActive = (): boolean =>
  Boolean(PROMO_FREE_PRO_UNTIL && new Date() <= new Date(PROMO_FREE_PRO_UNTIL));

/**
 * Returns true if user has Pro privileges.
 * Derived strictly from authenticated user's server-verified entitlement/tier
 * (or an explicit env-configured promotional window).
 */
export const isUserPro = (user?: UserProfile | null): boolean => {
  if (isHolidayFreeProActive()) return true;
  if (!user) return false;
  return (
    user.subscriptionTier === 'pro' ||
    user.subscriptionTier === 'lifetime'
  );
};

// ─── Avatar helper ────────────────────────────────────────────────────────────
// Defaults to locally saved character avatar, or bespoke default avatar
const getAvatarUrl = (_email: string): string => {
  try {
    const custom = localStorage.getItem('md_writer_custom_avatar');
    if (custom) return custom;
  } catch {
    // Ignore localStorage error
  }
  return getDefaultAvatar();
};

// ─── Store types ──────────────────────────────────────────────────────────────
interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, name?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  checkAuth: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

let authSubscription: { unsubscribe: () => void } | null = null;

async function fetchAuthoritativeTier(
  userId: string
): Promise<{ tier: 'free' | 'pro' | 'lifetime'; proExpiresAt: string | null; prof: any }> {
  const isPromo = isHolidayFreeProActive();
  let tier: 'free' | 'pro' | 'lifetime' = isPromo ? 'pro' : 'free';
  let proExpiresAt: string | null = isPromo ? PROMO_FREE_PRO_UNTIL : null;

  if (!isSupabaseConfigured() || !supabase) {
    return { tier, proExpiresAt, prof: null };
  }

  try {
    const [{ data: entitlement, error: entErr }, { data: prof, error: profErr }] =
      await Promise.all([
        supabase
          .from('user_entitlements')
          .select('plan, status, expires_at')
          .eq('user_id', userId)
          .eq('status', 'active')
          .maybeSingle(),
        supabase
          .from('profiles')
          .select('subscription_tier, pro_expires_at, display_name, avatar_url')
          .eq('id', userId)
          .maybeSingle(),
      ]);

    if (entErr && profErr) {
      throw entErr;
    }

    const hasValidEntitlement = Boolean(
      entitlement &&
        entitlement.status === 'active' &&
        (!entitlement.expires_at || new Date(entitlement.expires_at) > new Date())
    );

    if (hasValidEntitlement) {
      tier = 'lifetime';
      proExpiresAt = entitlement?.expires_at || null;
      // Refresh signed offline license proof in background when online
      supabase.functions
        .invoke('billing-status', { method: 'POST' })
        .then(({ data }) => {
          const signed = data?.signedOfflineLicense as SignedOfflineLicense | null | undefined;
          if (signed) {
            saveOfflineLicense(signed).catch(() => {});
          }
        })
        .catch(() => {});
    } else if (prof?.subscription_tier === 'lifetime' || prof?.subscription_tier === 'pro') {
      tier = prof.subscription_tier;
      proExpiresAt = prof.pro_expires_at || null;
    } else if (!entErr && !profErr) {
      // Authoritative online check confirmed free/revoked -> clear any stale offline cache
      clearOfflineLicense(userId).catch(() => {});
    }

    return { tier, proExpiresAt, prof };
  } catch {
    // Offline / transient backend outage: fall back to cryptographically verified IndexedDB cache
    const offlineCheck = await getValidOfflineLicense(userId);
    if (offlineCheck.valid) {
      tier = 'lifetime';
      proExpiresAt = null;
    }
    return { tier, proExpiresAt, prof: null };
  }
}

async function buildUserProfile(u: any): Promise<UserProfile> {
  const isPromo = isHolidayFreeProActive();
  let tier: 'free' | 'pro' | 'lifetime' = isPromo ? 'pro' : 'free';
  let proExpiresAt: string | null = isPromo ? PROMO_FREE_PRO_UNTIL : null;

  if (isSupabaseConfigured() && supabase) {
    try {
      const resolved = await fetchAuthoritativeTier(u.id);
      tier = resolved.tier;
      proExpiresAt = resolved.proExpiresAt;
      const prof = resolved.prof;

      return {
        id: u.id,
        email: u.email || '',
        displayName:
          prof?.display_name ||
          u.user_metadata?.full_name ||
          u.email?.split('@')[0] ||
          'Writer',
        avatarUrl:
          localStorage.getItem('md_writer_custom_avatar') ||
          prof?.avatar_url ||
          u.user_metadata?.avatar_url ||
          getAvatarUrl(u.email || 'writer'),
        subscriptionTier: tier,
        proExpiresAt,
      };
    } catch {}
  }

  return {
    id: u.id,
    email: u.email || '',
    displayName:
      u.user_metadata?.full_name ||
      u.email?.split('@')[0] ||
      'Writer',
    avatarUrl:
      localStorage.getItem('md_writer_custom_avatar') ||
      u.user_metadata?.avatar_url ||
      getAvatarUrl(u.email || 'writer'),
    subscriptionTier: tier,
    proExpiresAt,
  };
}

// ─── Store implementation ─────────────────────────────────────────────────────
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  error: null,

  refreshProfile: async () => {
    const currentUser = get().user;
    if (!currentUser || !isSupabaseConfigured() || !supabase) return;
    try {
      const { tier, proExpiresAt } = await fetchAuthoritativeTier(currentUser.id);

      set({
        user: {
          ...currentUser,
          subscriptionTier: tier,
          proExpiresAt,
        }
      });
    } catch (e) {
      console.warn('Failed to refresh profile:', e);
    }
  },

  checkAuth: async () => {
    // If Supabase is configured, check for an active server session
    if (isSupabaseConfigured() && supabase) {
      // 1. Establish persistent onAuthStateChange subscription if not already active
      if (!authSubscription) {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            if (session?.user) {
              const profile = await buildUserProfile(session.user);
              set({ user: profile, isLoading: false, error: null });
              pullLatestCloudChanges(false).catch(() => {});
            }
          } else if (event === 'SIGNED_OUT') {
            set({ user: null, isLoading: false, error: null });
            queryClient.clear();
          }
        });
        authSubscription = subscription;
      }

      // 2. Initial session restoration
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const profile = await buildUserProfile(session.user);
          set({ user: profile, isLoading: false });
          syncAllDocuments(true).catch(console.warn);
          return;
        }
      } catch (err) {
        console.warn('Session restoration failed:', err);
      }
    }

    set({ user: null, isLoading: false });
  },

  signIn: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    const cleanEmail = email.trim().toLowerCase();

    // ── Supabase real auth ────────────────────────────────────────────────
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        const friendlyError =
          error.message.includes('Invalid login credentials')
            ? 'Incorrect email or password. Please verify your credentials and try again.'
            : error.message;
        set({ error: friendlyError, isLoading: false });
        return { success: false, error: friendlyError };
      }

      if (data.user) {
        const { tier, proExpiresAt, prof } = await fetchAuthoritativeTier(data.user.id);

        const profile: UserProfile = {
          id: data.user.id,
          email: data.user.email || cleanEmail,
          displayName:
            prof?.display_name ||
            data.user.user_metadata?.full_name ||
            cleanEmail.split('@')[0],
          avatarUrl:
            localStorage.getItem('md_writer_custom_avatar') ||
            prof?.avatar_url ||
            data.user.user_metadata?.avatar_url ||
            getAvatarUrl(cleanEmail),
          subscriptionTier: tier,
          proExpiresAt,
        };
        set({ user: profile, isLoading: false });
        syncAllDocuments(true).catch(console.warn);
        return { success: true };
      }
    }

    const err = 'Cloud authentication service is currently unavailable. Please verify your internet connection.';
    set({ error: err, isLoading: false });
    return { success: false, error: err };
  },

  signUp: async (email: string, password: string, name?: string) => {
    set({ isLoading: true, error: null });
    const cleanEmail = email.trim().toLowerCase();
    const isPromo = isHolidayFreeProActive();
    const avatarUrl = getAvatarUrl(cleanEmail);

    // ── Supabase real auth ────────────────────────────────────────────────
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: name || cleanEmail.split('@')[0],
            avatar_url: avatarUrl,
          }
        }
      });

      if (error) {
        const errorMsg = error.message.toLowerCase().includes('already registered')
          ? 'An account with this email address already exists. Please sign in instead.'
          : error.message;
        set({ error: errorMsg, isLoading: false });
        return { success: false, error: errorMsg };
      }

      if (data.user?.identities && data.user.identities.length === 0) {
        const msg = 'An account with this email address already exists. Please sign in instead.';
        set({ error: msg, isLoading: false });
        return { success: false, error: msg };
      }

      if (data.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: data.user.email || cleanEmail,
          displayName: name || cleanEmail.split('@')[0],
          avatarUrl,
          subscriptionTier: isPromo ? 'pro' : 'free',
          proExpiresAt: isPromo ? PROMO_FREE_PRO_UNTIL : null,
        };
        set({ user: profile, isLoading: false });
        syncAllDocuments(true).catch(console.warn);
        return { success: true };
      }
    }

    const err = 'Cloud authentication service is currently unavailable. Please verify your internet connection.';
    set({ error: err, isLoading: false });
    return { success: false, error: err };
  },

  signOut: async () => {
    try {
      sessionStorage.removeItem('writermd_pending_checkout');
    } catch {}
    await clearOfflineLicense();
    if (isSupabaseConfigured() && supabase) {
      await supabase.auth.signOut().catch(console.warn);
    }
    set({ user: null, isLoading: false, error: null });
    queryClient.clear();
  },
}));
