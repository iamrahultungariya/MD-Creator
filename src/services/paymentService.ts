/**
 * MD Writer — Payment & Subscription Service Base
 *
 * Provides a clean, gateway-ready foundation for monetization:
 * 1. Early-Bird Reservation & Lead Capture (persisted locally + via Supabase RPC)
 * 2. Promo / Invite Code redemption (server-validated when signed in, local fallback offline)
 * 3. Typed adapter hooks for future Stripe and Razorpay Checkout activation
 */

import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuthStore } from '../stores/useAuthStore';
import {
  clearOfflineLicense,
  saveOfflineLicense,
  type SignedOfflineLicense,
} from './offlineLicenseService';

export type SubscriptionPlanId = 'lifetime';
export type PaymentGatewayId = 'early_bird' | 'polar' | 'stripe' | 'razorpay';

export const LIFETIME_PRICE_INR = 2799;
export const LIFETIME_PRICE_DISPLAY = '₹2,799';
export const WINTER_SALE_TOTAL_SEATS = 20;
export const WINTER_SALE_PRICE_USD = 29;
export const REGULAR_LIFETIME_PRICE_USD = 49;
export const CLOUD_SYNC_FAIR_USE_GB = 1;

export interface WinterSaleStatus {
  totalSeats: number;
  seatsSold: number;
  seatsLeft: number;
  isWinterSaleActive: boolean;
  activePriceUSD: number;
  regularPriceUSD: number;
}

export function getWinterSaleStatus(): WinterSaleStatus {
  let seatsSold = 0;
  try {
    const raw = localStorage.getItem('md_writer_winter_sale_seats_sold');
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 0) {
        seatsSold = Math.min(WINTER_SALE_TOTAL_SEATS, Math.floor(parsed));
      }
    }
  } catch {
    // Ignore localStorage unavailability
  }
  const seatsLeft = Math.max(0, WINTER_SALE_TOTAL_SEATS - seatsSold);
  const isWinterSaleActive = seatsLeft > 0;
  return {
    totalSeats: WINTER_SALE_TOTAL_SEATS,
    seatsSold,
    seatsLeft,
    isWinterSaleActive,
    activePriceUSD: isWinterSaleActive ? WINTER_SALE_PRICE_USD : REGULAR_LIFETIME_PRICE_USD,
    regularPriceUSD: REGULAR_LIFETIME_PRICE_USD,
  };
}

export async function fetchWinterSaleStatus(): Promise<WinterSaleStatus> {
  const local = getWinterSaleStatus();
  if (!isSupabaseConfigured() || !supabase) {
    return local;
  }
  try {
    const { count, error } = await supabase
      .from('early_bird_reservations')
      .select('id', { count: 'exact', head: true })
      .eq('plan_id', 'lifetime');

    if (!error && typeof count === 'number') {
      const seatsSold = Math.min(WINTER_SALE_TOTAL_SEATS, Math.max(0, count));
      try {
        localStorage.setItem('md_writer_winter_sale_seats_sold', String(seatsSold));
      } catch {
        // Ignore storage write issues
      }
      const seatsLeft = Math.max(0, WINTER_SALE_TOTAL_SEATS - seatsSold);
      const isWinterSaleActive = seatsLeft > 0;
      return {
        totalSeats: WINTER_SALE_TOTAL_SEATS,
        seatsSold,
        seatsLeft,
        isWinterSaleActive,
        activePriceUSD: isWinterSaleActive ? WINTER_SALE_PRICE_USD : REGULAR_LIFETIME_PRICE_USD,
        regularPriceUSD: REGULAR_LIFETIME_PRICE_USD,
      };
    }
  } catch {
    // Fall back to local state on network failure
  }
  return local;
}

export interface PlanConfig {
  id: SubscriptionPlanId;
  name: string;
  shortName: string;
  tagline: string;
  priceUSD: number;
  amountCentsUSD: number;
  amountPaiseINR: number;
  billingInterval: 'one_time' | 'monthly' | 'annual';
  intervalText: string;
  badge?: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: Record<SubscriptionPlanId, PlanConfig> = {
  lifetime: {
    id: 'lifetime',
    name: 'Lifetime License',
    shortName: 'Lifetime License',
    tagline: '1 GB encrypted cloud sync, studio exports, and web publishing — one-time purchase.',
    priceUSD: WINTER_SALE_PRICE_USD,
    amountCentsUSD: WINTER_SALE_PRICE_USD * 100,
    amountPaiseINR: LIFETIME_PRICE_INR * 100,
    billingInterval: 'one_time',
    intervalText: 'one-time payment · all v3.x releases',
    badge: 'Lifetime',
    features: [
      'Everything in Free (local storage, 45 slash commands, BYOK AI)',
      '1 GB encrypted cloud sync storage across devices',
      'PDF Export Studio + Microsoft Word (.docx) export',
      'Live web publishing (shareable links, password-protected)',
      'Version snapshots & diff history',
    ],
  },
};

export interface EarlyBirdReservation {
  email: string;
  planId: SubscriptionPlanId;
  timestamp: number;
  source: string;
}

export interface PromoRedemptionResult {
  success: boolean;
  message: string;
  grantedTier?: 'pro';
}

export interface GatewayCheckoutResult {
  success: boolean;
  status: 'staged' | 'redirect' | 'error';
  message: string;
  url?: string;
  code?: string;
  checkoutId?: string;
  reused?: boolean;
}

export interface PolarCouponValidationResult {
  valid: boolean;
  code?: string;
  discountId?: string;
  discountPercent?: number;
  subtotalMinor?: number;
  discountMinor?: number;
  totalMinor?: number;
  currency?: string;
  remainingRedemptions?: number | null;
  reason?: string;
  error?: string;
}

/**
 * Stores early-bird lead reservation locally and via Supabase `reserve_early_bird_spot` RPC.
 */
export async function reserveEarlyBirdSpot(
  email: string,
  planId: SubscriptionPlanId = 'lifetime',
  preferredGateway: PaymentGatewayId = 'early_bird'
): Promise<{ success: boolean; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, message: 'Please enter a valid email address.' };
  }

  const plan = SUBSCRIPTION_PLANS[planId] || SUBSCRIPTION_PLANS.lifetime;
  const reservation: EarlyBirdReservation = {
    email: cleanEmail,
    planId,
    timestamp: Date.now(),
    source: 'checkout_modal_reservation',
  };

  try {
    const existingRaw = localStorage.getItem('md_writer_early_bird_leads');
    const list: EarlyBirdReservation[] = existingRaw ? JSON.parse(existingRaw) : [];
    const deduped = list.filter((item) => !(item.email === cleanEmail && item.planId === planId));
    deduped.push(reservation);
    localStorage.setItem('md_writer_early_bird_leads', JSON.stringify(deduped));
    localStorage.setItem(`md_writer_locked_reservation_${planId}`, JSON.stringify(reservation));
  } catch {
    // Ignore localStorage unavailability in restricted environments
  }

  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase.rpc('reserve_early_bird_spot', {
        p_email: cleanEmail,
        p_plan_id: planId,
        p_preferred_gateway: preferredGateway,
        p_client_info: {
          planId,
          reservationTimestamp: reservation.timestamp,
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
        },
      });
    } catch (err) {
      console.warn('[paymentService] Could not sync reservation to Supabase:', err);
    }
  }

  const rateLabel = `${LIFETIME_PRICE_DISPLAY} one-time`;

  return {
    success: true,
    message: `Your ${plan.name} rate (${rateLabel}) is locked for ${cleanEmail}. We will send your activation link as soon as live checkout opens.`,
  };
}

/**
 * Retrieves any saved early-bird reservation for a plan from localStorage.
 */
export function getSavedEarlyBirdReservation(
  planId: SubscriptionPlanId = 'lifetime'
): EarlyBirdReservation | null {
  try {
    const direct = localStorage.getItem(`md_writer_locked_reservation_${planId}`);
    if (direct) {
      return JSON.parse(direct) as EarlyBirdReservation;
    }
    const existingRaw = localStorage.getItem('md_writer_early_bird_leads');
    if (existingRaw) {
      const list: EarlyBirdReservation[] = JSON.parse(existingRaw);
      const found = list.find((item) => item.planId === planId);
      if (found) return found;
    }
  } catch {
    // Ignore storage issues
  }
  return null;
}

/**
 * Checks whether an email has already locked an early-bird spot (locally or in Supabase).
 */
export async function checkEarlyBirdReservation(
  email: string,
  planId: SubscriptionPlanId = 'lifetime'
): Promise<{ isReserved: boolean; reservation?: EarlyBirdReservation }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return { isReserved: false };

  // Check local cache first
  try {
    const existingRaw = localStorage.getItem('md_writer_early_bird_leads');
    if (existingRaw) {
      const list: EarlyBirdReservation[] = JSON.parse(existingRaw);
      const found = list.find((item) => item.email === cleanEmail && item.planId === planId);
      if (found) return { isReserved: true, reservation: found };
    }
  } catch {}

  // Check Supabase if configured
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase
        .from('early_bird_reservations')
        .select('id, email, plan_id, created_at')
        .eq('email', cleanEmail)
        .eq('plan_id', planId)
        .maybeSingle();

      if (!error && data) {
        const res: EarlyBirdReservation = {
          email: data.email,
          planId: data.plan_id as SubscriptionPlanId,
          timestamp: new Date(data.created_at).getTime(),
          source: 'cloud_lookup',
        };
        return { isReserved: true, reservation: res };
      }
    } catch (err) {
      console.warn('[paymentService] Could not check cloud reservation:', err);
    }
  }

  return { isReserved: false };
}

/**
 * Clears saved early-bird reservation from local storage so the user can enter another email.
 */
export function clearSavedEarlyBirdReservation(planId: SubscriptionPlanId = 'lifetime'): void {
  try {
    localStorage.removeItem(`md_writer_locked_reservation_${planId}`);
  } catch {}
}

/**
 * Validates and redeems an invite or promotional code via server-side `redeem_promo_code` RPC.
 */
export async function redeemPromoCode(code: string): Promise<PromoRedemptionResult> {
  const clean = code.trim().toUpperCase();

  if (!clean) {
    return { success: false, message: 'Please enter a promotional code.' };
  }

  if (isSupabaseConfigured() && supabase) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data, error } = await supabase.rpc('redeem_promo_code', { p_code: clean });
        if (!error && data && typeof data === 'object') {
          if ((data as any).success) {
            await useAuthStore.getState().refreshProfile();
            return {
              success: true,
              grantedTier: 'pro',
              message:
                (data as any).message ||
                `Code "${clean}" applied. Pro Studio features are now active on your account.`,
            };
          }
          if ((data as any).error) {
            return { success: false, message: String((data as any).error) };
          }
        }
      }
    } catch (err) {
      console.warn('[paymentService] Promo RPC error:', err);
    }
  }

  return {
    success: false,
    message: 'Invalid or expired code. Use WINTER20 during checkout for 10% off.',
  };
}

/**
 * Validates a checkout coupon code (e.g. WINTER20) against Polar via Edge Function.
 * Never trusts client-side math or assumes validity when offline/unavailable.
 */
export async function validatePolarCoupon(
  code: string
): Promise<PolarCouponValidationResult> {
  const clean = code.trim().toUpperCase();
  if (!clean) {
    return { valid: false, reason: 'EMPTY_CODE', error: 'Please enter a coupon code.' };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      valid: false,
      reason: 'OFFLINE',
      error: 'You are offline. Connect to the internet to validate your coupon.',
    };
  }

  if (!isSupabaseConfigured() || !supabase) {
    return {
      valid: false,
      reason: 'NOT_CONFIGURED',
      error: 'Cloud billing is not configured in this environment.',
    };
  }

  try {
    let {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      session = refreshed.session;
    }

    if (!session?.user || !session?.access_token) {
      return {
        valid: false,
        reason: 'UNAUTHENTICATED',
        error: 'Please sign in to apply a promotional code.',
      };
    }

    const { data, error } = await supabase.functions.invoke('validate-polar-coupon', {
      body: { code: clean },
    });

    if (error) {
      let detailedMessage = 'Unable to validate coupon right now. Please try again.';
      const errorWithContext = error as { context?: Response };
      if (errorWithContext.context && typeof errorWithContext.context.json === 'function') {
        try {
          const errorBody = (await errorWithContext.context.json()) as {
            error?: string;
            reason?: string;
          };
          if (errorBody?.error) detailedMessage = errorBody.error;
          return {
            valid: false,
            reason: errorBody?.reason,
            error: detailedMessage,
          };
        } catch {
          // Keep fallback error
        }
      }
      return { valid: false, reason: 'SERVICE_UNAVAILABLE', error: detailedMessage };
    }

    return data as PolarCouponValidationResult;
  } catch {
    return {
      valid: false,
      reason: 'NETWORK_ERROR',
      error: 'Could not reach coupon validation service. Please try again.',
    };
  }
}

/**
 * Initiates a Polar.sh checkout session via the `create-polar-checkout` Supabase Edge Function.
 */
export async function initiatePolarCheckout(
  planId: SubscriptionPlanId = 'lifetime',
  couponCode?: string
): Promise<GatewayCheckoutResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      success: false,
      status: 'error',
      code: 'OFFLINE',
      message: 'You are offline. Your local writing continues normally; connect to the internet to complete purchase.',
    };
  }

  if (!isSupabaseConfigured() || !supabase) {
    return {
      success: false,
      status: 'error',
      message: 'Cloud billing is not configured in this environment.',
    };
  }

  try {
    let {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      session = refreshed.session;
    }

    if (!session?.user || !session?.access_token) {
      return {
        success: false,
        status: 'error',
        code: 'UNAUTHENTICATED',
        message:
          'Your session expired. Please sign in again to continue to checkout.',
      };
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const successUrl = origin
      ? `${origin}/payment/status?checkout_id={CHECKOUT_ID}`
      : undefined;
    const returnUrl = origin
      ? `${origin}/payment/status?status=canceled`
      : undefined;

    const cleanCoupon = couponCode?.trim().toUpperCase() || undefined;

    const { data, error } = await supabase.functions.invoke('create-polar-checkout', {
      body: { planId, successUrl, returnUrl, couponCode: cleanCoupon },
    });

    if (error) {
      let detailedMessage = error.message || 'Could not start Polar checkout. Please try again.';
      let errorCode: string | undefined;
      const errorWithContext = error as { context?: Response };
      if (errorWithContext.context && typeof errorWithContext.context.json === 'function') {
        try {
          const errorBody = (await errorWithContext.context.json()) as {
            error?: unknown;
            message?: unknown;
            code?: string;
          };
          if (typeof errorBody?.code === 'string') {
            errorCode = errorBody.code;
          }
          const rawMessage = errorBody?.error ?? errorBody?.message;
          if (typeof rawMessage === 'string' && rawMessage.trim()) {
            detailedMessage = rawMessage;
          } else if (Array.isArray(rawMessage) && rawMessage.length > 0) {
            detailedMessage = rawMessage
              .map((item) =>
                typeof item === 'string'
                  ? item
                  : typeof (item as { msg?: unknown })?.msg === 'string'
                    ? (item as { msg: string }).msg
                    : JSON.stringify(item)
              )
              .join('; ');
          } else if (rawMessage && typeof rawMessage === 'object') {
            const msg = (rawMessage as { msg?: unknown; message?: unknown }).msg ??
              (rawMessage as { message?: unknown }).message;
            detailedMessage = typeof msg === 'string' ? msg : JSON.stringify(rawMessage);
          }
        } catch {
          // Keep the original error message if the response body is not JSON.
        }
      }

      return {
        success: false,
        status: 'error',
        code: errorCode,
        message: detailedMessage,
      };
    }

    if (data?.url && typeof data.url === 'string') {
      return {
        success: true,
        status: 'redirect',
        url: data.url,
        checkoutId: typeof data.checkoutId === 'string' ? data.checkoutId : undefined,
        reused: Boolean(data.reused),
        message: 'Redirecting to Polar checkout...',
      };
    }

    return {
      success: false,
      status: 'error',
      message: data?.error || 'Polar checkout did not return a checkout URL.',
    };
  } catch (err) {
    return {
      success: false,
      status: 'error',
      message: err instanceof Error ? err.message : 'Unexpected error starting checkout.',
    };
  }
}

export interface PolarReceipt {
  checkoutId: string;
  orderId: string | null;
  receiptNumber: string | null;
  invoiceNumber: string | null;
  planId: string;
  planName: string;
  subtotalAmountMinor: number;
  taxAmountMinor: number;
  totalAmountMinor: number;
  currency: string;
  paidAt: string;
  customerEmail: string;
  customerName: string;
  paymentMethod: string;
  environment: string;
}

export interface VerifyPolarCheckoutResult {
  verified: boolean;
  status: string;
  message?: string;
  receipt?: PolarReceipt;
}

/**
 * Verifies a Polar checkout session server-side via `verify-polar-checkout`,
 * updates profile + payment_orders if succeeded, and returns the official receipt.
 */
export async function verifyPolarCheckout(checkoutId: string): Promise<VerifyPolarCheckoutResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      verified: false,
      status: 'error',
      message: 'Cloud billing is not configured in this environment.',
    };
  }

  try {
    let {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      session = refreshed.session;
    }

    if (!session?.user || !session?.access_token) {
      return {
        verified: false,
        status: 'unauthenticated',
        message: 'Please sign in to verify your payment receipt.',
      };
    }

    const { data, error } = await supabase.functions.invoke('verify-polar-checkout', {
      body: { checkoutId },
    });

    if (error) {
      let detailedMessage = error.message || 'Could not verify payment.';
      const errorWithContext = error as { context?: Response };
      if (errorWithContext.context && typeof errorWithContext.context.json === 'function') {
        try {
          const errorBody = (await errorWithContext.context.json()) as {
            error?: unknown;
            message?: unknown;
          };
          const rawMessage = errorBody?.error ?? errorBody?.message;
          if (typeof rawMessage === 'string' && rawMessage.trim()) {
            detailedMessage = rawMessage;
          }
        } catch {
          // Keep original error message
        }
      }
      return {
        verified: false,
        status: 'error',
        message: detailedMessage,
      };
    }

    const rawReceipt = data?.receipt as Record<string, unknown> | undefined;
    const normalizedReceipt: PolarReceipt | undefined = rawReceipt
      ? (() => {
          const fallbackTotal =
            typeof rawReceipt.totalAmountMinor === 'number'
              ? rawReceipt.totalAmountMinor
              : typeof rawReceipt.amount === 'number'
              ? rawReceipt.amount
              : 0;
          const subtotalMinor =
            typeof rawReceipt.subtotalAmountMinor === 'number'
              ? rawReceipt.subtotalAmountMinor
              : fallbackTotal;
          const taxMinor =
            typeof rawReceipt.taxAmountMinor === 'number' ? rawReceipt.taxAmountMinor : 0;
          return {
            checkoutId: String(rawReceipt.checkoutId || checkoutId),
            orderId: rawReceipt.orderId ? String(rawReceipt.orderId) : null,
            receiptNumber: rawReceipt.receiptNumber
              ? String(rawReceipt.receiptNumber)
              : rawReceipt.orderId
              ? String(rawReceipt.orderId)
              : null,
            invoiceNumber: rawReceipt.invoiceNumber ? String(rawReceipt.invoiceNumber) : null,
            planId: String(rawReceipt.planId || 'lifetime'),
            planName: String(rawReceipt.planName || 'WriterMD Pro Lifetime'),
            subtotalAmountMinor: subtotalMinor,
            taxAmountMinor: taxMinor,
            totalAmountMinor: fallbackTotal,
            currency: String(rawReceipt.currency || 'INR').toUpperCase(),
            paidAt: String(rawReceipt.paidAt || new Date().toISOString()),
            customerEmail: String(rawReceipt.customerEmail || session.user.email || ''),
            customerName: String(rawReceipt.customerName || ''),
            paymentMethod: String(rawReceipt.paymentMethod || 'polar'),
            environment: String(rawReceipt.environment || 'production'),
          };
        })()
      : undefined;

    return {
      verified: Boolean(data?.verified || data?.proActive),
      status: typeof data?.status === 'string' ? data.status : 'unknown',
      message: typeof data?.message === 'string' ? data.message : undefined,
      receipt: normalizedReceipt,
    };
  } catch (err) {
    return {
      verified: false,
      status: 'error',
      message: err instanceof Error ? err.message : 'Unexpected error verifying checkout.',
    };
  }
}

/**
 * ─── FUTURE STRIPE ADAPTER (READY FOR ACTIVATION) ───
 * 1. Install '@stripe/stripe-js'
 * 2. Set VITE_STRIPE_PUBLISHABLE_KEY in .env
 * 3. Point to serverless /api/create-checkout-session creating a payment_orders row
 */
export async function initiateStripeCheckout(
  _planId: SubscriptionPlanId,
  _customerEmail?: string
): Promise<GatewayCheckoutResult> {
  return {
    success: false,
    status: 'staged',
    message: 'Stripe card checkout is staged for launch. Reserve above to lock in your rate today.',
  };
}

export interface BillingOrderSummary {
  polar_order_id: string;
  currency: string;
  subtotal_amount: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  refunded_amount: number;
  discount_code: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface BillingEntitlementSummary {
  id: string;
  plan: string;
  status: string;
  source: string;
  polar_order_id: string | null;
  granted_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  revocation_reason: string | null;
  last_verified_at: string | null;
}

export interface BillingStatusResult {
  isPro: boolean;
  entitlement: BillingEntitlementSummary | null;
  latestOrder: BillingOrderSummary | null;
  orders: BillingOrderSummary[];
  signedOfflineLicense: SignedOfflineLicense | null;
  error?: string;
}

export interface RestorePurchaseResult {
  restored: boolean;
  isPro: boolean;
  orderId?: string | null;
  message: string;
  error?: string;
}

/**
 * Fetches authoritative entitlement & order history from Supabase Edge Function
 * and refreshes (or revokes) the signed offline license cache in IndexedDB.
 */
export async function fetchBillingStatus(userId?: string): Promise<BillingStatusResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      isPro: false,
      entitlement: null,
      latestOrder: null,
      orders: [],
      signedOfflineLicense: null,
      error: 'Cloud billing service is not configured.',
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke('billing-status', {
      method: 'POST',
    });

    if (error) {
      return {
        isPro: false,
        entitlement: null,
        latestOrder: null,
        orders: [],
        signedOfflineLicense: null,
        error: error.message || 'Unable to fetch billing status.',
      };
    }

    const isPro = Boolean(data?.isPro);
    const signedOfflineLicense = (data?.signedOfflineLicense as SignedOfflineLicense | null) ?? null;

    if (isPro && signedOfflineLicense) {
      await saveOfflineLicense(signedOfflineLicense);
    } else if (!isPro && userId) {
      await clearOfflineLicense(userId);
    }

    return {
      isPro,
      entitlement: (data?.entitlement as BillingEntitlementSummary | null) ?? null,
      latestOrder: (data?.latestOrder as BillingOrderSummary | null) ?? null,
      orders: Array.isArray(data?.orders) ? (data.orders as BillingOrderSummary[]) : [],
      signedOfflineLicense,
    };
  } catch (err) {
    return {
      isPro: false,
      entitlement: null,
      latestOrder: null,
      orders: [],
      signedOfflineLicense: null,
      error: err instanceof Error ? err.message : 'Unexpected billing status error.',
    };
  }
}

/**
 * Restores a legitimate Polar lifetime purchase for the authenticated user.
 */
export async function restorePolarPurchase(userId?: string): Promise<RestorePurchaseResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      restored: false,
      isPro: false,
      message: 'You appear to be offline. Connect to the internet to restore your purchase.',
      error: 'offline',
    };
  }

  if (!isSupabaseConfigured() || !supabase) {
    return {
      restored: false,
      isPro: false,
      message: 'Cloud billing service is not configured.',
      error: 'not_configured',
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke('restore-polar-purchase', {
      method: 'POST',
    });

    if (error) {
      return {
        restored: false,
        isPro: false,
        message: error.message || 'Unable to restore purchase right now.',
        error: error.message,
      };
    }

    const isPro = Boolean(data?.isPro);
    const signedOfflineLicense = (data?.signedOfflineLicense as SignedOfflineLicense | null) ?? null;

    if (isPro && signedOfflineLicense) {
      await saveOfflineLicense(signedOfflineLicense);
    } else if (!isPro && userId) {
      await clearOfflineLicense(userId);
    }

    return {
      restored: Boolean(data?.restored),
      isPro,
      orderId: data?.orderId ?? null,
      message:
        typeof data?.message === 'string'
          ? data.message
          : isPro
          ? 'Your WriterMD Pro Lifetime license has been restored.'
          : 'No active WriterMD Pro Lifetime purchase was found for this account.',
    };
  } catch (err) {
    return {
      restored: false,
      isPro: false,
      message: err instanceof Error ? err.message : 'Unexpected error restoring purchase.',
      error: 'unexpected',
    };
  }
}

/**
 * Creates a Polar Customer Portal session URL for viewing receipts & billing details.
 */
export async function openPolarCustomerPortal(): Promise<{ url?: string; error?: string }> {
  if (!isSupabaseConfigured() || !supabase) {
    return { error: 'Cloud billing service is not configured.' };
  }

  try {
    const { data, error } = await supabase.functions.invoke('create-polar-portal', {
      method: 'POST',
    });

    if (error || !data?.url) {
      return {
        error: error?.message || data?.error || 'Unable to open customer billing portal.',
      };
    }

    return { url: data.url };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Unable to open customer billing portal.',
    };
  }
}

/**
 * ─── FUTURE RAZORPAY ADAPTER (READY FOR ACTIVATION) ───
 * 1. Load Razorpay checkout.js script
 * 2. Set VITE_RAZORPAY_KEY_ID in .env
 * 3. Create backend order via payment_orders and open Razorpay modal
 */
export async function initiateRazorpayCheckout(
  _planId: SubscriptionPlanId,
  _customerEmail?: string
): Promise<GatewayCheckoutResult> {
  return {
    success: false,
    status: 'staged',
    message: 'Razorpay UPI & card checkout is staged for launch. Reserve above to lock in your rate today.',
  };
}
