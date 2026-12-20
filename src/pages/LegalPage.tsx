import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { APP_VERSION_LABEL } from '../config/version';

interface LegalPageProps {
  defaultTab?: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ defaultTab = 'privacy' }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const initialTab: 'privacy' | 'terms' =
    location.pathname.includes('/terms') ? 'terms' : defaultTab;
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(initialTab);

  useEffect(() => {
    if (location.pathname.includes('/terms')) {
      setActiveTab('terms');
    } else if (location.pathname.includes('/privacy')) {
      setActiveTab('privacy');
    }
  }, [location.pathname]);

  const handleTabChange = (tab: 'privacy' | 'terms') => {
    setActiveTab(tab);
    navigate(tab === 'privacy' ? '/privacy' : '/terms', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FBFAFD] dark:bg-[#0E0B14] text-neutral-900 dark:text-[#EDEAF5] font-sans transition-colors">
      {/* Minimal Header */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-neutral-950/85 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <Link
            to="/documents"
            className="px-3 py-1.5 rounded-sm bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            Documents
          </Link>
        </div>
      </header>

      {/* Main Minimal Document */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">
              {activeTab === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
            </h1>
            <p className="mt-1 text-xs font-mono text-neutral-500 dark:text-neutral-400">
              Updated December 2026 · WriterMD {APP_VERSION_LABEL}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-sm bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <button
              onClick={() => handleTabChange('privacy')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'privacy'
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Privacy
            </button>
            <button
              onClick={() => handleTabChange('terms')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'terms'
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Terms
            </button>
          </div>
        </div>

        <article className="mt-8 space-y-8 text-sm sm:text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
          {activeTab === 'privacy' ? (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  1. Local-First Storage (IndexedDB)
                </h2>
                <p>
                  WriterMD stores your documents, revisions, and embedded images locally in your browser&apos;s IndexedDB—giving you full offline storage capacity bounded only by your browser and device storage. Your notes stay on your device by default without requiring an account.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  2. Optional Cloud Sync &amp; 30-Day Trash
                </h2>
                <p>
                  If you sign in and enable cloud sync, your documents are synced securely via Supabase so you can access them across devices. Deleted notes are moved to Trash and retained for 30 days across synced devices before automatic permanent removal. Notes marked as local-only never leave your device.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  3. Mimo AI, Bring-Your-Own-Key (BYOK) &amp; AI File Import
                </h2>
                <p>
                  Using Mimo AI or AI Auto-Style import is completely optional. When you choose AI Auto-Style while importing a file or invoke Mimo, the text you submit is sent to Google&apos;s Gemini API (using your configured key or the app&apos;s API key) to perform the transformation. Your data may be shared with and processed by the AI provider under their terms — use at your own risk, or choose Simple Text Import to keep everything 100% offline. Content wrapped in <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-xs font-mono">&lt;privateDetail&gt;</code> or <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-xs font-mono">&lt;private&gt;</code> tags is stripped before Mimo AI requests.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  4. Payments, Analytics &amp; Data Deletion
                </h2>
                <p>
                  Lifetime Pro purchases are processed securely through our payment provider (Polar). WriterMD does not store your raw card details, sell your data, or run third-party ad trackers. WriterMD records first-party usage metrics such as aggregate visits, session duration, active writers, and feature usage. You can export your documents as Markdown at any time. PDF and Word exports require Lifetime access. You can permanently delete your local vault and cloud account data from Settings.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  1. License &amp; Acceptable Use
                </h2>
                <p>
                  WriterMD is proprietary software licensed for personal, academic, and commercial writing. You retain 100% ownership and copyright of all documents, diagrams, and exports you create.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  2. Local Data &amp; Backups
                </h2>
                <p>
                  Because WriterMD is local-first, clearing your browser site data without cloud sync or a local export will erase browser-stored notes. We recommend keeping cloud sync enabled or exporting important documents regularly.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  3. Lifetime Pro License &amp; Published Links
                </h2>
                <p>
                  WriterMD offers a one-time Lifetime Pro license (replacing recurring subscriptions) that unlocks multi-device cloud sync, PDF Export Studio, and Word (.docx) export across v3.x releases. Publicly shared links (<code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-xs font-mono">/p/...</code>) are accessible to anyone with the link until you unpublish or delete them, and must not be used to distribute unlawful or abusive content.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-neutral-950 dark:text-white">
                  4. AI Transformations &amp; Disclaimer
                </h2>
                <p>
                  AI-powered features (including Mimo AI and AI Auto-Style file import) transmit submitted text to third-party AI providers. You are responsible for reviewing what you submit; do not send sensitive, confidential, or regulated data unless you accept that risk. WriterMD is provided &ldquo;as is&rdquo; without warranties of any kind. For questions or account requests, reach out via the in-app Feedback page.
                </p>
              </section>
            </>
          )}
        </article>
      </main>
    </div>
  );
};
