import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Where are my documents saved?',
    answer:
      'All documents, folders, and preferences are stored locally in your browser by default. WriterMD does not upload your writing unless you choose to use optional cloud features.',
  },
  {
    question: 'Do I need an account to use WriterMD?',
    answer:
      'No. You can open WriterMD and start writing immediately without signing up, entering an email, or creating a password. It works offline in your browser.',
  },
  {
    question: 'How does Mimo work with my own Gemini API key?',
    answer:
      'WriterMD connects directly to the Google Gemini API using your own Google AI Studio API key. Your key stays in your private browser sandbox, and requests go directly to Google with no platform markup.',
  },
  {
    question: 'Can I keep documents excluded from AI assistance?',
    answer:
      'Yes. You can mark any individual document or section as excluded from AI assistance, or disable AI features entirely at any time.',
  },
  {
    question: 'What export formats are supported?',
    answer:
      'You can export to clean Markdown (.md), styled HTML, standalone presentation slides, PDF with custom margins, and Microsoft Word (.docx) with formatted formulas and tables.',
  },
  {
    question: 'Can I take my data with me anytime?',
    answer:
      'Yes. You own your data and can export individual documents or perform a full JSON/Markdown vault backup from Preferences (Ctrl+,) at any time.',
  },
];

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleIndex = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section id="faq" className="py-16 sm:py-24 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="mb-12 max-w-2xl">
          <div className="font-mono text-xs text-neutral-500 dark:text-neutral-400 uppercase tracking-widest mb-2">
            Frequently Asked Questions
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950 dark:text-white">
            Everything you need to know.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Answers about storage, privacy, exports, and optional AI features.
          </p>
        </div>

        {/* Clean Accordion with Hairline Dividers & Global rounded-md Container */}
        <div className="max-w-3xl border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-neutral-950 divide-y divide-neutral-200 dark:divide-neutral-800 shadow-xs">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="transition-colors">
                <button
                  type="button"
                  onClick={() => toggleIndex(idx)}
                  className="w-full py-4.5 px-6 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
                  aria-expanded={isOpen}
                >
                  <span className="font-semibold text-sm sm:text-base text-neutral-950 dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-400 transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180 text-brand-600 dark:text-brand-400' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="faq-content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed bg-neutral-50/50 dark:bg-neutral-900/30">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
