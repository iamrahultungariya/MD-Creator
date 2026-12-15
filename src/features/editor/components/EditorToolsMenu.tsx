import React, { useEffect } from 'react';
import {
  Sliders,
  ChevronDown,
  Download,
  FileText,
  ListTree,
  History,
  Globe,
  Printer,
  Info,
  Link2,
} from 'lucide-react';

interface EditorToolsMenuProps {
  isOpen: boolean;
  setIsOpen: (val: boolean | ((prev: boolean) => boolean)) => void;
  onBeforeOpen?: () => void;
  onOpenExportModal?: () => void;
  onExportDocx?: () => void;
  onOpenOutline: () => void;
  onOpenRevisions: () => void;
  onOpenPdfStudio?: () => void;
  onOpenPublish?: () => void;
  onOpenDrawer?: () => void;
  isAdmin?: boolean;
  onOpenTableBuilder?: () => void;
  onOpenImageModal?: () => void;
  onOpenTemplates?: () => void;
  onOpenSprintPopover?: () => void;
  onClearContent?: () => void;
  onDeleteCurrentDoc?: () => void;
}

export const EditorToolsMenu: React.FC<EditorToolsMenuProps> = ({
  isOpen,
  setIsOpen,
  onBeforeOpen,
  onOpenExportModal,
  onExportDocx,
  onOpenOutline,
  onOpenRevisions,
  onOpenPdfStudio,
  onOpenPublish,
  onOpenDrawer,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsOpen]);

  return (
    <div className="relative">
      <button
        onClick={() => {
          onBeforeOpen?.();
          setIsOpen((prev) => !prev);
        }}
        className={`h-8 px-2.5 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shadow-2xs font-sans ${
          isOpen
            ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent shadow-xs'
            : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
        }`}
        title="Tools, publishing, PDF export & document details"
      >
        <Sliders className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
        <span>Tools</span>
        <ChevronDown
          className={`w-3 h-3 text-neutral-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-md shadow-2xl p-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150 space-y-0.5 font-sans">
            <div className="px-3 py-1.5 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 font-sans">
              Writing Studio Tools
            </div>

            {/* 1. Instant Web Publishing */}
            {onOpenPublish && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenPublish();
                }}
                className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
              >
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <div>
                    <div className="font-semibold text-neutral-900 dark:text-white">Publish Document</div>
                    <div className="text-[10px] text-neutral-500">Create shareable public link</div>
                  </div>
                </div>
                <span className="text-[10px] font-medium text-brand-600 dark:text-brand-400 font-sans">Share</span>
              </button>
            )}

            {/* 2. PDF & Print Studio */}
            {onOpenPdfStudio && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenPdfStudio();
                }}
                className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
              >
                <div className="flex items-center gap-2.5">
                  <Printer className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <div>
                    <div className="font-semibold text-neutral-900 dark:text-white">PDF Export Studio</div>
                    <div className="text-[10px] text-neutral-500">Vector PDF themes &amp; print</div>
                  </div>
                </div>
                <kbd className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700/70 px-1.5 py-0.5 rounded-md shadow-2xs font-sans">Ctrl+P</kbd>
              </button>
            )}

            {onOpenExportModal && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenExportModal();
                }}
                className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
              >
                <div className="flex items-center gap-2.5">
                  <Download className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <div>
                    <div className="font-semibold text-neutral-900 dark:text-white">Export &amp; Copy</div>
                    <div className="text-[10px] text-neutral-500">PDF, Word (.docx), Markdown &amp; HTML</div>
                  </div>
                </div>
                <kbd className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700/70 px-1.5 py-0.5 rounded-md shadow-2xs font-sans">
                  Ctrl+E
                </kbd>
              </button>
            )}

            {onExportDocx && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onExportDocx();
                }}
                className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <div>
                    <div className="font-semibold text-neutral-900 dark:text-white">Export Word (.docx)</div>
                    <div className="text-[10px] text-neutral-500">Download formatted .docx document</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-semibold text-brand-600 dark:text-brand-400">DOCX</span>
              </button>
            )}

            {/* 3. Document Outline */}
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenOutline();
              }}
              className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
            >
              <div className="flex items-center gap-2.5">
                <ListTree className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-white">Document Outline</div>
                  <div className="text-[10px] text-neutral-500">Live H1–H6 table of contents</div>
                </div>
              </div>
              <span className="text-[10px] font-medium text-neutral-400 font-sans">TOC</span>
            </button>

            {/* 4. Revision History */}
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenRevisions();
              }}
              className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
            >
              <div className="flex items-center gap-2.5">
                <History className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-white">Revision History</div>
                  <div className="text-[10px] text-neutral-500">IndexedDB checkpoints &amp; diff</div>
                </div>
              </div>
              <span className="text-[10px] font-medium text-neutral-400 font-sans">History</span>
            </button>

            {/* 4.5 Link & Reference Manager */}
            <button
              onClick={() => {
                setIsOpen(false);
                window.dispatchEvent(new CustomEvent('md-writer-open-link-manager'));
              }}
              className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
            >
              <div className="flex items-center gap-2.5">
                <Link2 className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                <div>
                  <div className="font-semibold text-neutral-900 dark:text-white">Link &amp; Reference Manager</div>
                  <div className="text-[10px] text-neutral-500">Audit anchors, duplicates, footnotes &amp; refs</div>
                </div>
              </div>
              <span className="text-[10px] font-medium text-neutral-400 font-sans">Links</span>
            </button>

            {/* 5. Document Info & Details */}
            {onOpenDrawer && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenDrawer();
                }}
                className="w-full text-left px-3 py-2 rounded-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
              >
                <div className="flex items-center gap-2.5">
                  <Info className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                  <div>
                    <div className="font-semibold text-neutral-900 dark:text-white">Document Details</div>
                    <div className="text-[10px] text-neutral-500">Word stats, tags &amp; info</div>
                  </div>
                </div>
                <span className="text-[10px] font-medium text-neutral-400 font-sans">Info</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
