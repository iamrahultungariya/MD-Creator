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
    <section className="relative pt-12 pb-14 sm:pt-20 sm:pb-18 overflow-hidden text-center">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white leading-[1.12] mb-6">
          Write fast. Keep every word yours.
        </h1>

        {/* Subhead */}
        <p className="hero-description text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto leading-relaxed mb-8">
          A free Markdown editor that works offline in your browser with no sign-up.
          Write notes, add math or diagrams, and export clean PDF or Word files anytime.
        </p>

        {/* Actions with unified lg (h-11 rounded-lg) tokens */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 mb-6">
          <Button
            variant="brand"
            size="lg"
            onClick={handleCreateDoc}
            className="w-full sm:w-auto"
          >
            Create Document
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

        {/* Plain text secondary link */}
        <div>
          <button
            onClick={() => navigate('/documents')}
            className="text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline-offset-4 hover:underline cursor-pointer"
          >
            Open Saved Documents
          </button>
        </div>
      </div>
    </section>
  );
};
