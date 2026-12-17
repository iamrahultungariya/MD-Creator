import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useBillingNotificationStore } from '../../services/billingNotificationService';

export const BillingNotificationBanner: React.FC = () => {
  const notification = useBillingNotificationStore((s) => s.activeNotification);
  const dismiss = useBillingNotificationStore((s) => s.dismiss);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      dismiss();
    }, 7000);
    return () => clearTimeout(timer);
  }, [notification, dismiss]);

  if (!notification) return null;

  const icon =
    notification.severity === 'success' ? (
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
    ) : notification.severity === 'warning' ? (
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
    ) : notification.severity === 'error' ? (
      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
    ) : (
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
    >
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">{notification.title}</p>
        <p className="mt-0.5 text-xs text-gray-600 dark:text-zinc-400">{notification.message}</p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
