import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  adminInitiateRefund,
  adminReconcileOrder,
  adminRetryWebhook,
  adminUpdateLicense,
  exportBillingOrdersCsv,
  fetchAdminBillingOverview,
  type AdminBillingOverview,
} from '../../services/adminBillingService';

interface AdminBillingTabProps {
  onToast?: (message: string) => void;
}

function formatInrMinor(minor: number, currency = 'INR'): string {
  const major = (Number(minor) || 0) / 100;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

export const AdminBillingTab: React.FC<AdminBillingTabProps> = ({ onToast }) => {
  const [data, setData] = useState<AdminBillingOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminBillingOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin billing data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredOrders = useMemo(() => {
    if (!data?.orders) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.orders;
    return data.orders.filter((o: any) =>
      [o.polar_order_id, o.user_id, o.polar_customer_id, o.discount_code, o.status]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [data?.orders, searchQuery]);

  const handleReconcile = async (polarOrderId: string) => {
    setBusyActionId(`reconcile:${polarOrderId}`);
    try {
      const res = await adminReconcileOrder(polarOrderId, 'Manual reconciliation from Admin UI');
      onToast?.(`Order ${polarOrderId} reconciled (${res.status})`);
      await loadData();
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Reconciliation failed');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleRefund = async (polarOrderId: string) => {
    const reason = window.prompt(
      `Enter explicit refund reason for order ${polarOrderId} (will be logged in audit trail):`
    );
    if (!reason || !reason.trim()) return;
    if (!window.confirm(`Confirm Polar refund for ${polarOrderId}?`)) return;

    setBusyActionId(`refund:${polarOrderId}`);
    try {
      await adminInitiateRefund(polarOrderId, reason.trim());
      onToast?.(`Refund initiated for ${polarOrderId}`);
      await loadData();
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleLicenseAction = async (
    ent: any,
    status: 'active' | 'suspended' | 'revoked'
  ) => {
    const reason = window.prompt(
      `Enter explicit audit reason to mark license ${status.toUpperCase()} for user ${ent.user_id}:`
    );
    if (!reason || !reason.trim()) return;
    if (!window.confirm(`Confirm changing license status to ${status}?`)) return;

    setBusyActionId(`lic:${ent.id}`);
    try {
      await adminUpdateLicense({
        userId: ent.user_id,
        entitlementId: ent.id,
        status,
        reason: reason.trim(),
      });
      onToast?.(`License updated to ${status}`);
      await loadData();
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'License update failed');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleRetryWebhook = async (webhookId: string) => {
    setBusyActionId(`wh:${webhookId}`);
    try {
      await adminRetryWebhook(webhookId);
      onToast?.(`Webhook ${webhookId} marked processed`);
      await loadData();
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Webhook retry failed');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleExportCsv = () => {
    if (!filteredOrders.length) return;
    const csv = exportBillingOrdersCsv(filteredOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `writermd-billing-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-8 text-center text-xs text-neutral-400">
        Loading billing overview...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-6 text-xs text-red-300">
        <p className="font-semibold">Unable to load Billing Administration</p>
        <p className="mt-1 text-red-400">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-3 rounded-md border border-red-800 bg-red-950 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-900/50"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-neutral-100">Billing &amp; Lifetime Licenses</h1>
          <p className="text-xs text-neutral-400">
            Polar one-time orders, WINTER20 campaign telemetry, webhook recovery, and audited license actions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!filteredOrders.length}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Duplicate Payment Warning */}
      {data.summary.duplicateUserIds.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-800/70 bg-amber-950/30 p-4 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">
              Duplicate paid lifetime orders detected ({data.summary.duplicateUserIds.length} account
              {data.summary.duplicateUserIds.length === 1 ? '' : 's'})
            </p>
            <p className="mt-1 text-amber-300/80">
              Refund only the accidental duplicate order below; preserve the user&apos;s original lifetime entitlement.
              Users: {data.summary.duplicateUserIds.join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Lifetime Purchases</p>
          <p className="mt-1.5 text-2xl font-bold text-neutral-100">{data.summary.lifetimePurchases}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Active Licenses</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-400">{data.summary.activeLicenses}</p>
          <p className="mt-0.5 text-[11px] text-neutral-500">{data.summary.revokedLicenses} revoked</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Payment Issues</p>
          <p className="mt-1.5 text-2xl font-bold text-amber-400">{data.summary.paymentIssues}</p>
          <p className="mt-0.5 text-[11px] text-neutral-500">Disputes &amp; duplicate orders</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Webhook Failures</p>
          <p className="mt-1.5 text-2xl font-bold text-neutral-100">{data.summary.webhookFailures}</p>
        </div>
      </div>

      {/* WINTER20 & Revenue Breakdown */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-100">WINTER20 Campaign</h2>
            <span className="rounded-full border border-neutral-700 bg-neutral-800 px-2 py-0.5 font-mono text-xs text-neutral-200">
              {data.campaign.usedRedemptions} / {data.campaign.maxRedemptions}
            </span>
          </div>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-neutral-400">Remaining coupons</dt>
              <dd className="font-medium text-neutral-100">{data.campaign.remainingRedemptions}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-400">Discounted gross sales</dt>
              <dd className="font-medium text-neutral-100">
                {formatInrMinor(data.campaign.discountedGrossMinor)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-400">Total discounts given</dt>
              <dd className="font-medium text-neutral-100">
                {formatInrMinor(data.campaign.totalDiscountMinor)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <h2 className="text-sm font-semibold text-neutral-100">Revenue Breakdown</h2>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-neutral-400">Gross subtotal</dt>
              <dd className="font-medium text-neutral-100">{formatInrMinor(data.revenue.grossMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-400">Discounts</dt>
              <dd className="font-medium text-amber-300">-{formatInrMinor(data.revenue.discountMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-400">Taxes collected</dt>
              <dd className="font-medium text-neutral-100">{formatInrMinor(data.revenue.taxMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-400">Refunds</dt>
              <dd className="font-medium text-red-300">-{formatInrMinor(data.revenue.refundedMinor)}</dd>
            </div>
            <div className="flex justify-between border-t border-neutral-800 pt-2">
              <dt className="font-semibold text-neutral-200">Net before Polar fees</dt>
              <dd className="font-bold text-emerald-400">{formatInrMinor(data.revenue.netMinor)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-neutral-100">Orders ({filteredOrders.length})</h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-neutral-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order ID, user ID, customer ID..."
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 py-1.5 pl-8 pr-3 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-800 text-neutral-400">
              <tr>
                <th className="py-2 pr-4 font-medium">Order ID</th>
                <th className="py-2 pr-4 font-medium">User ID</th>
                <th className="py-2 pr-4 font-medium">Total</th>
                <th className="py-2 pr-4 font-medium">Coupon</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/70">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-neutral-500">
                    No billing orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.slice(0, 50).map((o: any) => (
                  <tr key={o.id} className="hover:bg-neutral-800/30">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-neutral-200">{o.polar_order_id}</td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-neutral-400">{o.user_id}</td>
                    <td className="py-2.5 pr-4 text-neutral-100">
                      {formatInrMinor(o.total_amount, o.currency)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-neutral-300">
                      {o.discount_code || '—'}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded bg-neutral-800 px-2 py-0.5 text-[11px] font-medium text-neutral-200">
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReconcile(o.polar_order_id)}
                          disabled={busyActionId === `reconcile:${o.polar_order_id}`}
                          className="rounded border border-neutral-700 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-800 disabled:opacity-50"
                        >
                          Reconcile
                        </button>
                        {o.status === 'paid' && (
                          <button
                            type="button"
                            onClick={() => handleRefund(o.polar_order_id)}
                            disabled={busyActionId === `refund:${o.polar_order_id}`}
                            className="rounded border border-red-800/70 px-2 py-1 text-[11px] text-red-300 hover:bg-red-950/50 disabled:opacity-50"
                          >
                            Refund
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Entitlements Management */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
        <h2 className="text-sm font-semibold text-neutral-100">
          Lifetime Entitlements ({data.entitlements.length})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-800 text-neutral-400">
              <tr>
                <th className="py-2 pr-4 font-medium">User ID</th>
                <th className="py-2 pr-4 font-medium">Order ID</th>
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Audited Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/70">
              {data.entitlements.slice(0, 50).map((ent: any) => (
                <tr key={ent.id}>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-neutral-300">{ent.user_id}</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-neutral-400">
                    {ent.polar_order_id || '—'}
                  </td>
                  <td className="py-2.5 pr-4 text-neutral-300">{ent.source}</td>
                  <td className="py-2.5 pr-4">
                    <span className="rounded bg-neutral-800 px-2 py-0.5 text-[11px] font-medium text-neutral-200">
                      {ent.status}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {ent.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => handleLicenseAction(ent, 'active')}
                          disabled={busyActionId === `lic:${ent.id}`}
                          className="inline-flex items-center gap-1 rounded border border-emerald-800/70 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-950/50"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          Activate
                        </button>
                      )}
                      {ent.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleLicenseAction(ent, 'suspended')}
                            disabled={busyActionId === `lic:${ent.id}`}
                            className="inline-flex items-center gap-1 rounded border border-amber-800/70 px-2 py-1 text-[11px] text-amber-300 hover:bg-amber-950/50"
                          >
                            <ShieldAlert className="h-3 w-3" />
                            Suspend
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLicenseAction(ent, 'revoked')}
                            disabled={busyActionId === `lic:${ent.id}`}
                            className="rounded border border-red-800/70 px-2 py-1 text-[11px] text-red-300 hover:bg-red-950/50"
                          >
                            Revoke
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Failed & Recent Webhooks + Audit Logs */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <h2 className="text-sm font-semibold text-neutral-100">Webhook Events</h2>
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto text-xs">
            {data.webhooks.length === 0 ? (
              <p className="text-neutral-500">No webhook events recorded yet.</p>
            ) : (
              data.webhooks.slice(0, 30).map((w: any) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] text-neutral-200">
                      {w.event_type} · {w.status}
                    </p>
                    {w.error_message && (
                      <p className="truncate text-[11px] text-red-400">{w.error_message}</p>
                    )}
                  </div>
                  {w.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => handleRetryWebhook(w.id)}
                      disabled={busyActionId === `wh:${w.id}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-neutral-700 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-800"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
          <h2 className="text-sm font-semibold text-neutral-100">Audit Trail</h2>
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto text-xs">
            {data.auditLogs.length === 0 ? (
              <p className="text-neutral-500">No billing audit entries recorded yet.</p>
            ) : (
              data.auditLogs.slice(0, 30).map((log: any) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-neutral-800 bg-neutral-950/60 px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-neutral-200">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-neutral-500">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  {log.reason && <p className="mt-0.5 text-[11px] text-neutral-400">{log.reason}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
