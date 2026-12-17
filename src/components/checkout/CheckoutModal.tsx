import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useCheckoutModalStore } from '../../stores/useCheckoutModalStore';
import { useAuthStore, isUserPro } from '../../stores/useAuthStore';
import {
  SUBSCRIPTION_PLANS,
  initiatePolarCheckout,
  redeemPromoCode,
  getSavedEarlyBirdReservation,
  clearSavedEarlyBirdReservation,
  getWinterSaleStatus,
  fetchWinterSaleStatus,
  EarlyBirdReservation,
} from '../../services/paymentService';
import { redeemProCoupon, VALID_COUPON_CODES } from '../../services/couponService';
import { QuickAuthModal } from '../auth/QuickAuthModal';
import { sanitizeCouponCode } from '../../utils/disposableEmailBlocklist';

export const CheckoutModal: React.FC = () => {
  const { isOpen, closeCheckout, selectedPlanId } = useCheckoutModalStore();
  const { user } = useAuthStore();
  const [saleStatus, setSaleStatus] = useState(() => getWinterSaleStatus());

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showPromoInput, setShowPromoInput] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [savedReservation, setSavedReservation] = useState<EarlyBirdReservation | null>(null);
  const [reservationSuccess, setReservationSuccess] = useState<string | null>(null);
  const [promoSuccess, setPromoSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isProAlready = isUserPro(user);

  // Sync user email, check saved lifetime reservation, and reset transient state when dialog opens
  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setReservationSuccess(null);
    setPromoSuccess(null);
    setShowPromoInput(false);
    setPromoCode('');

    if (selectedPlanId === 'lifetime') {
      const existing = getSavedEarlyBirdReservation('lifetime');
      if (existing) {
        setSavedReservation(existing);
      } else {
        setSavedReservation(null);
      }
    } else {
      setSavedReservation(null);
    }

    fetchWinterSaleStatus().then(setSaleStatus);
  }, [isOpen, user?.email, selectedPlanId]);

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
  const priceDisplay = `$${saleStatus.activePriceUSD}`;
  const priceUnit = 'one-time';

  const handlePolarCheckout = async () => {
    setErrorMessage(null);
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await initiatePolarCheckout(currentPlan.id);
      if (res.success && res.url) {
        window.location.assign(res.url);
      } else {
        setErrorMessage(res.message);
      }
    } catch {
      setErrorMessage('Could not start checkout. Please verify your connection and retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (!user) {
        setErrorMessage('You must be signed in to your account to redeem this coupon.');
        setIsSubmitting(false);
        return;
      }

      const cleanCode = sanitizeCouponCode(promoCode);
      if (!cleanCode) {
        setErrorMessage('Please enter a coupon code.');
        setIsSubmitting(false);
        return;
      }

      if (VALID_COUPON_CODES.has(cleanCode)) {
        const res = await redeemProCoupon(cleanCode, selectedPlanId, user);
        if (res.success) {
          setPromoSuccess(res.message);
        } else {
          setErrorMessage(res.message);
        }
      } else {
        const res = await redeemPromoCode(cleanCode);
        if (res.success) {
          setPromoSuccess(res.message);
        } else {
          setErrorMessage(res.message);
        }
      }
    } catch {
      setErrorMessage('Failed to validate code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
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
                {currentPlan.name}
              </h2>
              {isProAlready && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              {currentPlan.tagline}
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
        <div className="px-6 py-5 space-y-5">
          {/* Plan Summary Row */}
          <div className="pb-5 border-b border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white tabular-nums">
                  {priceDisplay}
                </span>
                <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
                  {priceUnit}
                </span>
                {saleStatus.isWinterSaleActive && (
                  <span className="text-xs font-mono text-neutral-400 line-through ml-1 tabular-nums">
                    ${saleStatus.regularPriceUSD}
                  </span>
                )}
              </div>

              {saleStatus.isWinterSaleActive && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200/80 dark:border-brand-800/80 text-brand-700 dark:text-brand-300 text-[10px] font-mono font-semibold tabular-nums">
                  {saleStatus.seatsLeft} / {saleStatus.totalSeats} Winter Sale seats left
                </span>
              )}
            </div>

            <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              {currentPlan.intervalText}
            </div>

            <ul className="space-y-1 pt-1 text-xs text-neutral-600 dark:text-neutral-400">
              {currentPlan.features.slice(0, 3).map((feat, idx) => (
                <li key={idx} className="leading-snug">
                  · {feat}
                </li>
              ))}
            </ul>
          </div>

          {/* Inline Error Notice */}
          {errorMessage && (
            <div className="px-3 py-2.5 rounded-sm bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {errorMessage}
            </div>
          )}

          {/* Confirmation States */}
          {promoSuccess ? (
            <div className="py-3 space-y-3">
              <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                Lifetime License Activated
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {promoSuccess}
              </p>
              <button
                type="button"
                onClick={closeCheckout}
                className="w-full py-2.5 px-4 rounded-md bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Continue to Studio
              </button>
            </div>
          ) : savedReservation || reservationSuccess ? (
            <div className="py-3 space-y-3">
              <div className="text-sm font-semibold text-neutral-950 dark:text-white">
                Early-Bird Rate Locked
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {reservationSuccess ||
                  `Your reservation is locked for ${savedReservation?.email}. When live checkout opens, your activation link will be sent here.`}
              </p>
              <button
                type="button"
                onClick={closeCheckout}
                className="w-full py-2.5 px-4 rounded-md bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Done
              </button>
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearSavedEarlyBirdReservation('lifetime');
                    setSavedReservation(null);
                    setReservationSuccess(null);
                  }}
                  className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 underline transition-colors cursor-pointer"
                >
                  Use a different email
                </button>
              </div>
            </div>
          ) : !showPromoInput ? (
            /* Primary Polar Checkout Flow */
            <div className="space-y-4">
              {!user && (
                <div className="p-3 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Sign in first so your Lifetime license links directly to your WriterMD account.
                </div>
              )}

              <button
                type="button"
                onClick={handlePolarCheckout}
                disabled={isSubmitting || isProAlready}
                className="w-full py-2.5 px-4 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer active:translate-y-[1px] disabled:opacity-60"
              >
                {isProAlready
                  ? 'Lifetime License Active'
                  : isSubmitting
                  ? 'Opening Polar Checkout...'
                  : !user
                  ? `Sign In & Pay ($${saleStatus.activePriceUSD})`
                  : `Continue to Checkout ($${saleStatus.activePriceUSD})`}
              </button>

              <p className="text-[11px] text-center text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Processed via Polar.sh · 14-day no-questions-asked refund
              </p>

              {/* Only show coupon link if user is not already Pro */}
              {!isProAlready && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPromoInput(true);
                      setErrorMessage(null);
                    }}
                    className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    Have an invite or coupon code?
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Secondary Inline Promo Redemption (Mandatory Login + No pre-filled code + Sanitized) */
            <div className="space-y-4">
              {!user ? (
                <div className="py-2 space-y-3">
                  <div className="p-3.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 space-y-1.5">
                    <div className="text-xs font-semibold text-neutral-900 dark:text-white">
                      Sign-In Required
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Please sign in with your verified personal or work email to redeem promotional coupons.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    Sign In / Create Account
                  </button>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPromoInput(false);
                        setErrorMessage(null);
                      }}
                      className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                    >
                      Back to reservation
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRedeemPromo} className="space-y-4">
                  <div>
                    <label
                      htmlFor="checkout-promo-input"
                      className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                    >
                      Invite or coupon code
                    </label>
                    <input
                      id="checkout-promo-input"
                      type="text"
                      required
                      autoFocus
                      value={promoCode}
                      onChange={(e) => setPromoCode(sanitizeCouponCode(e.target.value))}
                      placeholder="Enter coupon code"
                      maxLength={32}
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full px-3.5 py-2.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-mono uppercase tracking-wider text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-brand-500 transition-colors"
                    />
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1.5 leading-relaxed">
                      Valid invite or launch codes apply directly to your account.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || !promoCode.trim()}
                    className="w-full py-2.5 px-4 rounded-md bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-950 font-semibold text-xs sm:text-sm transition-colors cursor-pointer active:translate-y-[1px] disabled:opacity-60"
                  >
                    {isSubmitting ? 'Validating...' : 'Apply Code'}
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPromoInput(false);
                        setErrorMessage(null);
                      }}
                      className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4 cursor-pointer transition-colors"
                    >
                      Back to reservation
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Quiet Gateway Footnote */}
          <p className="pt-3 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
            One-time payment via Polar.sh. Local writing and IndexedDB storage remain free forever.
          </p>
        </div>
      </dialog>

      {/* Embedded Quick Auth Modal for seamless sign-in */}
      <QuickAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
        }}
      />
    </>
  );
};
