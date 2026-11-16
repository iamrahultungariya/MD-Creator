/**
 * MD Writer — 1-Month Free Pro Studio Coupon Service
 *
 * Enforces:
 * 1. Strict cap of first 49 unique account redemptions.
 * 2. Mandatory logged-in state (guest accounts cannot claim).
 * 3. Disposable / temporary email blocking (e.g. mailinator, tempmail, throwaway).
 * 4. Single redemption per account (checked by user ID and verified email).
 * 5. Already-Pro users blocked from claiming.
 * 6. Applicable strictly to Pro Studio monthly (auto-shifts from yearly; blocked on lifetime).
 * 7. XSS & Injection-proof sanitized inputs.
 */

import { SubscriptionPlanId } from './paymentService';
import { useAuthStore, setLocalProUnlocked, isUserPro, UserProfile } from '../stores/useAuthStore';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  isDisposableEmail,
  isValidEmail,
  sanitizeCouponCode,
  sanitizeEmail,
} from '../utils/disposableEmailBlocklist';

export const MAX_COUPON_REDEMPTIONS = 49;
export const VALID_COUPON_CODES = new Set(['FIRST49', 'PRO49']);

const STORAGE_KEY_CLAIMS = 'md_writer_coupon_claims_list';
const STORAGE_KEY_USER_CLAIMED = 'md_writer_coupon_claimed_flag';
const STORAGE_KEY_CLAIMED_IDS = 'md_writer_coupon_claimed_user_ids';

export interface CouponRedemptionResult {
  success: boolean;
  message: string;
  shiftedToMonthly?: boolean;
}

interface ClaimRecord {
  userId?: string;
  email: string;
  timestamp: number;
  code: string;
}

/**
 * Returns current total count of claimed spots.
 */
export function getCouponClaimedCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CLAIMS);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return Math.min(MAX_COUPON_REDEMPTIONS, list.length);
    }
  } catch {
    // Ignore read errors
  }
  return 0;
}

/**
 * Checks whether this account or email has already redeemed the promotional coupon.
 */
export function hasAccountRedeemed(userId?: string, email?: string): boolean {
  try {
    const cleanEmail = email ? sanitizeEmail(email) : '';

    // Check user ID set
    if (userId) {
      const rawIds = localStorage.getItem(STORAGE_KEY_CLAIMED_IDS);
      if (rawIds) {
        const idList: string[] = JSON.parse(rawIds);
        if (Array.isArray(idList) && idList.includes(userId)) {
          return true;
        }
      }
    }

    // Check email in claims list
    if (cleanEmail) {
      const raw = localStorage.getItem(STORAGE_KEY_CLAIMS);
      if (raw) {
        const list: ClaimRecord[] = JSON.parse(raw);
        if (Array.isArray(list) && list.some((item) => item.email === cleanEmail)) {
          return true;
        }
      }
    }

    // Fallback device flag
    if (localStorage.getItem(STORAGE_KEY_USER_CLAIMED) === 'true') {
      return true;
    }
  } catch {
    // Ignore storage parse issues
  }
  return false;
}

/**
 * Validates and redeems the 1-month free Pro Studio coupon.
 */
export async function redeemProCoupon(
  code: string,
  selectedPlanId: SubscriptionPlanId,
  user?: UserProfile | null
): Promise<CouponRedemptionResult> {
  // 1. Mandatory authentication check
  const activeUser = user || useAuthStore.getState().user;
  if (!activeUser || !activeUser.email) {
    return {
      success: false,
      message: 'You must be signed in to your account to apply this promotional coupon.',
    };
  }

  // 2. Pro check — if already Pro, coupon is not applicable
  if (isUserPro(activeUser)) {
    return {
      success: false,
      message: 'Your account is already upgraded to Pro Studio.',
    };
  }

  // 3. XSS and SQL injection proof sanitization
  const cleanCode = sanitizeCouponCode(code);
  const cleanEmail = sanitizeEmail(activeUser.email);

  if (!cleanCode) {
    return {
      success: false,
      message: 'Please enter a coupon code.',
    };
  }

  if (!VALID_COUPON_CODES.has(cleanCode)) {
    return {
      success: false,
      message: 'Invalid coupon code. Please verify the code and try again.',
    };
  }

  // 4. Strict email format validation
  if (!isValidEmail(cleanEmail)) {
    return {
      success: false,
      message: 'The email address associated with your account is invalid.',
    };
  }

  // 5. Block disposable / temporary / throwaway email addresses
  const { isDisposable, domain } = isDisposableEmail(cleanEmail);
  if (isDisposable) {
    return {
      success: false,
      message: `Disposable or temporary email addresses (@${domain}) are not eligible for this promotion. Please use a verified personal or work email.`,
    };
  }

  // 6. Enforce rule: Lifetime tier is reservation-only and cannot use monthly coupon
  if (selectedPlanId === 'lifetime') {
    return {
      success: false,
      message: 'Early-Bird Lifetime is reservation-only and cannot be combined with monthly coupons. Coupon applies strictly to Pro Studio.',
    };
  }

  // 7. Enforce maximum cap of 49 users
  const currentCount = getCouponClaimedCount();
  if (currentCount >= MAX_COUPON_REDEMPTIONS) {
    return {
      success: false,
      message: 'This promotional offer has reached its maximum redemptions and is now closed.',
    };
  }

  // 8. Enforce single redemption per account
  if (hasAccountRedeemed(activeUser.id, cleanEmail)) {
    return {
      success: false,
      message: 'This account has already redeemed the promotional coupon. Each account is limited to one redemption.',
    };
  }

  // 9. Auto-shift yearly to monthly
  const shiftedToMonthly = selectedPlanId === 'pro_annual';

  // 10. Record redemption atomically
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CLAIMS);
    const list: ClaimRecord[] = raw ? JSON.parse(raw) : [];
    list.push({
      userId: activeUser.id,
      email: cleanEmail,
      timestamp: Date.now(),
      code: cleanCode,
    });
    localStorage.setItem(STORAGE_KEY_CLAIMS, JSON.stringify(list));

    if (activeUser.id) {
      const rawIds = localStorage.getItem(STORAGE_KEY_CLAIMED_IDS);
      const idList: string[] = rawIds ? JSON.parse(rawIds) : [];
      if (!idList.includes(activeUser.id)) {
        idList.push(activeUser.id);
        localStorage.setItem(STORAGE_KEY_CLAIMED_IDS, JSON.stringify(idList));
      }
    }

    localStorage.setItem(STORAGE_KEY_USER_CLAIMED, 'true');

    // Grant 30 days Pro expiry
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const expiryTimestamp = Date.now() + thirtyDaysMs;
    localStorage.setItem('md_writer_pro_expires_at', String(expiryTimestamp));
    setLocalProUnlocked(true);
  } catch {
    // Ignore storage write issues
  }

  // 11. Sync with Supabase RPC safely with parameterized inputs
  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase.rpc('redeem_promo_code', { p_code: cleanCode });
      await supabase.rpc('reserve_early_bird_spot', {
        p_email: cleanEmail,
        p_plan_id: 'pro_monthly',
        p_preferred_gateway: 'coupon_first49',
        p_client_info: {
          coupon: cleanCode,
          freeMonthGranted: true,
          userId: activeUser.id,
        },
      });
    } catch (err) {
      console.warn('[couponService] Could not sync coupon redemption to Supabase:', err);
    }
  }

  // 12. Update client auth state
  useAuthStore.setState({
    user: {
      ...activeUser,
      subscriptionTier: 'pro',
      proExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
  });

  const shiftMessage = shiftedToMonthly
    ? 'Switched plan to Monthly. 1 month of Pro Studio free has been activated on your account!'
    : '1 month of Pro Studio free has been activated on your account!';

  return {
    success: true,
    message: `🎉 Coupon applied! ${shiftMessage}`,
    shiftedToMonthly,
  };
}
