import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useAuthStore, isUserPro } from '../../stores/useAuthStore';
import { useCheckoutModalStore } from '../../stores/useCheckoutModalStore';
import {
  CLOUD_SYNC_FAIR_USE_GB,
  getSavedEarlyBirdReservation,
  getWinterSaleStatus,
} from '../../services/paymentService';

interface AccountBillingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountBillingModal: React.FC<AccountBillingModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuthStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isLifetime = isUserPro(user);
  const saleStatus = getWinterSaleStatus();
  const savedReservation = getSavedEarlyBirdReservation('lifetime');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const purchaseDateDisplay = savedReservation?.timestamp
    ? new Date(savedReservation.timestamp).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : isLifetime
    ? 'Active Lifetime License'
    : '— (Free tier)';

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as any)}
      aria-labelledby="account-billing-title"
      onClose={onClose}
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-0 text-neutral-900 dark:text-neutral-100 shadow-2xl font-sans"
    >
      <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
        <div>
          <h2 id="account-billing-title" className="text-sm font-semibold text-neutral-950 dark:text-white">
            Plan &amp; Billing
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {user?.email || 'Local workspace account'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close billing modal"
          className="p-1.5 rounded-sm text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-6 py-5 space-y-4 text-xs">
        <div className="rounded-md border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-neutral-500 dark:text-neutral-400">Current Plan</span>
            <span className="font-semibold text-neutral-950 dark:text-white">
              {isLifetime ? 'Lifetime License' : 'Free ($0 forever)'}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-neutral-500 dark:text-neutral-400">Purchase Date</span>
            <span className="font-mono text-neutral-800 dark:text-neutral-200">
              {purchaseDateDisplay}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-neutral-500 dark:text-neutral-400">License Scope</span>
            <span className="font-medium text-neutral-800 dark:text-neutral-200">
              {isLifetime ? 'All v3.x releases (BYOK AI)' : 'Local core (Unlimited IndexedDB)'}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-neutral-500 dark:text-neutral-400">Cloud Sync Cap</span>
            <span className="font-mono text-neutral-800 dark:text-neutral-200">
              {isLifetime ? `${CLOUD_SYNC_FAIR_USE_GB} GB fair-use` : 'Local only'}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-1.5">
          <div className="font-semibold text-neutral-900 dark:text-white">
            Cancel &amp; Refund Terms
          </div>
          <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
            WriterMD has no recurring subscription to cancel. Lifetime purchases include a 14-day no-questions-asked refund — email{' '}
            <a
              href="mailto:tungariyarahul08@gmail.com?subject=WriterMD%20Refund%20Request"
              className="font-mono text-neutral-900 dark:text-neutral-100 underline underline-offset-4"
            >
              tungariyarahul08@gmail.com
            </a>{' '}
            within 14 days of purchase.
          </p>
        </div>

        {!isLifetime && (
          <button
            type="button"
            onClick={() => {
              onClose();
              useCheckoutModalStore.getState().openCheckout('lifetime');
            }}
            className="w-full py-2.5 px-4 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Upgrade to Lifetime (${saleStatus.activePriceUSD})
          </button>
        )}
      </div>
    </dialog>
  );
};
