import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Copy, Mail, MessageSquareWarning } from 'lucide-react';
import { Button } from '../common/Button';
import type { UserReview } from '../../services/reviewsStorage';

export type { UserReview };
export {
  USER_REVIEW_KEY,
  getUserSubmittedReview,
  saveUserSubmittedReview,
} from '../../services/reviewsStorage';

const REVIEW_EMAIL = 'tungrariyarahul08@gmail.com';

export const ReviewsSection: React.FC = () => {
  const navigate = useNavigate();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(REVIEW_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback: open mail client if clipboard access is unavailable
      window.location.href = `mailto:${REVIEW_EMAIL}?subject=${encodeURIComponent('WriterMD Review')}`;
    }
  };

  return (
    <section
      id="reviews"
      className="py-16 sm:py-24 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 transition-colors font-sans"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Section Header */}
        <div className="max-w-2xl">
          <div className="font-mono text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-2">
            Feedback &amp; Reviews
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Built with our community.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Have an issue to report or a story about how you use WriterMD? Reach the right place below.
          </p>
        </div>

        {/* Two-Column Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Complaints, Bugs & Feature Requests */}
          <div className="p-6 sm:p-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                <MessageSquareWarning className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
                <span>Support &amp; Complaints</span>
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white">
                Report an issue or request a feature
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Found a bug, export glitch, or something that slowed down your writing? Submit a report on our feedback page so we can investigate and fix it.
              </p>
            </div>

            <div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/feedback')}
              >
                <span>Open Feedback Page</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Card 2: Email Reviews Showcase */}
          <div className="p-6 sm:p-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                <Mail className="w-3.5 h-3.5" />
                <span>Share Your Review</span>
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-neutral-950 dark:text-white">
                Get featured on our site
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Send your honest review to{' '}
                <a
                  href={`mailto:${REVIEW_EMAIL}?subject=${encodeURIComponent('WriterMD Review')}`}
                  className="font-mono text-neutral-900 dark:text-neutral-100 underline underline-offset-4 hover:text-brand-600 dark:hover:text-brand-400"
                >
                  {REVIEW_EMAIL}
                </a>
                . We showcase selected user reviews right here to help other writers decide if WriterMD fits their workflow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${REVIEW_EMAIL}?subject=${encodeURIComponent('WriterMD Review')}`}
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-neutral-900 dark:bg-white hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-950 text-xs font-semibold transition-colors shadow-2xs"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Your Review</span>
              </a>

              <Button
                variant="secondary"
                size="md"
                onClick={handleCopyEmail}
                className="font-medium"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Email</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
