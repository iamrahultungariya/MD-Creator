import React, { useEffect } from 'react';
import { 
  Download, 
  FileDown, 
  FileText, 
  Copy, 
  Code2,
  X, 
  Printer
} from 'lucide-react';
import { ModalPortal } from '../common/ModalPortal';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPdfStudio: () => void;
  onExportMd: () => void;
  onExportDocx: () => void;
  onCopyMarkdown: () => void;
  onCopyHtml?: () => void;
  docTitle: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  onOpenPdfStudio,
  onExportMd,
  onExportDocx,
  onCopyMarkdown,
  onCopyHtml,
  docTitle
}) => {
  // Handle Escape key and number shortcuts 1-5
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '1') {
        e.preventDefault();
        onClose();
        onOpenPdfStudio();
      } else if (e.key === '2') {
        e.preventDefault();
        onClose();
        onExportMd();
      } else if (e.key === '3') {
        e.preventDefault();
        onClose();
        onExportDocx();
      } else if (e.key === '4') {
        e.preventDefault();
        onClose();
        onCopyMarkdown();
      } else if (e.key === '5' && onCopyHtml) {
        e.preventDefault();
        onClose();
        onCopyHtml();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onOpenPdfStudio, onExportMd, onExportDocx, onCopyMarkdown, onCopyHtml]);

  if (!isOpen) return null;

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Solid Backdrop */}
        <div
          onClick={onClose}
          className="absolute inset-0 bg-black/55 dark:bg-black/75"
        />

        {/* Modern Card Modal */}
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
          className="relative w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-md shadow-xl p-5 sm:p-6 z-10 select-none flex flex-col font-sans"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-sm bg-[var(--elevated)] text-[var(--text-secondary)] flex items-center justify-center border border-[var(--border)]">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h2 id="export-modal-title" className="font-bold text-base text-[var(--text)] leading-tight">
                  Export Document
                </h2>
                <p className="text-xs text-[var(--muted)] truncate max-w-[240px] sm:max-w-xs mt-0.5">
                  {docTitle || 'Untitled Document'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex text-[10px] font-mono text-[var(--muted)] bg-[var(--elevated)] px-2 py-0.5 rounded-sm border border-[var(--border)]">
                Ctrl+E
              </span>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-sm flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer"
                title="Close modal (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="border-t border-[var(--border)] mb-4" />

          {/* Export Options List */}
          <div className="space-y-2">
            {[
              {
                key: '1',
                title: 'PDF Export Studio',
                badge: 'STUDIO',
                desc: 'Custom cover themes, typography styling & table of contents',
                icon: Printer,
                onClick: () => {
                  onClose();
                  onOpenPdfStudio();
                },
              },
              {
                key: '2',
                title: 'Markdown File (.md)',
                badge: 'MD',
                desc: 'Standard markdown for Obsidian, GitHub, Notion and static sites',
                icon: FileDown,
                onClick: () => {
                  onClose();
                  onExportMd();
                },
              },
              {
                key: '3',
                title: 'Word Document (.docx)',
                badge: 'DOCX',
                desc: 'Formatted document compatible with Microsoft Word & Google Docs',
                icon: FileText,
                onClick: () => {
                  onClose();
                  onExportDocx();
                },
              },
              {
                key: '4',
                title: 'Copy Markdown Text',
                badge: 'CLIPBOARD',
                desc: 'Instantly copy raw markdown content with normalized formatting',
                icon: Copy,
                onClick: () => {
                  onClose();
                  onCopyMarkdown();
                },
              },
              ...(onCopyHtml
                ? [
                    {
                      key: '5',
                      title: 'Copy HTML',
                      badge: 'HTML',
                      desc: 'Clean formatted HTML ready to paste into blogs, emails, or CMS tools',
                      icon: Code2,
                      onClick: () => {
                        onClose();
                        onCopyHtml();
                      },
                    },
                  ]
                : []),
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  className="w-full text-left p-3 rounded-sm border border-[var(--border)] bg-[var(--elevated)] hover:border-brand-500 hover:bg-[var(--spotlight-surface)] transition-colors duration-150 flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-sm bg-[var(--subtle)] text-[var(--text-secondary)] border border-[var(--border)] group-hover:text-brand-600 dark:group-hover:text-brand-400 group-hover:border-brand-500/40 group-hover:bg-brand-500/10 flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-[var(--text)]">
                          {item.title}
                        </span>
                        <span className="text-[9px] bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] px-1.5 py-0.2 rounded-sm font-mono font-bold">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--muted)] bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 rounded-sm shrink-0">
                    {item.key}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Footer Bar */}
          <div className="pt-3.5 mt-3.5 border-t border-[var(--border)] flex items-center justify-between">
            <div className="text-[11px] text-[var(--muted)] flex items-center gap-2">
              <span>Press <strong className="text-[var(--text-secondary)] font-semibold">{onCopyHtml ? '1-5' : '1-4'}</strong> or click option</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-sm text-xs font-semibold border border-[var(--border-strong)] bg-[var(--elevated)] hover:bg-[var(--subtle)] text-[var(--text)] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
  </ModalPortal>
  );
};
