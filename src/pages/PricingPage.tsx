import React, { useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useCheckoutModalStore } from '../stores/useCheckoutModalStore';
import { useAuthStore } from '../stores/useAuthStore';
import {
  CLOUD_SYNC_FAIR_USE_GB,
  LIFETIME_PRICE_DISPLAY,
} from '../services/paymentService';
import { Footer } from '../components/home/Footer';

interface FeatureRow {
  category: string;
  name: string;
  free: string | boolean;
  lifetime: string | boolean;
}

const COMPARISON_FEATURES: FeatureRow[] = [
  { category: 'Local Core', name: 'Local-first IndexedDB storage (no storage cap)', free: true, lifetime: true },
  { category: 'Local Core', name: 'File System Access API (Ctrl+O disk folders)', free: true, lifetime: true },
  { category: 'Local Core', name: 'All 45 slash commands & Live Blocks', free: true, lifetime: true },
  { category: 'Local Core', name: 'KaTeX math, Mermaid diagrams & GFM tables', free: true, lifetime: true },
  { category: 'AI', name: 'BYOK AI (your own Google Gemini API key)', free: true, lifetime: true },
  { category: 'AI', name: 'Managed AI quota (sold separately if ever added)', free: false, lifetime: false },
  { category: 'Exports', name: 'Export: Markdown (.md), HTML, TXT', free: true, lifetime: true },
  { category: 'Exports', name: 'PDF Export Studio + Microsoft Word (.docx)', free: false, lifetime: true },
  { category: 'Cloud', name: `Encrypted cloud sync (${CLOUD_SYNC_FAIR_USE_GB} GB storage)`, free: false, lifetime: true },
  { category: 'Cloud', name: 'Live web publishing (shareable & password-protected)', free: false, lifetime: true },
  { category: 'Cloud', name: 'Version snapshots & diff history', free: false, lifetime: true },
];

export const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);

  // PRE-01 / PRE-04: Resume checkout automatically after authentication
  useEffect(() => {
    const wantsCheckout =
      searchParams.get('checkout') === 'lifetime' ||
      (() => {
        try {
          return sessionStorage.getItem('writermd_pending_checkout') === 'lifetime';
        } catch {
          return false;
        }
      })();

    if (wantsCheckout && user) {
      try {
        sessionStorage.removeItem('writermd_pending_checkout');
      } catch {}
      if (searchParams.has('checkout')) {
        searchParams.delete('checkout');
        setSearchParams(searchParams, { replace: true });
      }
      useCheckoutModalStore.getState().openCheckout('lifetime');
    }
  }, [user, searchParams, setSearchParams]);

  const handleStartFree = () => {
    navigate('/documents');
  };

  const handleLifetimeCta = () => {
    useCheckoutModalStore.getState().openCheckout('lifetime');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFAFD] dark:bg-[#0E0B14] text-neutral-900 dark:text-[#EDEAF5] font-sans transition-colors duration-200">
      {/* Top Header (Flat solid surface) */}
      <header className="sticky top-0 z-40 bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2 select-none group">
              <img src="/logo.png" alt="WriterMD" className="w-6 h-6 rounded-md object-contain" />
              <span className="font-semibold text-sm tracking-tight text-neutral-950 dark:text-white">
                WriterMD
              </span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Pricing
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/documents"
              className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Documents
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-20">
        {/* Pricing Hero */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
          <div className="inline-flex items-center px-3 py-1 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 font-mono text-xs select-none">
            <span>NO SUBSCRIPTIONS · PAY ONCE FOR CLOUD &amp; EXPORTS</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-white leading-tight">
            Markdown that doesn&apos;t just render. It responds.
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto leading-relaxed">
            Local writing, 45 slash commands, and BYOK Gemini AI are free forever with no storage cap. Pay once when you want cloud sync, studio PDF/DOCX exports, and web publishing.
          </p>
        </div>

        {/* 2 Tier Cards: Free Forever & Lifetime */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 mb-20">
          {/* Card 1: Free — $0 forever */}
          <div className="p-6 sm:p-8 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 shadow-xs flex flex-col justify-between">
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-neutral-500 font-semibold mb-2">
                Free
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 min-h-[34px] mb-6 leading-relaxed">
                Complete local-first Markdown studio for writing, math, diagrams, and Live Blocks.
              </p>
              <div className="mb-6 pb-6 border-b border-neutral-200 dark:border-neutral-800">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight text-neutral-950 dark:text-white font-mono tabular-nums">
                    ₹0
                  </span>
                  <span className="text-xs text-neutral-500 font-mono">forever</span>
                </div>
                <div className="text-xs font-mono text-neutral-500 mt-1.5">
                  No account needed to start · Works offline
                </div>
              </div>
              <div className="text-[11px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 font-semibold font-mono mb-3">
                Included
              </div>
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-800/70 text-xs text-neutral-700 dark:text-neutral-300 mb-8">
                <li className="py-2.5 first:pt-0 last:pb-0">
                  Full IndexedDB storage capacity (bounded only by your browser &amp; device)
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  All 45 slash commands &amp; interactive Live Blocks
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  BYOK AI (connect your own Google Gemini API key)
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  Export to Markdown (.md), HTML, and TXT
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  No sign-up or credit card required
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={handleStartFree}
              className="w-full py-2.5 px-4 rounded-md text-xs font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 active:scale-[0.98] transition-colors duration-150 cursor-pointer shadow-xs"
            >
              Start Writing Free
            </button>
          </div>

          {/* Card 2: Lifetime — ₹2,799 one-time */}
          <div className="p-6 sm:p-8 rounded-md border-2 border-brand-500/70 dark:border-brand-500/60 bg-white dark:bg-neutral-900 shadow-md flex flex-col justify-between relative">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-brand-600 text-white font-mono text-[10px] font-bold uppercase tracking-wider shadow-xs whitespace-nowrap tabular-nums">
              Lifetime License
            </div>
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-brand-600 dark:text-brand-400 font-semibold mb-2">
                Lifetime
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 min-h-[34px] mb-6 leading-relaxed">
                Cloud sync, PDF &amp; Word exports, web publishing, and version history — no monthly fee.
              </p>
              <div className="mb-6 pb-6 border-b border-neutral-200 dark:border-neutral-800">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold tracking-tight text-neutral-950 dark:text-white font-mono tabular-nums">
                    {LIFETIME_PRICE_DISPLAY}
                  </span>
                  <span className="text-xs text-neutral-500 font-mono">one-time</span>
                </div>
                <div className="text-xs font-mono text-neutral-500 mt-1.5 tabular-nums">
                  One-time payment · All v3.x releases included
                </div>
                <div className="mt-2.5 inline-flex items-center px-2.5 py-1 rounded-md border border-brand-200 dark:border-brand-800 bg-brand-50/70 dark:bg-brand-950/40 text-[11px] font-medium text-brand-700 dark:text-brand-300">
                  Launch offer: 10% off for the first 20 customers with code <span className="font-mono font-bold ml-1">WINTER20</span>
                </div>
              </div>
              <div className="text-[11px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 font-semibold font-mono mb-3">
                Included
              </div>
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-800/70 text-xs text-neutral-700 dark:text-neutral-300 mb-8">
                <li className="py-2.5 first:pt-0 last:pb-0 font-medium text-neutral-950 dark:text-white">
                  Everything in Free
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  {CLOUD_SYNC_FAIR_USE_GB} GB encrypted cloud sync storage across devices
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  PDF Export Studio + Microsoft Word (.docx) export
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  Live web publishing (shareable links, password-protected)
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  Version snapshots &amp; diff history
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  BYOK AI (uses your own Gemini key; managed AI not included)
                </li>
                <li className="py-2.5 first:pt-0 last:pb-0">
                  Lifetime license for all v3.x releases &amp; updates
                </li>
              </ul>
            </div>
            <button
              type="button"
              onClick={handleLifetimeCta}
              className="w-full py-2.5 px-4 rounded-md text-xs font-semibold bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-white transition-colors duration-150 cursor-pointer shadow-xs tabular-nums"
            >
              Get Lifetime Access ({LIFETIME_PRICE_DISPLAY})
            </button>
          </div>
        </div>

        {/* Feature Comparison Matrix Table */}
        <div className="mb-20">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
              Full Feature Comparison
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              Local writing stays free forever. Upgrade once for cloud sync and studio exports.
            </p>
          </div>

          <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-md bg-white dark:bg-neutral-900 shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 font-mono text-xs">
                  <th className="py-4 px-6 font-semibold text-neutral-700 dark:text-neutral-300">Feature</th>
                  <th className="py-4 px-6 font-semibold text-neutral-700 dark:text-neutral-300 text-center w-32 sm:w-40">
                    Free (₹0)
                  </th>
                  <th className="py-4 px-6 font-semibold text-brand-600 dark:text-brand-400 text-center w-36 sm:w-44 bg-brand-500/5 tabular-nums">
                    Lifetime ({LIFETIME_PRICE_DISPLAY})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/80">
                {COMPARISON_FEATURES.map((feat, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-neutral-800 dark:text-neutral-200">
                      {feat.name}
                    </td>
                    <td className="py-3.5 px-6 text-center font-mono text-xs">
                      {feat.free ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold" aria-label="Included">✓</span>
                      ) : (
                        <span className="text-neutral-400 dark:text-neutral-600" aria-label="Not included">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-center bg-brand-500/5 font-mono text-xs">
                      {feat.lifetime ? (
                        <span className="text-brand-600 dark:text-brand-400 font-semibold" aria-label="Included">✓</span>
                      ) : (
                        <span className="text-neutral-400 dark:text-neutral-600" aria-label="Not included">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pricing FAQ & Clear Terms */}
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-neutral-950 dark:text-white">
              Pricing, Refund &amp; License Terms
            </h3>
          </div>

          <div className="space-y-4 text-xs sm:text-sm">
            <div className="p-5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <h4 className="font-bold text-neutral-950 dark:text-white mb-2">
                What does the Lifetime license cover?
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                You pay once ({LIFETIME_PRICE_DISPLAY}) and unlock cloud sync, PDF Export Studio, DOCX export, web publishing, and version history for all v3.x releases and updates. Major future versions (v4.0+) may be offered as an optional upgrade, while your v3.x license never expires.
              </p>
            </div>

            <div className="p-5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <h4 className="font-bold text-neutral-950 dark:text-white mb-2">
                How much cloud sync storage is included?
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Local documents are stored directly in your browser (IndexedDB) using your device&apos;s available browser storage quota. Your one-time license includes {CLOUD_SYNC_FAIR_USE_GB} GB of encrypted cloud sync storage across devices — sufficient for thousands of Markdown documents and images.
              </p>
            </div>

            <div className="p-5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <h4 className="font-bold text-neutral-950 dark:text-white mb-2">
                Is managed AI included in Lifetime?
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                No. Both Free and Lifetime use Bring Your Own Key (BYOK) with your personal Google Gemini API key so there are zero recurring AI costs or subscription markups.
              </p>
            </div>

            <div className="p-5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              <h4 className="font-bold text-neutral-950 dark:text-white mb-2">
                What are the payment provider and refund terms?
              </h4>
              <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Payments are processed securely via Polar.sh. Every Lifetime purchase includes a 7-day no-questions-asked refund — email{' '}
                <a
                  href="mailto:tungariyarahul08@gmail.com?subject=WriterMD%20Refund%20Request"
                  className="font-mono text-neutral-900 dark:text-neutral-100 underline underline-offset-4"
                >
                  tungariyarahul08@gmail.com
                </a>{' '}
                within 7 days of purchase for a full refund.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
};
