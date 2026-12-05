import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Copy, Pin, Trash2, RotateCcw, Clock, MoreVertical, Check, Pencil, Cloud, CloudOff, X } from 'lucide-react';
import { DocumentMetadata, setDocumentLocalOnly } from '../../db';
import { formatRelativeTime } from '../../utils/dateUtils';

export interface DocumentGridCardProps {
  doc: DocumentMetadata;
  currentTab: 'active' | 'trash';
  onOpen: (id: string) => void;
  onDuplicate: (e: React.MouseEvent, id: string) => void;
  onTogglePin: (e: React.MouseEvent, id: string) => void;
  onDelete: (e: React.MouseEvent, id: string, title: string) => void;
  onRestore: (e: React.MouseEvent, id: string) => void;
  onRename?: (id: string, newTitle: string) => void;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
}

export const DocumentGridCard: React.FC<DocumentGridCardProps> = React.memo(({
  doc,
  currentTab,
  onOpen,
  onDuplicate,
  onTogglePin,
  onDelete,
  onRestore,
  onRename,
  isSelectionMode = false,
  isSelected = false,
  onToggleSelect,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameTitle, setRenameTitle] = useState(doc.title);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRenameTitle(doc.title);
  }, [doc.title]);

  const handleConfirmRename = () => {
    const trimmed = renameTitle.trim();
    if (trimmed && trimmed !== doc.title) {
      onRename?.(doc.id, trimmed);
    }
    setIsRenaming(false);
  };

  // Close mobile micro-popover on outside click
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  return (
    <div
      onClick={() => {
        if (isSelectionMode) {
          onToggleSelect?.(doc.id);
        } else if (currentTab === 'trash') {
          onRestore({ stopPropagation: () => {} } as any, doc.id);
        } else {
          onOpen(doc.id);
        }
      }}
      className={`group relative p-6 rounded-xl bg-white dark:bg-neutral-900 border cursor-pointer select-none active:translate-y-[1px] transition-[border-color,box-shadow] duration-150 flex flex-col justify-between h-full ${
        isSelected
          ? 'border-brand-500 ring-2 ring-brand-500/30 dark:border-brand-500'
          : doc.isPinned && currentTab === 'active'
          ? 'border-amber-400/60 dark:border-amber-500/40 ring-1 ring-amber-400/20 shadow-2xs hover:border-amber-400 dark:hover:border-amber-500'
          : currentTab === 'trash'
          ? 'border-red-200/50 dark:border-red-950/50 shadow-2xs'
          : 'border-neutral-200/80 dark:border-neutral-800/80 shadow-2xs hover:border-neutral-300/90 dark:hover:border-neutral-700/90'
      }`}
    >
      <div>
        {/* Card Header: Icon, Title & Reveal-on-Hover Action Dock / Mobile Menu */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 font-sans">
            {isSelectionMode ? (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect?.(doc.id);
                }}
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-brand-600 border-brand-600 text-white shadow-2xs'
                    : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-transparent'
                }`}
              >
                <Check className={`w-3 h-3 stroke-[2.5] ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
              </div>
            ) : (
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  currentTab === 'trash'
                    ? 'bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border border-neutral-200/60 dark:border-neutral-700/60'
                }`}
              >
                <FileText className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-sm text-neutral-950 dark:text-white truncate" title={doc.title}>
                {doc.title}
              </h3>
            </div>
          </div>

          {/* Right Header: Amber Pinned Badge, Desktop Hover Actions, and Mobile 3-Dots Menu */}
          <div className="flex items-center gap-1.5 shrink-0" ref={mobileMenuRef}>
            {/* Glowing Amber Pin Badge when pinned and not hovered */}
            {doc.isPinned && currentTab === 'active' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 shadow-2xs font-sans">
                <Pin className="w-2.5 h-2.5 fill-current" />
                <span>Pinned</span>
              </span>
            )}

            {/* Local Only storage badge */}
            {doc.isLocalOnly && currentTab === 'active' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700 shadow-2xs font-sans">
                <CloudOff className="w-2.5 h-2.5" />
                <span>Local Only</span>
              </span>
            )}

            {/* Desktop Action Buttons: Always visible for discoverability & touch */}
            <div
              className="hidden sm:flex items-center gap-1 transition-opacity duration-150 opacity-75 group-hover:opacity-100"
            >
              {currentTab === 'active' ? (
                <>
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation();
                      await setDocumentLocalOnly(doc.id, !doc.isLocalOnly);
                    }}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      doc.isLocalOnly
                        ? 'text-amber-500 hover:bg-amber-500/10'
                        : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                    title={doc.isLocalOnly ? 'Local Only (Paused cloud sync). Click to enable sync.' : 'Cloud Synced. Click to make Local Only.'}
                  >
                    {doc.isLocalOnly ? <CloudOff className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsRenaming(true);
                      setRenameTitle(doc.title);
                    }}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    title="Rename document"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onDuplicate(e, doc.id)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    title="Duplicate / Clone document"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onTogglePin(e, doc.id)}
                    className={`p-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                      doc.isPinned
                        ? 'text-amber-500 dark:text-amber-400 hover:bg-amber-500/10'
                        : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                    title={doc.isPinned ? 'Unpin from top' : 'Pin to top'}
                  >
                    <Pin className={`w-3.5 h-3.5 ${doc.isPinned ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onDelete(e, doc.id, doc.title)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="Move to Recycle Bin"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={(e) => onRestore(e, doc.id)}
                    className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Restore document to library"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onDelete(e, doc.id, doc.title)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="Permanently delete forever"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>

            {/* Mobile Touch Micro-Interaction: 3-Dots Button & Popover */}
            <div className="relative sm:hidden">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMobileMenuOpen((prev) => !prev);
                }}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  isMobileMenuOpen
                    ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-white'
                    : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
                title="Document actions"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {/* Mobile Micro-Popover Menu */}
              {isMobileMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-1.5 z-50 min-w-[165px] p-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl duration-150 font-sans text-left"
                  onClick={(e) => e.stopPropagation()}
                >
                  {currentTab === 'active' ? (
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          await setDocumentLocalOnly(doc.id, !doc.isLocalOnly);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                      >
                        {doc.isLocalOnly ? (
                          <>
                            <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Enable Cloud Sync</span>
                          </>
                        ) : (
                          <>
                            <CloudOff className="w-3.5 h-3.5 text-amber-500" />
                            <span>Make Local Only</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          onTogglePin(e, doc.id);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          doc.isPinned
                            ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
                            : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <Pin className={`w-3.5 h-3.5 ${doc.isPinned ? 'fill-current' : ''}`} />
                        <span>{doc.isPinned ? 'Unpin Note' : 'Pin to Top'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          setIsRenaming(true);
                          setRenameTitle(doc.title);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Rename Note</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          onDuplicate(e, doc.id);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplicate Note</span>
                      </button>

                      <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          onDelete(e, doc.id, doc.title);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Move to Trash</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          onRestore(e, doc.id);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore Note</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMobileMenuOpen(false);
                          onDelete(e, doc.id, doc.title);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Forever</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2-3 Line Snippet Preview with relaxed typography */}
        <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-3 leading-relaxed mb-4 font-normal">
          {doc.snippet || 'Start writing with Markdown...'}
        </p>
      </div>

      <div>
        {/* Modern Minimal Tags Pills */}
        {doc.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {doc.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100/80 dark:bg-neutral-800/70 text-neutral-700 dark:text-neutral-300 border border-neutral-200/70 dark:border-neutral-700/60"
              >
                <span className="text-neutral-400 dark:text-neutral-500">#</span>
                <span>{tag}</span>
              </span>
            ))}
            {doc.tags.length > 5 && (
              <span
                title={doc.tags.slice(5).map((t) => `#${t}`).join(', ')}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200/70 dark:border-neutral-700/60 cursor-help"
              >
                +{doc.tags.length - 5} more
              </span>
            )}
          </div>
        )}

        {/* Card Footer: Relative Time Pill & Word Count */}
        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-[11px] text-neutral-400 dark:text-neutral-500">
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-3 h-3 text-neutral-400" />
            <span>{formatRelativeTime(doc.updatedAt)}</span>
          </span>
          <span className="font-sans font-medium">{doc.wordCount} words</span>
        </div>
      </div>

      {/* Dedicated Spacious Rename Modal */}
      {isRenaming &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs font-sans"
            onClick={(e) => {
              e.stopPropagation();
              setIsRenaming(false);
              setRenameTitle(doc.title);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`rename-title-${doc.id}`}
              className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-neutral-800">
                <h3
                  id={`rename-title-${doc.id}`}
                  className="text-sm font-semibold text-neutral-950 dark:text-white"
                >
                  Rename Document
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsRenaming(false);
                    setRenameTitle(doc.title);
                  }}
                  className="w-7 h-7 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close rename modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConfirmRename();
                }}
                className="p-5 space-y-4"
              >
                <div className="space-y-2">
                  <label
                    htmlFor={`rename-input-${doc.id}`}
                    className="block text-xs font-medium text-neutral-600 dark:text-neutral-400"
                  >
                    Document name
                  </label>
                  <input
                    id={`rename-input-${doc.id}`}
                    ref={inputRef}
                    type="text"
                    value={renameTitle}
                    onChange={(e) => setRenameTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        setIsRenaming(false);
                        setRenameTitle(doc.title);
                      }
                    }}
                    placeholder="Enter document name..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 focus:border-neutral-900 dark:focus:border-neutral-200 focus:outline-none text-sm text-neutral-950 dark:text-white transition-colors"
                    autoFocus
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRenaming(false);
                      setRenameTitle(doc.title);
                    }}
                    className="h-9 px-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-colors cursor-pointer inline-flex items-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!renameTitle.trim()}
                    className="h-9 px-4 rounded-lg bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-neutral-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 inline-flex items-center"
                  >
                    Save Name
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
});

DocumentGridCard.displayName = 'DocumentGridCard';
