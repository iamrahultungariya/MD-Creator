import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Printer,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  FileText,
  Receipt,
} from 'lucide-react';
import { PolarReceipt, verifyPolarCheckout } from '../services/paymentService';
import { notifyBillingEvent } from '../services/billingNotificationService';
import { useAuthStore } from '../stores/useAuthStore';
import { useCheckoutModalStore } from '../stores/useCheckoutModalStore';

type ViewState = 'verifying' | 'succeeded' | 'pending' | 'failed' | 'canceled' | 'unauthenticated';

function formatMoney(minorAmount: number, currency: string): string {
  const code = (currency || 'INR').toUpperCase();
  const major = minorAmount / 100;
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${code} ${major.toFixed(2)}`;
  }
}

export const PaymentStatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const openCheckout = useCheckoutModalStore((s) => s.openCheckout);

  const checkoutId = searchParams.get('checkout_id')?.trim() || '';
  const queryStatus = searchParams.get('status')?.trim().toLowerCase() || '';

  const [viewState, setViewState] = useState<ViewState>(() => {
    if (queryStatus === 'canceled' || queryStatus === 'cancelled') return 'canceled';
    if (queryStatus === 'failed') return 'failed';
    return checkoutId ? 'verifying' : 'failed';
  });
  const [message, setMessage] = useState<string>('');
  const [receipt, setReceipt] = useState<PolarReceipt | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const runVerification = useCallback(async () => {
    if (!checkoutId) {
      if (queryStatus === 'canceled' || queryStatus === 'cancelled') {
        setViewState('canceled');
        setMessage('Checkout was canceled before payment was completed.');
      } else {
        setViewState('failed');
        setMessage('No checkout reference was found in the URL.');
      }
      return;
    }

    setViewState('verifying');
    const result = await verifyPolarCheckout(checkoutId);

    if (result.verified && result.receipt) {
      setReceipt(result.receipt);
      setViewState('succeeded');
      setMessage('Your WriterMD Lifetime license is now active.');
      notifyBillingEvent('pro_activated');
      await checkAuth();
      return;
    }

    if (result.status === 'unauthenticated') {
      setViewState('unauthenticated');
      setMessage(result.message || 'Please sign in to verify your payment receipt.');
      return;
    }

    if (result.status === 'open' || result.status === 'confirmed') {
      setViewState('pending');
      setMessage(result.message || 'Payment is still processing with Polar. Please wait a few seconds.');
      notifyBillingEvent('payment_pending');
      return;
    }

    setViewState('failed');
    setMessage(result.message || 'Payment could not be confirmed.');
    notifyBillingEvent('payment_failed');
  }, [checkoutId, queryStatus, checkAuth]);

  useEffect(() => {
    if (queryStatus === 'canceled' || queryStatus === 'cancelled') {
      setViewState('canceled');
      setMessage('You returned from checkout before completing payment. No charge was made.');
      notifyBillingEvent('checkout_canceled');
      return;
    }
    void runVerification();
  }, [queryStatus, runVerification]);

  // Auto-poll briefly if Polar is still settling the payment
  useEffect(() => {
    if (viewState !== 'pending' || retryCount >= 4) return;
    const timer = window.setTimeout(() => {
      setRetryCount((c) => c + 1);
      void runVerification();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [viewState, retryCount, runVerification]);

  const handleRetryCheckout = () => {
    navigate('/pricing');
    setTimeout(() => openCheckout('lifetime'), 150);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFAFD] dark:bg-[#0E0B14] text-neutral-900 dark:text-[#EDEAF5] font-sans">
      {/* Top Bar */}
      <header className="bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 print:hidden">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 select-none">
            <img src="/logo.png" alt="WriterMD" className="w-6 h-6 rounded-md object-contain" />
            <span className="font-semibold text-sm tracking-tight text-neutral-950 dark:text-white">
              WriterMD
            </span>
          </Link>
          <Link
            to="/documents"
            className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
          >
            Documents
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-sm overflow-hidden">
          {viewState === 'verifying' && (
            <div className="p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin" />
              </div>
              <h1 className="text-xl font-bold text-neutral-950 dark:text-white">
                Confirming your payment...
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Verifying your transaction with Polar and activating your Lifetime license.
              </p>
            </div>
          )}

          {viewState === 'succeeded' && receipt && (
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="text-xl font-bold text-neutral-950 dark:text-white">
                        Payment Successful
                      </h1>
                      {receipt.environment === 'sandbox' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          Sandbox
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
                      {message}
                    </p>
                  </div>
                </div>
              </div>

              {/* Official Receipt Card */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-950/60 p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
                  <span className="flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-white">
                    <Receipt className="w-4 h-4 text-neutral-500" />
                    Payment Receipt
                  </span>
                  <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                    {receipt.receiptNumber || receipt.invoiceNumber || receipt.checkoutId.slice(0, 12)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">Plan</span>
                  <span className="font-medium text-neutral-950 dark:text-white">
                    {receipt.planName}
                  </span>
                </div>

                {receipt.customerEmail && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500 dark:text-neutral-400">Account</span>
                    <span className="font-medium text-neutral-900 dark:text-neutral-200">
                      {receipt.customerEmail}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">Date</span>
                  <span className="text-neutral-900 dark:text-neutral-200">
                    {new Date(receipt.paidAt).toLocaleString()}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">Payment Method</span>
                  <span className="uppercase text-xs font-semibold px-2 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                    {receipt.paymentMethod}
                  </span>
                </div>

                {receipt.taxAmountMinor > 0 && (
                  <>
                    <div className="flex justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800">
                      <span className="text-neutral-500 dark:text-neutral-400">Subtotal</span>
                      <span className="text-neutral-900 dark:text-neutral-200">
                        {formatMoney(receipt.subtotalAmountMinor, receipt.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500 dark:text-neutral-400">Tax</span>
                      <span className="text-neutral-900 dark:text-neutral-200">
                        {formatMoney(receipt.taxAmountMinor, receipt.currency)}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800 text-base font-bold">
                  <span className="text-neutral-950 dark:text-white">Total Paid</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {formatMoney(receipt.totalAmountMinor, receipt.currency)}
                  </span>
                </div>

                {receipt.orderId && (
                  <div className="pt-2 text-[11px] font-mono text-neutral-400 break-all">
                    Order ID: {receipt.orderId}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => navigate('/documents')}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  Open Documents
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/documents')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Documents
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </button>
              </div>
            </div>
          )}

          {viewState === 'pending' && (
            <div className="p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center mx-auto">
                <RefreshCw className="w-6 h-6 text-amber-600 dark:text-amber-400 animate-spin" />
              </div>
              <h1 className="text-xl font-bold text-neutral-950 dark:text-white">
                Payment Processing
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{message}</p>
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void runVerification()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold"
                >
                  <RefreshCw className="w-4 h-4" />
                  Check Status Again
                </button>
              </div>
            </div>
          )}

          {(viewState === 'failed' || viewState === 'canceled') && (
            <div className="p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-center mx-auto">
                <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
              </div>
              <h1 className="text-xl font-bold text-neutral-950 dark:text-white">
                {viewState === 'canceled' ? 'Checkout Canceled' : 'Payment Not Completed'}
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{message}</p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRetryCheckout}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold"
                >
                  Try Payment Again
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
                >
                  Documents
                </Link>
              </div>
            </div>
          )}

          {viewState === 'unauthenticated' && (
            <div className="p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h1 className="text-xl font-bold text-neutral-950 dark:text-white">
                Sign in to view your receipt
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{message}</p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/auth?next=${encodeURIComponent(`/payment/status?checkout_id=${checkoutId}`)}`)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold"
                >
                  Sign In &amp; Verify
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
