import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../common/Button';

interface HeroProps {
  onOpenCreateDoc?: () => void;
  onOpenTemplates?: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenCreateDoc, onOpenTemplates }) => {
  const navigate = useNavigate();

  const handleCreateDoc = () => {
    if (onOpenCreateDoc) {
      onOpenCreateDoc();
    } else {
      navigate('/editor');
    }
  };

  const handleBrowseTemplates = () => {
    if (onOpenTemplates) {
      onOpenTemplates();
    } else {
      navigate('/?templates=open');
    }
  };

  return (
    <section className="relative pt-14 pb-12 sm:pt-20 sm:pb-16 overflow-hidden text-center">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Eyebrow */}
        <div className="font-mono text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-4">
          Local-First Markdown Studio
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white leading-[1.1] mb-6">
          Your words. More possibilities.
        </h1>

        {/* Subhead */}
        <p className="hero-description text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto leading-relaxed mb-8">
          Write privately in your browser, work offline, and turn Markdown into polished documents, diagrams, formulas, and interactive content — without sign-up.
        </p>

        {/* Actions with unified lg (h-11 rounded-sm) tokens */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 mb-5">
          <Button
            variant="brand"
            size="lg"
            onClick={handleCreateDoc}
            className="w-full sm:w-auto"
          >
            Start Writing
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={handleBrowseTemplates}
            className="w-full sm:w-auto font-medium"
          >
            Browse Templates
          </Button>
        </div>

        {/* Small support line */}
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3">
          No account required · Works offline · Export to PDF, Word, and Markdown
        </p>

        {/* Plain text tertiary link */}
        <div>
          <button
            onClick={() => navigate('/documents')}
            className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white underline-offset-4 hover:underline cursor-pointer transition-colors"
          >
            Open saved documents
          </button>
        </div>
      </div>
    </section>
  );
};
