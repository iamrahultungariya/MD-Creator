import React, { useState } from 'react';
import { X, ChevronDown, ChevronUp } from 'lucide-react';
import { ModalPortal } from '../common/ModalPortal';
import { useAuthStore } from '../../stores/useAuthStore';
import { supabase } from '../../lib/supabase';

export interface FeedbackPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type ExperienceRating = 'excellent' | 'good' | 'okay' | 'not_great' | 'poor';

const RATING_OPTIONS: { key: ExperienceRating; score: string; label: string }[] = [
  { key: 'poor', score: '1', label: 'Poor' },
  { key: 'not_great', score: '2', label: 'Fair' },
  { key: 'okay', score: '3', label: 'Okay' },
  { key: 'good', score: '4', label: 'Good' },
  { key: 'excellent', score: '5', label: 'Excellent' },
];

interface QuestionRowProps {
  title: string;
  options: string[];
  selectedOption: string | null;
  onSelect: (option: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const QuestionRow: React.FC<QuestionRowProps> = ({
  title,
  options,
  selectedOption,
  onSelect,
  isOpen,
  onToggle,
}) => {
  return (
    <div className="py-2.5">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between text-left text-xs font-medium text-[var(--text)] hover:text-[#8257F5] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <span className="truncate">{title}</span>
          {selectedOption && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#8257F5]/10 text-[#8257F5] border border-[#8257F5]/25 truncate max-w-[160px]">
              {selectedOption}
            </span>
          )}
        </div>
        <span className="text-[var(--muted)] shrink-0">
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {isOpen && (
        <div className="pt-2.5 flex flex-wrap gap-1.5">
          {options.map((opt) => {
            const isSelected = selectedOption === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onSelect(isSelected ? '' : opt)}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer font-medium ${
                  isSelected
                    ? 'border-[#8257F5] bg-[#8257F5] text-white'
                    : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const FeedbackPromptModal: React.FC<FeedbackPromptModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const user = useAuthStore((s) => s.user);

  const [experience, setExperience] = useState<ExperienceRating>('excellent');
  const [likedMost, setLikedMost] = useState<string | null>(null);
  const [canImprove, setCanImprove] = useState<string | null>(null);
  const [nextFeature, setNextFeature] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState('');
  const [freeText, setFreeText] = useState('');
  const [openSection, setOpenSection] = useState<'liked' | 'improve' | 'next' | null>('liked');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleSection = (section: 'liked' | 'improve' | 'next') => {
    setOpenSection((current) => (current === section ? null : section));
  };

  const validateEmail = (emailStr: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr.trim());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const effectiveEmail = user?.email || guestEmail.trim();
    if (!user && (!effectiveEmail || !validateEmail(effectiveEmail))) {
      setErrorMessage('Please provide a valid email address so we can follow up.');
      return;
    }

    setIsSubmitting(true);

    const sentimentMap: Record<ExperienceRating, 'good' | 'neutral' | 'bad'> = {
      excellent: 'good',
      good: 'good',
      okay: 'neutral',
      not_great: 'bad',
      poor: 'bad',
    };

    const priorityMap: Record<ExperienceRating, 'normal' | 'high'> = {
      excellent: 'normal',
      good: 'normal',
      okay: 'normal',
      not_great: 'high',
      poor: 'high',
    };

    const feedbackPayload = {
      id: crypto.randomUUID(),
      user_id: user?.id || null,
      user_email: effectiveEmail,
      user_name: user?.displayName || null,
      category: 'feature',
      sentiment: sentimentMap[experience],
      subject: 'In-App Discovery Feedback',
      message:
        freeText.trim() ||
        `Experience: ${experience}. Liked: ${likedMost || 'None specified'}. Can improve: ${
          canImprove || 'None specified'
        }. Next feature: ${nextFeature || 'None specified'}.`,
      priority: priorityMap[experience],
      status: 'new',
      system_info: {
        experience,
        liked_most: likedMost || null,
        can_improve: canImprove || null,
        next_feature: nextFeature || null,
        is_guest: !user,
        dwell_seconds: 30,
        app_version: '3.2.0-beta.1',
        platform: typeof navigator !== 'undefined' ? navigator.platform : 'Unknown',
      },
    };

    try {
      if (supabase) {
        const { error } = await supabase.from('feedbacks').insert([feedbackPayload]);
        if (error) {
          console.warn('Feedback submission notice:', error.message);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Offline submission';
      console.warn('Feedback network notice:', msg);
    } finally {
      setIsSubmitting(false);
      onSuccess();
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 animate-in fade-in duration-150"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
          className="relative w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] text-[var(--text)] font-sans animate-in zoom-in-95 duration-150"
        >
          {/* Editorial Header */}
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-start justify-between gap-4 shrink-0">
            <div>
              <h3
                id="feedback-modal-title"
                className="text-base font-semibold tracking-[-0.025em] text-[var(--text)]"
              >
                Share your feedback
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Quick 15-second check-in to help shape WriterMD.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {/* Section 1: Text-Only Segmented Rating */}
            <div>
              <label className="text-xs font-semibold text-[var(--text)] block mb-2">
                How has your writing experience been?
              </label>
              <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-[var(--elevated)] border border-[var(--border)]">
                {RATING_OPTIONS.map((item) => {
                  const isSelected = experience === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setExperience(item.key)}
                      className={`py-1.5 px-1 rounded-md flex flex-col items-center justify-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--surface)] text-[#8257F5] border border-[#8257F5]/35 shadow-2xs font-semibold'
                          : 'text-[var(--muted)] hover:text-[var(--text)] border border-transparent'
                      }`}
                    >
                      <span className="text-xs font-mono leading-none">{item.score}</span>
                      <span className="text-[10px] mt-1 truncate max-w-full">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Clean Chip Questions */}
            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              <QuestionRow
                title="What stands out most?"
                options={[
                  'Clean typography',
                  'Fast performance',
                  'Mimo AI Assistant',
                  'Distraction-free mode',
                  'KaTeX Math preview',
                  'Document privacy',
                ]}
                selectedOption={likedMost}
                onSelect={setLikedMost}
                isOpen={openSection === 'liked'}
                onToggle={() => toggleSection('liked')}
              />

              <QuestionRow
                title="What could be better?"
                options={[
                  'Offline cloud sync',
                  'Mobile editing',
                  'Custom themes',
                  'PDF / DOCX export',
                  'Table editor',
                  'Keyboard shortcuts',
                ]}
                selectedOption={canImprove}
                onSelect={setCanImprove}
                isOpen={openSection === 'improve'}
                onToggle={() => toggleSection('improve')}
              />

              <QuestionRow
                title="What should we build next?"
                options={[
                  'Cloud backup',
                  'Multilingual / RTL',
                  'Vim mode polish',
                  'Folder hierarchy',
                  'Code block tabs',
                  'Built-in spell check',
                ]}
                selectedOption={nextFeature}
                onSelect={setNextFeature}
                isOpen={openSection === 'next'}
                onToggle={() => toggleSection('next')}
              />
            </div>

            {/* Section 3: Email / Identity */}
            {user ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-xs">
                <span className="text-[var(--muted)]">Replying as</span>
                <span className="font-mono text-[11px] text-[var(--text)] truncate max-w-[240px]">
                  {user.email}
                </span>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="feedback-guest-email"
                  className="text-xs font-semibold text-[var(--text)] block mb-1.5"
                >
                  Email <span className="text-rose-500 font-normal">*</span>
                </label>
                <input
                  id="feedback-guest-email"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[#8257F5]/30 focus:border-[#8257F5] transition-colors"
                  required
                />
              </div>
            )}

            {/* Section 4: Notes */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="feedback-freetext"
                  className="text-xs font-semibold text-[var(--text)]"
                >
                  Additional notes <span className="text-[var(--muted)] font-normal">(optional)</span>
                </label>
                <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                  {freeText.length}/500
                </span>
              </div>
              <textarea
                id="feedback-freetext"
                rows={3}
                maxLength={500}
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                placeholder="Share anything else on your mind..."
                className="w-full text-xs p-3 rounded-lg border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[#8257F5]/30 focus:border-[#8257F5] focus:bg-[var(--surface)] transition-colors resize-none"
              />
            </div>

            {errorMessage && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs">
                {errorMessage}
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--elevated)] text-[var(--text-secondary)] transition-colors cursor-pointer"
              >
                Maybe Later
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#8257F5] hover:bg-[#6D3FE0] text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Sending...' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};
