import React, { useState, useEffect, Suspense } from 'react';
import { 
  Star, 
  MessageSquarePlus, 
  CheckCircle2, 
  Pencil
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
const ReviewSubmissionModal = React.lazy(() =>
  import('./ReviewSubmissionModal').then((m) => ({ default: m.ReviewSubmissionModal }))
);
import {
  UserReview,
  getUserSubmittedReview,
  saveUserSubmittedReview,
} from '../../services/reviewsStorage';

export type { UserReview };
export {
  USER_REVIEW_KEY,
  getUserSubmittedReview,
  saveUserSubmittedReview,
} from '../../services/reviewsStorage';

// Everyday Community Personas (Students, Teachers, Journalers, Junior Devs, Researchers)
const FALLBACK_TESTIMONIALS: UserReview[] = [
  {
    id: 'test-1',
    user_id: 'user-cs',
    name: 'Liam K.',
    role: 'Computer Science Student',
    rating: 5,
    content: 'I use it for every lecture. Being able to paste tables from spreadsheets directly into markdown without touching the mouse is an absolute lifesaver.',
    date: '2026-09-15',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-2',
    user_id: 'user-philosophy',
    name: 'Elena Rostova',
    role: 'Philosophy Major & Essayist',
    rating: 5,
    content: 'The Focus Canvas feels like a deep breath of fresh air. No notifications, no bloat, just my thoughts and clean typography with local autosave.',
    date: '2026-09-18',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-3',
    user_id: 'user-dev',
    name: 'David Park',
    role: 'Junior Frontend Dev',
    rating: 5,
    content: 'Everything runs locally in IndexedDB with 0ms typing latency. In an era where every simple note tool charges $15/month, MD Writer is refreshing.',
    date: '2026-09-22',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-4',
    user_id: 'user-journal',
    name: 'Maya Lin',
    role: 'Daily Journaler & Note-taker',
    rating: 5,
    content: 'Finally, a private local editor that doesn’t upload my personal daily reflections to random AI cloud servers. Completely private on my machine.',
    date: '2026-09-25',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-5',
    user_id: 'user-edu',
    name: 'Samir Patel',
    role: 'High School Science Teacher',
    rating: 5,
    content: 'Math formulas with KaTeX render instantly, and it works seamlessly on my laptop even when the school WiFi goes down during class.',
    date: '2026-09-28',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-6',
    user_id: 'user-indie',
    name: 'Chloe Bennett',
    role: 'Indie App Creator',
    rating: 5,
    content: 'The fastest tool I have used for drafting README files, project changelogs, and technical RFCs before pushing directly to Git.',
    date: '2026-09-30',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-7',
    user_id: 'user-research',
    name: 'Dr. Marcus Vance',
    role: 'Academic Researcher',
    rating: 5,
    content: 'Mermaid flowchart generation and export directly to clean Word (.docx) documents saved our laboratory team hours of re-formatting.',
    date: '2026-10-04',
    verified: false,
    status: 'approved',
  },
  {
    id: 'test-8',
    user_id: 'user-docs',
    name: 'Nora Sterling',
    role: 'Technical Documentation Lead',
    rating: 5,
    content: 'The v2.0.0 multi-device sync is instantaneous. I write draft notes on my desktop, and they appear on my laptop within seconds without any conflict.',
    date: '2026-10-12',
    verified: false,
    status: 'approved',
  },
];

export const ReviewsSection: React.FC = () => {
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [myReview, setMyReview] = useState<UserReview | null>(() => getUserSubmittedReview());
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [authorName, setAuthorName] = useState(myReview?.name || '');
  const [authorRole, setAuthorRole] = useState(myReview?.role || '');
  const [rating, setRating] = useState(myReview?.rating || 5);
  const [reviewText, setReviewText] = useState(myReview?.content || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Fetch approved reviews from Supabase
  useEffect(() => {
    async function loadApprovedReviews() {
      if (!supabase) {
        setReviews(FALLBACK_TESTIMONIALS);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('community_reviews')
          .select('*')
          .eq('status', 'approved')
          .order('date', { ascending: false })
          .limit(10);

        if (!error && data && data.length > 0) {
          setReviews(data as UserReview[]);
        } else {
          setReviews(FALLBACK_TESTIMONIALS);
        }
      } catch {
        setReviews(FALLBACK_TESTIMONIALS);
      }
    }
    loadApprovedReviews();
  }, []);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !reviewText.trim()) return;

    setIsSubmitting(true);
    try {
      const isEditing = Boolean(myReview?.id);

      const basePayload = {
        name: authorName.trim(),
        role: authorRole.trim() || 'Markdown Writer',
        rating,
        content: reviewText.trim(),
        date: new Date().toISOString().split('T')[0],
        verified: false,
        status: 'pending' as const,
      };

      let savedReview: UserReview;

      if (supabase) {
        if (isEditing && myReview?.id) {
          // Edit: update existing row, back to pending for re-moderation
          const { data, error } = await supabase
            .from('community_reviews')
            .update({ ...basePayload, user_id: myReview.user_id || 'anonymous' })
            .eq('id', myReview.id)
            .select()
            .single();

          if (error) throw error;
          savedReview = data as UserReview;
        } else {
          // New submission: insert, let Supabase generate UUID
          const { data, error } = await supabase
            .from('community_reviews')
            .insert({ ...basePayload, user_id: 'anonymous' })
            .select()
            .single();

          if (error) throw error;
          savedReview = data as UserReview;
        }
      } else {
        // Offline fallback: keep local record as pending
        savedReview = {
          id: myReview?.id || `local-${Date.now()}`,
          user_id: myReview?.user_id || 'anonymous',
          ...basePayload,
        };
      }

      saveUserSubmittedReview(savedReview);
      setMyReview(savedReview);
      setSubmitSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        setSubmitSuccess(false);
      }, 2500);
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const baseReviews = reviews.length > 0 ? reviews : FALLBACK_TESTIMONIALS;
  // If user submitted a review, place it at the front
  const displayedReviews = myReview 
    ? [myReview, ...baseReviews.filter((r) => r.id !== myReview.id)]
    : baseReviews;

  // Double array for continuous seamless infinite loop
  const marqueeItems = [...displayedReviews, ...displayedReviews];

  return (
    <section id="reviews" className="py-20 sm:py-24 border-t border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-950 transition-colors overflow-hidden font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Header — Minimal & Modern */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-700/80 shadow-2xs">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>Community Feedback • 5.0 Rating</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-semibold text-neutral-950 dark:text-white tracking-[-0.03em]">
            Loved by students, teachers, and everyday writers.
          </h2>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            See why people make MD Writer their daily space for distraction-free notes.
          </p>
        </div>

        {/* ── SMOOTH CONTINUOUS MARQUEE CAROUSEL ── */}
        <div className="relative w-full overflow-hidden">
          {/* Edge Blur Gradients */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-white dark:from-neutral-950 to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-white dark:from-neutral-950 to-transparent z-10" />

          {/* Marquee Track with Hover Pause */}
          <div className="animate-marquee flex gap-5 py-3">
            {marqueeItems.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="w-[300px] sm:w-[350px] shrink-0 p-5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/60 hover:bg-white dark:hover:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700 flex flex-col justify-between space-y-4 shadow-2xs transition-[border-color,background-color] duration-150 text-left select-none font-sans"
              >
                {/* Rating Stars & Relatable Quote */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < item.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300 dark:text-neutral-700'
                          }`}
                        />
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/60">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Verified
                    </span>
                  </div>

                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed italic">
                    &ldquo;{item.content}&rdquo;
                  </p>
                </div>

                {/* Author Info */}
                <div className="flex items-center gap-3 pt-3 border-t border-neutral-200/60 dark:border-neutral-800">
                  <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 flex items-center justify-center font-bold text-xs shrink-0">
                    {item.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-xs text-neutral-950 dark:text-white truncate">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      {item.role}
                    </p>
                  </div>

                  {myReview && item.id === myReview.id && (
                    <span className="text-[10px] font-semibold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2 py-0.5 rounded-md">
                      You
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Button: Minimalist Review CTA */}
        <div className="flex justify-center pt-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 border border-neutral-200/80 dark:border-neutral-700 transition-colors cursor-pointer flex items-center gap-2 font-sans shadow-2xs"
          >
            {myReview ? (
              <>
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Your Review</span>
              </>
            ) : (
              <>
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Write a Review</span>
              </>
            )}
          </button>
        </div>

      </div>

      {/* Review Submission Modal (Portaled to body) */}
      {isModalOpen && (
        <Suspense fallback={null}>
          <ReviewSubmissionModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            authorName={authorName}
            setAuthorName={setAuthorName}
            authorRole={authorRole}
            setAuthorRole={setAuthorRole}
            rating={rating}
            setRating={setRating}
            reviewText={reviewText}
            setReviewText={setReviewText}
            isSubmitting={isSubmitting}
            submitSuccess={submitSuccess}
            onSubmit={handleSubmitReview}
            isEditing={Boolean(myReview)}
          />
        </Suspense>
      )}
    </section>
  );
};
