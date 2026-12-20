import React, { useState, useEffect, Suspense } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Navbar } from '../components/home/Navbar';
import { Hero } from '../components/home/Hero';
import { StudioWorkspaceDemo } from '../components/home/StudioWorkspaceDemo';
import { LiveBlocksSection } from '../components/home/LiveBlocksSection';
import { MimoShowcaseSection } from '../components/home/MimoShowcaseSection';
import { WhyWriterMdSection } from '../components/home/WhyWriterMdSection';
import { FaqSection } from '../components/home/FaqSection';
import { FEATURE_FLAGS } from '../config/features';

// Code-split heavy below-the-fold sections and interactive modals on-demand
const ReviewsSection = React.lazy(() =>
  import('../components/home/ReviewsSection').then((m) => ({ default: m.ReviewsSection }))
);
const Footer = React.lazy(() =>
  import('../components/home/Footer').then((m) => ({ default: m.Footer }))
);
const TemplatesModal = React.lazy(() =>
  import('../components/home/TemplatesModal').then((m) => ({ default: m.TemplatesModal }))
);
const CreateDocumentModal = React.lazy(() =>
  import('../components/document/CreateDocumentModal').then((m) => ({ default: m.CreateDocumentModal }))
);

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Global listener for Templates modal trigger and URL query param
  useEffect(() => {
    const handleOpenTemplates = () => setIsTemplatesOpen(true);
    window.addEventListener('open-templates-modal', handleOpenTemplates);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('templates') === 'open' || params.get('templates') === 'true') {
        setIsTemplatesOpen(true);
        window.history.replaceState({}, '', window.location.pathname);
      }
    }

    return () => {
      window.removeEventListener('open-templates-modal', handleOpenTemplates);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-neutral-950 font-sans text-neutral-900 dark:text-neutral-100 transition-colors">
      {/* Top Sticky Navigation */}
      <Navbar 
        onOpenTemplates={() => setIsTemplatesOpen(true)}
        onOpenFeatures={() => {
          const el = document.getElementById('features');
          el?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Main Content Sections */}
      <main className="flex-1">
        {/* Outcome-focused Hero */}
        <Hero 
          onOpenCreateDoc={() => setIsCreateModalOpen(true)}
          onOpenTemplates={() => setIsTemplatesOpen(true)}
        />

        {/* Interactive Dual-Pane Studio Workspace Console */}
        <StudioWorkspaceDemo 
          onOpenEditor={() => navigate('/editor')}
        />

        {/* Flagship Live Blocks Showcase */}
        <LiveBlocksSection
          onExploreLiveBlocks={() => setIsTemplatesOpen(true)}
        />

        {/* Flagship AI Markdown Companion Showcase */}
        {FEATURE_FLAGS.mimo && <MimoShowcaseSection />}

        <section className="border-t border-neutral-200 dark:border-neutral-800 py-12 sm:py-16 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">Connect your AI assistants to your Markdown workspace.</h2>
            <p className="max-w-2xl text-sm sm:text-base text-neutral-600 dark:text-neutral-400">WriterMD MCP lets ChatGPT, Gemini, Claude, Grok and Muse request access to eligible documents. Review proposed edits, choose permissions, and approve temporary read sessions. Local-only documents stay excluded.</p>
            <Link to="/mcp" className="inline-flex items-center rounded-sm bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 text-sm font-semibold">Explore WriterMD MCP</Link>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-brand-600 dark:text-brand-400">
              <Link to="/features/markdown-viewer">Open and preview Markdown files</Link>
              <Link to="/features">Explore all Markdown features</Link>
              <Link to="/blog/katex-math-in-markdown-complete-guide">Write LaTeX math in Markdown</Link>
              <Link to="/blog/mermaid-diagrams-markdown-cheatsheet">Create Mermaid diagrams</Link>
              <Link to="/blog/why-we-added-interactive-commands-to-markdown">Explore interactive Markdown</Link>
            </div>
          </div>
        </section>

        {/* Privacy, Ownership & Why WriterMD Feels Different */}
        <WhyWriterMdSection />

        {/* Developer & Researcher FAQ Accordion */}
        <FaqSection />

        {/* 3-Column Minimal Verified Community Reviews */}
        <Suspense fallback={<div className="h-32" />}>
          <ReviewsSection />
        </Suspense>

        {/* Modernized Bottom Call-to-Action */}
        <section className="py-16 sm:py-24 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 font-sans">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 px-6 py-12 sm:px-12 sm:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
              <div className="max-w-xl space-y-3">
                <div className="font-mono text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-widest">
                  Start Writing
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-neutral-950 dark:text-white tracking-[-0.03em]">
                  Ready to write without distractions?
                </h2>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Open a blank page in seconds. Your documents stay local, your workflow stays focused, and your exports stay clean.
                </p>
                <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 pt-1">
                  No sign-up required · Works offline in your browser
                </p>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Button
                  variant="brand"
                  size="lg"
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  Create Document
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/documents')}
                  className="font-medium"
                >
                  <BookOpen className="w-4 h-4 text-neutral-400" />
                  <span>Open Documents</span>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <Suspense fallback={<div className="h-16" />}>
        <Footer />
      </Suspense>

      {/* Interactive Templates Modal — Lazy Loaded On-Demand */}
      {isTemplatesOpen && (
        <Suspense fallback={null}>
          <TemplatesModal 
            isOpen={isTemplatesOpen} 
            onClose={() => setIsTemplatesOpen(false)} 
          />
        </Suspense>
      )}

      {/* Interactive Create Document Modal */}
      {isCreateModalOpen && (
        <Suspense fallback={null}>
          <CreateDocumentModal
            isOpen={isCreateModalOpen}
            onClose={() => setIsCreateModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
