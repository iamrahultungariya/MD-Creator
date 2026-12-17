import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { useAuthStore, isUserPro } from '../../stores/useAuthStore';
import { useCheckoutModalStore } from '../../stores/useCheckoutModalStore';
import {
  CLOUD_SYNC_FAIR_USE_GB,
  fetchBillingStatus,
  openPolarCustomerPortal,
  restorePolarPurchase,
  type BillingStatusResult,
} from '../../services/paymentService';
import { notifyBillingEvent } from '../../services/billingNotificationService';

interface AccountBillingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatMinorAmount(amountMinor: number, currency: string): string {
  const major = amountMinor / 100;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency || 'INR'} ${major.toFixed(2)}`;
  }
}

export const AccountBillingModal: React.FC<AccountBillingModalProps> = ({ isOpen, onClose }) => {
  const { user, refreshProfile } = useAuthStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isLifetime = isUserPro(user);

  const [billingStatus, setBillingStatus] = useState<BillingStatusResult | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !user?.id) return;
    let cancelled = false;
    setLoadingStatus(true);
    setFeedback(null);

    fetchBillingStatus(user.id)
      .then((res) => {
        if (!cancelled) {
          setBillingStatus(res);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, user?.id]);

  const handleRestorePurchase = async () => {
    if (!user?.id || restoring) return;
    setRestoring(true);
    setFeedback(null);

    try {
      const res = await restorePolarPurchase(user.id);
      if (res.isPro) {
        await refreshProfile();
        const latest = await fetchBillingStatus(user.id);
        setBillingStatus(latest);
        setFeedback({ type: 'success', text: res.message });
        notifyBillingEvent('purchase_restored');
      } else if (res.error) {
        setFeedback({ type: 'error', text: res.message });
      } else {
        setFeedback({ type: 'info', text: res.message });
      }
    } finally {
      setRestoring(false);
    }
  };

  const handleOpenPortal = async () => {
    if (openingPortal) return;
    setOpeningPortal(true);
    setFeedback(null);
    try {
      const res = await openPolarCustomerPortal();
      if (res.url) {
        window.open(res.url, '_blank', 'noopener,noreferrer');
      } else {
        setFeedback({ type: 'error', text: res.error || 'Unable to open billing portal.' });
      }
    } finally {
      setOpeningPortal(false);
    }
  };

  const latestOrder = billingStatus?.latestOrder ?? null;
  const entitlement = billingStatus?.entitlement ?? null;
  const effectiveActive = isLifetime || Boolean(billingStatus?.isPro);
  const purchaseDateStr = latestOrder?.paid_at || entitlement?.granted_at || null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-full max-w-md rounded-xl border border-gray-200 bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold">Billing &amp; Plan</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            Manage your WriterMD lifetime license and receipts
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-6">
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-zinc-400">
                Current Plan
              </p>
              <p className="mt-1 text-base font-semibold">
                {effectiveActive ? 'WriterMD Pro — Lifetime' : 'Free Plan'}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                effectiveActive
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : entitlement?.status === 'under_review'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-gray-200 text-gray-700 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              {effectiveActive
                ? 'Active'
                : entitlement?.status === 'under_review'
                ? 'Under Review'
                : entitlement?.status === 'revoked'
                ? 'Revoked'
                : 'Free'}
            </span>
          </div>

          <p className="mt-2 text-xs text-gray-600 dark:text-zinc-400">
            {effectiveActive
              ? `Lifetime access unlocked with ${CLOUD_SYNC_FAIR_USE_GB} GB cloud sync fair-use storage and no recurring renewals.`
              : 'Unlimited local Markdown documents, live split preview, and local storage.'}
          </p>

          {effectiveActive && (
            <dl className="mt-4 space-y-1.5 border-t border-gray-200 pt-3 text-xs dark:border-zinc-800">
              <div className="flex justify-between">
                <dt className="text-gray-500 dark:text-zinc-400">Billing type</dt>
                <dd className="font-medium">One-time purchase</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500 dark:text-zinc-400">License expiration</dt>
                <dd className="font-medium">None (Lifetime)</dd>
              </div>
              {purchaseDateStr && (
                <div className="flex justify-between">
                  <dt className="text-gray-500 dark:text-zinc-400">Purchase date</dt>
                  <dd className="font-medium">
                    {new Date(purchaseDateStr).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </dd>
                </div>
              )}
              {latestOrder && (
                <div className="flex justify-between">
                  <dt className="text-gray-500 dark:text-zinc-400">Amount paid</dt>
                  <dd className="font-medium">
                    {formatMinorAmount(latestOrder.total_amount, latestOrder.currency)}
                  </dd>
                </div>
              )}
              {latestOrder?.discount_code && (
                <div className="flex justify-between">
                  <dt className="text-gray-500 dark:text-zinc-400">Discount applied</dt>
                  <dd className="font-mono font-medium">{latestOrder.discount_code}</dd>
                </div>
              )}
            </dl>
          )}
        </div>

        {loadingStatus && (
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            Syncing latest billing status...
          </p>
        )}

        {feedback && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                : feedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                : 'border-gray-200 bg-gray-50 text-gray-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="space-y-2">
          {user && (
            <button
              type="button"
              onClick={handleRestorePurchase}
              disabled={restoring}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-800 transition hover:bg-gray-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${restoring ? 'animate-spin' : ''}`} />
              {restoring ? 'Checking Polar orders...' : 'Restore Purchase'}
            </button>
          )}

          {effectiveActive && user && (
            <button
              type="button"
              onClick={handleOpenPortal}
              disabled={openingPortal}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-800 transition hover:bg-gray-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {openingPortal ? 'Opening Polar Portal...' : 'View Purchase Receipts & Portal'}
            </button>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 p-4 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-zinc-200">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Billing Support</span>
          </div>
          <p className="mt-1 text-xs text-gray-600 dark:text-zinc-400">
            For duplicate-charge refunds, receipt copies, or account recovery, email{' '}
            <a
              href="mailto:writermdapp@gmail.com?subject=WriterMD%20Billing%20Support"
              className="font-medium underline"
            >
              writermdapp@gmail.com
            </a>
            . Your local documents always remain yours.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Close
          </button>
          {!effectiveActive && (
            <button
              type="button"
              onClick={() => {
                onClose();
                useCheckoutModalStore.getState().openCheckout('lifetime');
              }}
              className="rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Upgrade to Lifetime Pro
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
};
