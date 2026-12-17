import { create } from 'zustand';

export type BillingNotificationType =
  | 'payment_succeeded'
  | 'pro_activated'
  | 'payment_pending'
  | 'payment_failed'
  | 'checkout_canceled'
  | 'refund_requested'
  | 'refund_completed'
  | 'license_revoked'
  | 'purchase_restored'
  | 'dispute_opened';

export interface BillingNotification {
  id: string;
  type: BillingNotificationType;
  title: string;
  message: string;
  severity: 'success' | 'info' | 'warning' | 'error';
  createdAt: number;
}

interface BillingNotificationState {
  activeNotification: BillingNotification | null;
  notify: (
    type: BillingNotificationType,
    overrides?: { title?: string; message?: string }
  ) => void;
  dismiss: () => void;
}

const DEFAULT_TEMPLATES: Record<
  BillingNotificationType,
  { title: string; message: string; severity: BillingNotification['severity'] }
> = {
  payment_succeeded: {
    title: 'Payment Confirmed',
    message: 'Your one-time payment was confirmed by Polar.',
    severity: 'success',
  },
  pro_activated: {
    title: 'WriterMD Pro Lifetime Activated',
    message: 'Your lifetime Pro license is now active across your account.',
    severity: 'success',
  },
  payment_pending: {
    title: 'Verifying Your Payment',
    message: 'Your payment is being confirmed. Please do not start another purchase.',
    severity: 'info',
  },
  payment_failed: {
    title: 'Payment Not Completed',
    message: 'Your payment could not be completed. No lifetime license was charged.',
    severity: 'error',
  },
  checkout_canceled: {
    title: 'Checkout Canceled',
    message: 'Your account and local documents remain untouched.',
    severity: 'info',
  },
  refund_requested: {
    title: 'Refund Requested',
    message: 'Your refund request is being processed.',
    severity: 'info',
  },
  refund_completed: {
    title: 'Refund Completed',
    message: 'Your refund has been completed. Local documents remain preserved.',
    severity: 'info',
  },
  license_revoked: {
    title: 'Pro License Revoked',
    message: 'Pro features have been restricted. Your local documents remain safe.',
    severity: 'warning',
  },
  purchase_restored: {
    title: 'Purchase Restored',
    message: 'Your WriterMD Pro Lifetime license has been restored on this device.',
    severity: 'success',
  },
  dispute_opened: {
    title: 'Payment Under Review',
    message: 'A payment dispute is currently under review. Contact billing support if needed.',
    severity: 'warning',
  },
};

export const useBillingNotificationStore = create<BillingNotificationState>((set) => ({
  activeNotification: null,
  notify: (type, overrides) => {
    const template = DEFAULT_TEMPLATES[type];
    set({
      activeNotification: {
        id: `${type}-${Date.now()}`,
        type,
        title: overrides?.title ?? template.title,
        message: overrides?.message ?? template.message,
        severity: template.severity,
        createdAt: Date.now(),
      },
    });
  },
  dismiss: () => set({ activeNotification: null }),
}));

export function notifyBillingEvent(
  type: BillingNotificationType,
  overrides?: { title?: string; message?: string }
) {
  useBillingNotificationStore.getState().notify(type, overrides);
}
