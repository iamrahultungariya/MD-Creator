import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface AdminBillingOverview {
  summary: {
    lifetimePurchases: number;
    activeLicenses: number;
    revokedLicenses: number;
    paymentIssues: number;
    webhookFailures: number;
    duplicateUserIds: string[];
  };
  campaign: {
    code: string;
    maxRedemptions: number;
    usedRedemptions: number;
    remainingRedemptions: number;
    discountedGrossMinor: number;
    totalDiscountMinor: number;
  };
  revenue: {
    grossMinor: number;
    discountMinor: number;
    taxMinor: number;
    refundedMinor: number;
    netMinor: number;
  };
  orders: any[];
  entitlements: any[];
  webhooks: any[];
  refunds: any[];
  disputes: any[];
  auditLogs: any[];
}

async function invokeAdminBilling<T = any>(payload: Record<string, unknown>): Promise<T> {
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured');
  }
  const { data, error } = await supabase.functions.invoke('admin-billing', {
    method: 'POST',
    body: payload,
  });
  if (error) {
    throw new Error(error.message || 'Admin billing request failed');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data as T;
}

export async function fetchAdminBillingOverview(): Promise<AdminBillingOverview> {
  return await invokeAdminBilling<AdminBillingOverview>({ action: 'overview' });
}

export async function adminReconcileOrder(polarOrderId: string, reason?: string) {
  return await invokeAdminBilling({ action: 'reconcile', polarOrderId, reason });
}

export async function adminInitiateRefund(
  polarOrderId: string,
  reason: string,
  amountMinor?: number
) {
  return await invokeAdminBilling({ action: 'refund', polarOrderId, reason, amountMinor });
}

export async function adminUpdateLicense(params: {
  userId: string;
  entitlementId?: string | null;
  status: 'active' | 'suspended' | 'revoked';
  reason: string;
}) {
  return await invokeAdminBilling({
    action: 'update_license',
    ...params,
  });
}

export async function adminRetryWebhook(webhookId: string) {
  return await invokeAdminBilling({ action: 'retry_webhook', webhookId });
}

export function exportBillingOrdersCsv(orders: any[]): string {
  const headers = [
    'polar_order_id',
    'user_id',
    'polar_customer_id',
    'status',
    'currency',
    'subtotal_minor',
    'discount_minor',
    'tax_minor',
    'total_minor',
    'refunded_minor',
    'discount_code',
    'paid_at',
    'created_at',
  ];
  const escape = (val: unknown) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = orders.map((o) => headers.map((h) => escape(o[h])).join(','));
  return [headers.join(','), ...rows].join('\n');
}
