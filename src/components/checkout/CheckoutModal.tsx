import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useCheckoutModalStore } from '../../stores/useCheckoutModalStore';
import { useAuthStore, isUserPro } from '../../stores/useAuthStore';
import {
  SUBSCRIPTION_PLANS,
  LIFETIME_PRICE_INR,
  initiatePolarCheckout,
  validatePolarCoupon,
  PolarCouponValidationResult,
} from '../../services/paymentService';
import { sanitizeCouponCode } from '../../utils/disposableEmailBlocklist';

function formatInrFromMinor(minorAmount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minorAmount / 100);
}

export const CheckoutModal: React.FC = () => {
  const navigate = useNavigate();
  const { isOpen, closeCheckout, selectedPlanId } = useCheckoutModalStore();
  const { user } = useAuthStore();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<PolarCouponValidationResult | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isProAlready = isUserPro(user);
  const baseMinor = LIFETIME_PRICE_INR * 100;
  const discountMinor = appliedCoupon?.valid ? appliedCoupon.discountMinor ?? 0 : 0;
  const subtotalMinor = appliedCoupon?.valid ? appliedCoupon.totalMinor ?? baseMinor : baseMinor;

  // Reset transient state when dialog opens
  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setAppliedCoupon(null);
    setShowPromoInput(false);
    setPromoCode('');
    setIsValidatingCoupon(false);
    setIsSubmitting(false);
  }, [isOpen, user?.id, selectedPlanId]);

  // Sync native <dialog> showModal() / close() with Zustand store
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Safari fallback for light-dismiss when closedby="any" is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (isOpen) {
      closeCheckout();
    }
  };

  const currentPlan = SUBSCRIPTION_PLANS[selectedPlanId] || SUBSCRIPTION_PLANS.lifetime;

  const redirectToAuthWithIntent = () => {
    try {
      sessionStorage.setItem('writermd_pending_checkout', 'lifetime');
    } catch {
      // Ignore storage failures
    }
    closeCheckout();
    navigate('/auth?redirect=/pricing?checkout=lifetime');
  };

  const applyCouponCode = async (rawCode: string) => {
    if (isProAlready || isValidatingCoupon || isSubmitting) return;
    setErrorMessage(null);

    if (!user) {
      redirectToAuthWithIntent();
      return;
    }

    const cleanCode = sanitizeCouponCode(rawCode);
    if (!cleanCode) {
      setErrorMessage('Please enter a promotional code.');
      return;
    }

    setPromoCode(cleanCode);
    setIsValidatingCoupon(true);
    try {
      const res = await validatePolarCoupon(cleanCode);
      if (res.valid) {
        setAppliedCoupon(res);
        setPromoCode(res.code || cleanCode);
        setShowPromoInput(false);
      } else {
        setAppliedCoupon(null);
        setErrorMessage(res.error || 'Invalid or unavailable promotional code.');
      }
    } catch {
      setAppliedCoupon(null);
      setErrorMessage('Could not validate coupon right now. Please try again.');
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyCouponCode(promoCode);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setPromoCode('');
    setErrorMessage(null);
  };

  const handlePolarCheckout = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);

    if (isProAlready) {
      setErrorMessage('You already own WriterMD Pro.');
      return;
    }

    if (!user) {
      redirectToAuthWithIntent();
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setErrorMessage(
        'You appear to be offline. Your local writing continues normally; connect to the internet to complete purchase.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      // PRE-11: Flush any pending local editor saves before leaving the page
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('writermd:flush-unsaved'));
      }

      const activeCouponCode = appliedCoupon?.valid ? appliedCoupon.code : undefined;
      const res = await initiatePolarCheckout(currentPlan.id, activeCouponCode);

      if (res.success && res.url) {
        try {
          sessionStorage.removeItem('writermd_pending_checkout');
        } catch {}
        window.location.assign(res.url);
        return;
      }

      if (res.code === 'UNAUTHENTICATED') {
        redirectToAuthWithIntent();
        return;
      }

      // CPN-21: Never silently charge full price if coupon became unavailable
      if (res.code === 'COUPON_UNAVAILABLE' || res.code === 'COUPON_NOT_APPLICABLE') {
        setAppliedCoupon(null);
        setErrorMessage(
          res.message ||
            'Your coupon is no longer available. Please review the updated total before continuing.'
        );
        return;
      }

      setErrorMessage(res.message);
    } catch {
      setErrorMessage('Could not start checkout. Please verify your connection and retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as any)}
      aria-labelledby="checkout-dialog-title"
      onClose={handleDialogClose}
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-0 text-neutral-900 dark:text-neutral-100 shadow-2xl font-sans"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2
              id="checkout-dialog-title"
              className="text-sm font-semibold tracking-tight text-neutral-950 dark:text-white"
            >
              Upgrade to WriterMD Pro
            </h2>
            {isProAlready && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                Active
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Lifetime access. No recurring payments.
          </p>
        </div>

        <button
          type="button"
          onClick={closeCheckout}
          aria-label="Close checkout"
          className="p-1.5 rounded-sm text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="px-6 py-5 space-y-4">
        {/* Guarantee Points */}
        <ul className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400">
          <li>· One-time payment · Lifetime Pro license</li>
          <li>· Access on supported devices · No automatic renewals</li>
          <li>· Your existing documents stay yours</li>
        </ul>

        {/* Promotional Code Section */}
        {!isProAlready && (
          <div className="pt-1">
            {appliedCoupon?.valid ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-md border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs">
                <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                  {appliedCoupon.code} ({appliedCoupon.discountPercent ?? 10}% off applied)
                </span>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  disabled={isSubmitting}
                  className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/30">
                  <div className="text-[11px] text-brand-800 dark:text-brand-200">
                    <span className="font-semibold">Launch Offer:</span> 10% off with{' '}
                    <span className="font-mono font-bold">WINTER20</span>
                  </div>
                  <button
                    type="button"
                    disabled={isValidatingCoupon || isSubmitting}
                    onClick={() => applyCouponCode('WINTER20')}
                    className="px-2.5 py-1 rounded bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isValidatingCoupon ? 'Applying...' : 'Apply 1-Click'}
                  </button>
                </div>

                {showPromoInput ? (
                  <form onSubmit={handleApplyCoupon} className="flex items-center gap-2">
                    <input
                      id="checkout-promo-input"
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(sanitizeCouponCode(e.target.value))}
                      placeholder="Enter promo code"
                      maxLength={32}
                      autoComplete="off"
                      spellCheck={false}
                      autoFocus
                      className="flex-1 px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-mono uppercase tracking-wider text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-brand-500"
                    />
                    <button
                      type="submit"
                      disabled={isValidatingCoupon || !promoCode.trim()}
                      className="px-3.5 py-2 rounded-md bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {isValidatingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPromoInput(true);
                      setErrorMessage(null);
                    }}
                    className="text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    Have another promotional code?
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Authoritative Price Summary */}
        <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/50 p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-neutral-600 dark:text-neutral-400">WriterMD Pro Lifetime</span>
            <span className="font-mono font-medium text-neutral-900 dark:text-neutral-100 tabular-nums">
              {formatInrFromMinor(baseMinor)}
            </span>
          </div>

          {discountMinor > 0 && appliedCoupon?.code && (
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
              <span>
                Discount ({appliedCoupon.code} · {appliedCoupon.discountPercent ?? 10}%)
              </span>
              <span className="font-mono font-medium tabular-nums">
                -{formatInrFromMinor(discountMinor)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800 text-sm font-semibold">
            <span className="text-neutral-950 dark:text-white">Subtotal</span>
            <span className="font-mono text-neutral-950 dark:text-white tabular-nums">
              {formatInrFromMinor(subtotalMinor)}
            </span>
          </div>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 pt-0.5">
            Applicable taxes will be shown at checkout.
          </p>
        </div>

        {/* Inline Error Notice */}
        {errorMessage && (
          <div className="px-3 py-2.5 rounded-sm bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        {/* Guest Notice */}
        {!user && !isProAlready && (
          <div className="p-3 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Sign in first so your Lifetime license links permanently to your WriterMD account.
          </div>
        )}

        {/* Primary CTA */}
        {isProAlready ? (
          <div className="space-y-2">
            <div className="px-3 py-2.5 rounded-md border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-medium text-emerald-800 dark:text-emerald-300 text-center">
              You already own WriterMD Pro
            </div>
            <button
              type="button"
              onClick={closeCheckout}
              className="w-full py-2.5 px-4 rounded-md bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 font-semibold text-xs cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handlePolarCheckout}
            disabled={isSubmitting || isValidatingCoupon}
            className="w-full py-2.5 px-4 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer active:translate-y-[1px] disabled:opacity-60"
          >
            {isSubmitting
              ? 'Preparing secure checkout...'
              : !user
              ? 'Sign in & continue to checkout'
              : 'Continue to secure checkout'}
          </button>
        )}

        <p className="pt-2 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-center text-neutral-500 dark:text-neutral-400">
          Secure payments powered by Polar · Local writing remains free forever
        </p>
      </div>
    </dialog>
  );
};
