import React, { useState, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_VERSION_LABEL } from '../../config/version';

const LegalModal = React.lazy(() =>
  import('../common/LegalModal').then((m) => ({ default: m.LegalModal }))
);

interface FooterProps {}

export const Footer: React.FC<FooterProps> = () => {
  const navigate = useNavigate();
  const [isLegalOpen, setIsLegalOpen] = useState(false);

  return (
    <footer className="pt-10 pb-24 md:py-10 bg-white dark:bg-neutral-950 border-t border-neutral-200 dark:border-neutral-800 transition-colors font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Minimal Bar: Brand & Quick Navigation */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Brand + Version + License */}
          <div className="flex items-center gap-3 select-none">
            <img
              src="/logo.png"
              alt="WriterMD"
              className="w-6 h-6 rounded-md object-contain"
            />
            <span className="font-semibold text-[14px] tracking-tight text-neutral-950 dark:text-white">
              WriterMD
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400">
              {APP_VERSION_LABEL}
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400">
              MIT
            </span>
          </div>

          {/* Clean Navigation Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] font-medium text-neutral-600 dark:text-neutral-400">
            <button
              onClick={() => navigate('/documents')}
              className="hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              Documents
            </button>
            <Link
              to="/pricing"
              className="hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Pricing
            </Link>
            <Link
              to="/blog"
              className="hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Blog
            </Link>
            <Link
              to="/changelog"
              className="hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Changelog
            </Link>
            <Link
              to="/feedback"
              className="hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Feedback
            </Link>
            <Link
              to="/privacy"
              className="hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Privacy
            </Link>
            <Link
              to="/terms"
              className="hover:text-neutral-950 dark:hover:text-white transition-colors"
            >
              Terms
            </Link>
          </nav>
        </div>

        {/* Bottom Status & Copyright */}
        <div className="pt-6 border-t border-neutral-100 dark:border-neutral-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-neutral-400 dark:text-neutral-500 font-mono">
          <div className="flex items-center gap-2">
            <span>&copy; {new Date().getFullYear()} WriterMD.</span>
            <span className="text-neutral-300 dark:text-neutral-700">·</span>
            <a
              href="https://writermd.vercel.app"
              className="hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
            >
              writermd.vercel.app
            </a>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>All Systems Operational</span>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-3">
              <a
                href="https://x.com/rahultungariya_"
                target="_blank"
                rel="noreferrer"
                title="Follow on X"
                aria-label="X (formerly Twitter)"
                className="hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      {isLegalOpen && (
        <Suspense fallback={null}>
          <LegalModal isOpen={isLegalOpen} onClose={() => setIsLegalOpen(false)} />
        </Suspense>
      )}
    </footer>
  );
};
