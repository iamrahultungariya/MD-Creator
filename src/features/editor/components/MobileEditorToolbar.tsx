import React, { useState } from 'react';
import { 
  Bold, 
  Highlighter,
  Link2, 
  Image as ImageIcon, 
  MoreHorizontal, 
  X, 
  Download, 
  Copy, 
  ListTree, 
  Table2, 
  LayoutTemplate, 
  History, 
  FileX, 
  Printer,
  IndentIncrease,
  IndentDecrease,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface MobileEditorToolbarProps {
  onInsertBold: () => void;
  onInsertHighlight?: () => void;
  onIndent?: () => void;
  onOutdent?: () => void;
  onInsertLink: () => void;
  onOpenImageModal: () => void;
  onTriggerSlash: () => void;
  onOpenOutline: () => void;
  onOpenTableBuilder: () => void;
  onOpenTemplates: () => void;
  onOpenPdfStudio: () => void;
  onExportMd: () => void;
  onCopyMarkdown: () => void;
  onOpenRevisions: () => void;
  onClearContent: () => void;
}

export const MobileEditorToolbar: React.FC<MobileEditorToolbarProps> = ({
  onInsertBold,
  onInsertHighlight,
  onIndent,
  onOutdent,
  onInsertLink,
  onOpenImageModal,
  onTriggerSlash,
  onOpenOutline,
  onOpenTableBuilder,
  onOpenTemplates,
  onOpenPdfStudio,
  onExportMd,
  onCopyMarkdown,
  onOpenRevisions,
  onClearContent,
}) => {
  const [isOverflowOpen, setIsOverflowOpen] = useState(false);

  return (
    <>
      {/* Sticky Bottom Accessory Bar — Docked above mobile viewport / virtual keyboard */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200/80 dark:border-neutral-800 px-3 py-2 flex items-center justify-around shadow-lg safe-bottom font-sans">
        {/* 1. Bold */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onInsertBold}
          className="min-w-[44px] min-h-[44px] p-2 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
          title="Bold (**text**)"
        >
          <Bold className="w-4 h-4" />
          <span className="text-[9px] font-bold">Bold</span>
        </button>

        {/* 2. Highlight */}
        {onInsertHighlight && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onInsertHighlight}
            className="min-w-[44px] min-h-[44px] p-2 rounded-sm text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
            title="Highlight (==text==)"
          >
            <Highlighter className="w-4 h-4" />
            <span className="text-[9px] font-bold">HL</span>
          </button>
        )}

        {/* Outdent & Indent (Mobile Tab / Shift-Tab equivalent) */}
        {onOutdent && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onOutdent}
            className="min-w-[40px] min-h-[44px] p-1.5 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
            title="Outdent line / list"
          >
            <IndentDecrease className="w-4 h-4" />
            <span className="text-[9px] font-bold">Out</span>
          </button>
        )}
        {onIndent && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onIndent}
            className="min-w-[40px] min-h-[44px] p-1.5 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
            title="Indent line / list"
          >
            <IndentIncrease className="w-4 h-4" />
            <span className="text-[9px] font-bold">In</span>
          </button>
        )}

        {/* 3. Link */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onInsertLink}
          className="min-w-[44px] min-h-[44px] p-2 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
          title="Insert Link"
        >
          <Link2 className="w-4 h-4" />
          <span className="text-[9px] font-bold">Link</span>
        </button>

        {/* 4. Image */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onOpenImageModal}
          className="min-w-[44px] min-h-[44px] p-2 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
          title="Embed Image"
        >
          <ImageIcon className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
          <span className="text-[9px] font-bold">Image</span>
        </button>

        {/* 5. Slash Commands Trigger */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onTriggerSlash}
          className="min-w-[44px] min-h-[44px] p-2 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
          title="Slash Commands (/)"
        >
          <span className="w-4 h-4 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-[11px] font-mono font-bold leading-none flex items-center justify-center">/</span>
          <span className="text-[9px] font-bold">Slash</span>
        </button>

        {/* 6. More Overflow */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setIsOverflowOpen(true)}
          className="min-w-[44px] min-h-[44px] p-2 rounded-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-95 transition-colors duration-150 flex flex-col items-center justify-center gap-0.5 cursor-pointer font-sans"
          title="More Tools"
        >
          <MoreHorizontal className="w-4 h-4" />
          <span className="text-[9px] font-bold">More</span>
        </button>
      </div>

      {/* Overflow Bottom Sheet Drawer */}
      <AnimatePresence>
        {isOverflowOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end font-sans">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOverflowOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative z-10 w-full bg-white dark:bg-neutral-900 rounded-t-xl border-t border-neutral-200 dark:border-neutral-800 p-5 shadow-2xl space-y-4 max-h-[80vh] overflow-y-auto font-sans"
            >
              {/* Grab handle */}
              <div className="w-10 h-1 bg-neutral-300 dark:bg-neutral-700 rounded-full mx-auto" />

              <div className="flex items-center justify-between font-sans">
                <span className="font-bold text-sm text-neutral-950 dark:text-white font-sans">
                  Writing Studio &amp; Export
                </span>
                <button
                  onClick={() => setIsOverflowOpen(false)}
                  className="p-1.5 rounded-sm text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 font-sans">
                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onOpenPdfStudio();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <Printer className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">PDF Studio</span>
                  <span className="text-[10px] text-neutral-500">Themes &amp; print</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onExportMd();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <Download className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">Export .md</span>
                  <span className="text-[10px] text-neutral-500">Download file</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onCopyMarkdown();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <Copy className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">Copy Markdown</span>
                  <span className="text-[10px] text-neutral-500">To clipboard</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onOpenOutline();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <ListTree className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">Outline (TOC)</span>
                  <span className="text-[10px] text-neutral-500">H1–H6 Jump</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onOpenTableBuilder();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <Table2 className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">Table Builder</span>
                  <span className="text-[10px] text-neutral-500">Visual grid</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onOpenTemplates();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <LayoutTemplate className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">Templates</span>
                  <span className="text-[10px] text-neutral-500">8 Starters</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onOpenRevisions();
                  }}
                  className="p-3 rounded-md bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700 text-left flex flex-col gap-1 text-neutral-800 dark:text-neutral-200 font-sans cursor-pointer"
                >
                  <History className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
                  <span className="font-bold text-xs">Revisions</span>
                  <span className="text-[10px] text-neutral-500">Checkpoints</span>
                </button>

                <button
                  onClick={() => {
                    setIsOverflowOpen(false);
                    onClearContent();
                  }}
                  className="p-3 rounded-md bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-left flex flex-col gap-1 text-amber-700 dark:text-amber-400 font-sans cursor-pointer"
                >
                  <FileX className="w-5 h-5" />
                  <span className="font-bold text-xs">Clear Canvas</span>
                  <span className="text-[10px] opacity-75">Start fresh</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
