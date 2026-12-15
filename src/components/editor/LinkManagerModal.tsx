import React, { useMemo, useState } from 'react';
import { X, Link2, AlertTriangle, ArrowRightLeft, Trash2, Hash, BookOpen } from 'lucide-react';
import {
  analyzeLinksAndReferences,
  convertInlineToReferenceLink,
  convertReferenceToInlineLink,
  removeUnusedReferenceDefinitions,
  renameHeadingAndUpdateLinks,
} from '../../features/editor/services/linkManager';

interface LinkManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  onApplyContent: (nextContent: string) => void;
  onJumpToLine: (lineNumber: number) => void;
}

type ManagerTab = 'links' | 'references' | 'headings' | 'footnotes';

export const LinkManagerModal: React.FC<LinkManagerModalProps> = ({
  isOpen,
  onClose,
  content,
  onApplyContent,
  onJumpToLine,
}) => {
  const [activeTab, setActiveTab] = useState<ManagerTab>('links');
  const [editingHeadingLine, setEditingHeadingLine] = useState<number | null>(null);
  const [headingDraft, setHeadingDraft] = useState('');

  const analysis = useMemo(() => analyzeLinksAndReferences(content), [content]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-brand-500" />
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Link &amp; Reference Manager
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 cursor-pointer"
            aria-label="Close Link Manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary & Tabs */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-xs">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'links', label: `Links (${analysis.links.length})` },
                { id: 'references', label: `References (${analysis.references.length})` },
                { id: 'headings', label: `Headings (${analysis.headings.length})` },
                { id: 'footnotes', label: `Footnotes (${analysis.footnotes.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[10px]">
            {analysis.brokenInternalCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-medium">
                {analysis.brokenInternalCount} broken
              </span>
            )}
            {analysis.duplicateUrls.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium">
                {analysis.duplicateUrls.length} duplicate URL{analysis.duplicateUrls.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs">
          {activeTab === 'links' && (
            <>
              {analysis.links.length === 0 ? (
                <p className="text-center py-8 text-neutral-500">No links found in this document.</p>
              ) : (
                analysis.links.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/30"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToLine(link.line);
                            onClose();
                          }}
                          className="font-mono text-[10px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                        >
                          Ln {link.line}
                        </button>
                        <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {link.text}
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-neutral-200/70 dark:bg-neutral-800 text-[10px] text-neutral-600 dark:text-neutral-400">
                          {link.kind}
                        </span>
                        {link.isBrokenInternal && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px]">
                            <AlertTriangle className="w-2.5 h-2.5" /> Broken anchor
                          </span>
                        )}
                        {link.isDuplicateUrl && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px]">
                            Duplicate URL
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {link.url || '(missing target)'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const next =
                          link.kind === 'inline'
                            ? convertInlineToReferenceLink(content, link.from, link.to)
                            : convertReferenceToInlineLink(content, link.from, link.to);
                        if (next !== content) onApplyContent(next);
                      }}
                      className="shrink-0 flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] text-neutral-700 dark:text-neutral-300 cursor-pointer"
                      title={
                        link.kind === 'inline'
                          ? 'Convert to Reference Link'
                          : 'Convert to Inline Link'
                      }
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      {link.kind === 'inline' ? 'To Ref' : 'To Inline'}
                    </button>
                  </div>
                ))
              )}
            </>
          )}

          {activeTab === 'references' && (
            <>
              {analysis.unusedReferenceCount > 0 && (
                <div className="flex items-center justify-between p-2.5 rounded border border-amber-500/30 bg-amber-500/10 mb-2">
                  <span className="text-[11px] text-amber-700 dark:text-amber-300">
                    {analysis.unusedReferenceCount} unused reference definition(s) found.
                  </span>
                  <button
                    type="button"
                    onClick={() => onApplyContent(removeUnusedReferenceDefinitions(content))}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-amber-600 text-white text-[11px] font-medium hover:bg-amber-700 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove Unused
                  </button>
                </div>
              )}
              {analysis.references.length === 0 ? (
                <p className="text-center py-8 text-neutral-500">No reference definitions found.</p>
              ) : (
                analysis.references.map((ref) => (
                  <div
                    key={`${ref.refId}-${ref.line}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-neutral-200 dark:border-neutral-800"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToLine(ref.line);
                            onClose();
                          }}
                          className="font-mono text-[10px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                        >
                          Ln {ref.line}
                        </button>
                        <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                          [{ref.refId}]
                        </span>
                        {ref.isUnused && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px]">
                            Unused
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-neutral-500 truncate mt-0.5">{ref.url}</p>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {activeTab === 'headings' && (
            <>
              {analysis.headings.length === 0 ? (
                <p className="text-center py-8 text-neutral-500">No headings found in this document.</p>
              ) : (
                analysis.headings.map((h) => (
                  <div
                    key={`${h.slug}-${h.line}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-neutral-200 dark:border-neutral-800"
                  >
                    <div className="min-w-0 flex-1">
                      {editingHeadingLine === h.line ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={headingDraft}
                            onChange={(e) => setHeadingDraft(e.target.value)}
                            className="flex-1 px-2 py-1 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-xs"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = renameHeadingAndUpdateLinks(content, h.line, headingDraft);
                              if (next !== content) onApplyContent(next);
                              setEditingHeadingLine(null);
                            }}
                            className="px-2 py-1 rounded bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-[11px] font-medium cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingHeadingLine(null)}
                            className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <Hash className="w-3 h-3 text-neutral-400" />
                            <span className="font-mono text-[10px] text-neutral-500">H{h.level}</span>
                            <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                              {h.text}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono text-neutral-500 mt-0.5">#{h.slug}</p>
                        </>
                      )}
                    </div>

                    {editingHeadingLine !== h.line && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHeadingLine(h.line);
                          setHeadingDraft(h.text);
                        }}
                        className="shrink-0 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] cursor-pointer"
                      >
                        Rename
                      </button>
                    )}
                  </div>
                ))
              )}
            </>
          )}

          {activeTab === 'footnotes' && (
            <>
              {analysis.footnotes.length === 0 ? (
                <p className="text-center py-8 text-neutral-500">No footnotes found in this document.</p>
              ) : (
                analysis.footnotes.map((fn, idx) => (
                  <div
                    key={`${fn.id}-${fn.line}-${idx}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-neutral-200 dark:border-neutral-800"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-neutral-400" />
                      <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                        [^{fn.id}]
                      </span>
                      <span className="text-[11px] text-neutral-500">used at Ln {fn.line}</span>
                      {!fn.hasDefinition && (
                        <span className="px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px]">
                          Missing definition
                        </span>
                      )}
                    </div>
                    {fn.definitionLine && (
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToLine(fn.definitionLine!);
                          onClose();
                        }}
                        className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] cursor-pointer"
                      >
                        Jump to Def (Ln {fn.definitionLine})
                      </button>
                    )}
                  </div>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
