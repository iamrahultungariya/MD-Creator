import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Columns, 
  PenTool, 
  Eye, 
  ChevronDown, 
  FolderOpen, 
  Presentation,
  FolderTree,
  Download,
  FileText,
  Check,
  Cloud,
  CloudOff,
  HardDrive,
} from 'lucide-react';
import { ViewMode } from '../types';
import { DocumentMetadata, setDocumentLocalOnly } from '../../../db';
import { EditorMobileOverflowMenu } from './EditorMobileOverflowMenu';
import { EditorToolsMenu } from './EditorToolsMenu';
import { useAuthStore, isUserPro } from '../../../stores/useAuthStore';
import { useCheckoutModalStore } from '../../../stores/useCheckoutModalStore';

interface EditorHeaderProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  title: string;
  setTitle: (title: string) => void;
  content: string;
  isSaved: boolean;
  isSaving: boolean;
  isOffline?: boolean;
  executeSave: (content: string, title: string) => void;
  docMetadata: DocumentMetadata | null;
  onOpenSwitcher: () => void;
  onOpenDrawer: () => void;
  onOpenPdfStudio: () => void;
  onOpenExportModal?: () => void;
  isAdmin?: boolean;
  onOpenTableBuilder: () => void;
  onOpenImageModal?: () => void;
  onOpenOutline: () => void;
  onOpenTemplates: () => void;
  onOpenRevisions: () => void;
  onOpenSprintPopover: () => void;
  onExportMd: () => void;
  onExportDocx?: () => void;
  onCopyMarkdown: () => void;
  onClearContent: () => void;
  onDeleteCurrentDoc: () => void;
  isToolsMenuOpen: boolean;
  setIsToolsMenuOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  isExportMenuOpen?: boolean;
  setIsExportMenuOpen?: (open: boolean | ((prev: boolean) => boolean)) => void;
  onOpenPublish?: () => void;
  onOpenLocalFolder?: () => void;
  onOpenAuth?: () => void;
  mobileTab?: 'edit' | 'preview';
  onSelectMobileTab?: (tab: 'edit' | 'preview') => void;
  onToast?: (message: string) => void;
}

interface ModeOptionItem {
  id: ViewMode;
  mode: ViewMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_MODE_OPTIONS: ModeOptionItem[] = [
  { id: 'split', mode: 'split', label: 'Split Mode', desc: 'Editor & Live Preview', icon: Columns },
  { id: 'write', mode: 'write', label: 'Writing Mode', desc: 'Distraction-free canvas', icon: PenTool },
  { id: 'read', mode: 'read', label: 'Reader Mode', desc: 'Eye-comfort reading view', icon: Eye },
  { id: 'present', mode: 'present', label: 'Presentation Deck', desc: 'Interactive slide deck', icon: Presentation },
];

export const EditorHeader: React.FC<EditorHeaderProps> = React.memo(({
  viewMode,
  setViewMode,
  title: _title,
  setTitle: _setTitle,
  content: _content,
  isSaved,
  isSaving,
  isOffline = false,
  executeSave: _executeSave,
  docMetadata,
  onOpenSwitcher,
  onOpenDrawer,
  onOpenPdfStudio,
  onOpenExportModal,
  isAdmin,
  onOpenTableBuilder,
  onOpenImageModal,
  onOpenOutline,
  onOpenTemplates,
  onOpenRevisions,
  onOpenSprintPopover,
  onExportMd: _onExportMd,
  onExportDocx,
  onCopyMarkdown: _onCopyMarkdown,
  onClearContent,
  onDeleteCurrentDoc,
  isToolsMenuOpen,
  setIsToolsMenuOpen,
  isExportMenuOpen: _isExportMenuOpen,
  setIsExportMenuOpen: _setIsExportMenuOpen,
  onOpenPublish,
  onOpenLocalFolder,
  onOpenAuth: _onOpenAuth,
  mobileTab: _mobileTab = 'edit',
  onSelectMobileTab: _onSelectMobileTab,
  onToast,
}) => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [isFilesMenuOpen, setIsFilesMenuOpen] = useState(false);
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isOverflowMenuOpen, setIsOverflowMenuOpen] = useState(false);

  // Close open header dropdowns on Escape
  useEffect(() => {
    if (!isFilesMenuOpen && !isModeMenuOpen && !isOverflowMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFilesMenuOpen(false);
        setIsModeMenuOpen(false);
        setIsOverflowMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFilesMenuOpen, isModeMenuOpen, isOverflowMenuOpen]);

  // Compute active mode badge label and icon for current view
  let currentModeLabel = 'Split';
  let CurrentModeIcon: React.ComponentType<{ className?: string }> = Columns;

  if (viewMode === 'write') {
    currentModeLabel = 'Write';
    CurrentModeIcon = PenTool;
  } else if (viewMode === 'read') {
    currentModeLabel = 'Read';
    CurrentModeIcon = Eye;
  } else if (viewMode === 'present') {
    currentModeLabel = 'Present';
    CurrentModeIcon = Presentation;
  }

  const handleSelectMode = (opt: ModeOptionItem) => {
    setViewMode(opt.mode);
    setIsModeMenuOpen(false);
  };

  const isModeSelected = (opt: ModeOptionItem) => {
    return opt.mode === viewMode;
  };

  const handleToggleLocalOnly = async () => {
    if (!docMetadata) return;
    const newLocalOnly = !docMetadata.isLocalOnly;
    if (!newLocalOnly && !isUserPro(user)) {
      onToast?.('🔒 Pro Studio required for multi-device cloud sync.');
      useCheckoutModalStore.getState().openCheckout('pro_monthly');
      return;
    }
    await setDocumentLocalOnly(docMetadata.id, newLocalOnly);
    onToast?.(
      newLocalOnly
        ? 'Document set to Local Only (Cloud sync paused)'
        : 'Cloud Sync enabled for this document'
    );
  };

  return (
    <div className="shrink-0 select-none z-30 no-print">
      {/* Primary Header Row */}
      <header className="h-14 border-b border-neutral-200/80 dark:border-neutral-800/80 px-3 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-white dark:bg-neutral-900">
        
        {/* Zone 1 (Left): Back to Documents & Compact Status Indicator */}
        <div className="justify-self-start flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            onClick={() => navigate('/documents')}
            className="h-8 px-2.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0 shadow-2xs font-sans"
            title="Back to Documents Library"
            aria-label="Back to Documents Library"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Docs</span>
          </button>

          <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 shrink-0" />

          {/* Compact 3-State Status Indicator: Cloud (Green), Local Saved (Green), Unsaved/Saving (Orange) */}
          {user?.id && !docMetadata?.isLocalOnly ? (
            <button
              type="button"
              onClick={handleToggleLocalOnly}
              className={`h-8 w-8 md:w-auto md:px-2.5 rounded-lg text-[11px] font-semibold transition-colors font-sans cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5 border ${
                isSaving || !isSaved
                  ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20'
                  : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'
              }`}
              title={
                isSaving || !isSaved
                  ? `Saving & syncing to cloud (${user.email})...`
                  : `Cloud Synced (${user.email}) • Click to switch to Local Only`
              }
              aria-label={isSaving || !isSaved ? 'Syncing to cloud' : 'Cloud synced'}
            >
              <Cloud className={`w-3.5 h-3.5 shrink-0 ${isSaving || !isSaved ? 'animate-pulse' : ''}`} />
              <span className="hidden md:inline">{isSaving || !isSaved ? 'Syncing' : 'Synced'}</span>
            </button>
          ) : (
            <div
              className={`h-8 w-8 md:w-auto md:px-2.5 rounded-lg text-[11px] font-semibold transition-colors font-sans shrink-0 inline-flex items-center justify-center gap-1.5 border ${
                isSaving || !isSaved
                  ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
                  : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
              }`}
              title={
                isSaving || !isSaved
                  ? 'Unsaved changes — saving locally...'
                  : isOffline
                    ? 'Offline storage active — Saved locally'
                    : 'Saved locally on this device'
              }
              aria-label={isSaving || !isSaved ? 'Saving locally' : 'Saved locally'}
            >
              <HardDrive className={`w-3.5 h-3.5 shrink-0 ${isSaving || !isSaved ? 'animate-pulse' : ''}`} />
              <span className="hidden md:inline">{isSaving || !isSaved ? 'Saving' : 'Local'}</span>
            </div>
          )}
        </div>

        {/* Zone 2 (Center): Centered Mode Selector Dropdown */}
        <div className="justify-self-center relative">
          <button
            onClick={() => {
              setIsModeMenuOpen((prev) => !prev);
              setIsFilesMenuOpen(false);
              setIsToolsMenuOpen(false);
              setIsOverflowMenuOpen(false);
            }}
            className="h-8 px-2.5 sm:px-3 rounded-lg border border-neutral-200/90 dark:border-neutral-800 bg-neutral-50/90 hover:bg-neutral-100 dark:bg-neutral-800/80 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-900 dark:text-neutral-100 shadow-2xs transition-colors duration-150 cursor-pointer flex items-center gap-1.5 font-sans select-none active:translate-y-[1px]"
            title="Switch Active Mode (Ctrl+M or Alt+M)"
            aria-label="Switch Active Workspace Mode"
          >
            <CurrentModeIcon className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
            <span className="font-semibold text-xs tracking-tight">
              <span className="sm:hidden">{currentModeLabel}</span>
              <span className="hidden sm:inline">{viewMode === 'split' ? 'Split View' : `${currentModeLabel} Mode`}</span>
            </span>
            <kbd className="hidden md:inline-block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700/70 px-1.5 py-0.2 rounded-md shadow-2xs font-mono">
              Ctrl+M
            </kbd>
            <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-150 ${isModeMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isModeMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsModeMenuOpen(false)} />
              <div className="absolute left-1/2 -translate-x-1/2 mt-1.5 w-56 sm:w-64 max-w-[calc(100vw-2rem)] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-1 z-50 text-xs animate-in fade-in zoom-in-95 duration-150 space-y-0.5 font-sans">
                <div className="px-2.5 py-1 text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 font-sans flex items-center justify-between">
                  <span>Workspace Modes</span>
                  <kbd className="hidden sm:inline-block text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700/70 px-1.5 py-0.2 rounded-md shadow-2xs font-sans">
                    Alt+M
                  </kbd>
                </div>

                {ALL_MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = isModeSelected(opt);

                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSelectMode(opt)}
                      className={`w-full text-left px-2 py-1.5 rounded-lg flex items-center justify-between transition-colors duration-150 cursor-pointer font-sans ${
                        isSelected
                          ? 'bg-brand-50/80 dark:bg-brand-950/40 text-neutral-950 dark:text-white font-semibold border border-brand-200/70 dark:border-brand-800/60 shadow-2xs'
                          : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-6 h-6 sm:w-7 sm:h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-brand-500 text-white shadow-2xs'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                        </div>
                        <div className="min-w-0">
                          <div className={`font-semibold text-[11px] sm:text-xs truncate ${isSelected ? 'text-brand-900 dark:text-brand-100' : ''}`}>
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-neutral-500 dark:text-neutral-400 font-normal truncate">
                            {opt.desc}
                          </div>
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0 ml-1.5" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Zone 3 (Right): Consolidated Desktop Cluster OR Mobile Overflow Button */}
        <div className="justify-self-end flex items-center gap-1.5 sm:gap-2">
          {/* Mobile-Only Overflow Menu */}
          <EditorMobileOverflowMenu
            isOpen={isOverflowMenuOpen}
            setIsOpen={setIsOverflowMenuOpen}
            onBeforeOpen={() => {
              setIsModeMenuOpen(false);
              setIsFilesMenuOpen(false);
              setIsToolsMenuOpen(false);
            }}
            onOpenSwitcher={onOpenSwitcher}
            onOpenLocalFolder={onOpenLocalFolder}
            onOpenPublish={onOpenPublish}
            onOpenDrawer={onOpenDrawer}
            onOpenPdfStudio={onOpenPdfStudio}
            onOpenOutline={onOpenOutline}
            onOpenTableBuilder={onOpenTableBuilder}
            onOpenImageModal={onOpenImageModal}
            onOpenTemplates={onOpenTemplates}
            onOpenRevisions={onOpenRevisions}
            onOpenSprintPopover={onOpenSprintPopover}
            onClearContent={onClearContent}
            onDeleteCurrentDoc={onDeleteCurrentDoc}
          />

          {/* Desktop Right Cluster (Hidden on mobile) */}
          <div className="hidden sm:flex items-center gap-2 sm:gap-2.5">
            {/* Files Dropdown (Document Switcher & Vault) */}
            <div className="relative">
              <button
                onClick={() => {
                  setIsFilesMenuOpen((prev) => !prev);
                  setIsModeMenuOpen(false);
                  setIsToolsMenuOpen(false);
                }}
                className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shadow-2xs font-sans ${
                  isFilesMenuOpen
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-transparent shadow-xs'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200'
                }`}
                title="Open documents or local vault folder"
              >
                <FolderOpen className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                <span>Files</span>
                <ChevronDown className={`w-3 h-3 text-neutral-400 transition-transform duration-150 ${isFilesMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isFilesMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsFilesMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl p-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150 space-y-0.5 font-sans">
                    <div className="px-3 py-1.5 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 font-sans">
                      File Operations
                    </div>

                    {docMetadata && user?.id && (
                      <button
                        onClick={() => {
                          setIsFilesMenuOpen(false);
                          handleToggleLocalOnly();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
                      >
                        <div className="flex items-center gap-2.5">
                          {docMetadata.isLocalOnly ? (
                            <CloudOff className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <Cloud className="w-4 h-4 text-emerald-500 shrink-0" />
                          )}
                          <div>
                            <div className="font-semibold text-neutral-900 dark:text-white">
                              {docMetadata.isLocalOnly ? 'Enable Cloud Sync' : 'Make Local Only'}
                            </div>
                            <div className="text-[10px] text-neutral-500">
                              {docMetadata.isLocalOnly ? 'Sync to Supabase cloud' : 'Keep private on this device'}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-medium text-neutral-400">
                          {docMetadata.isLocalOnly ? 'Local' : 'Cloud'}
                        </span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setIsFilesMenuOpen(false);
                        onOpenSwitcher();
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
                    >
                      <div className="flex items-center gap-2.5">
                        <FolderOpen className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                        <div>
                          <div className="font-semibold text-neutral-900 dark:text-white">Open Switcher</div>
                          <div className="text-[10px] text-neutral-500">Search and open any document</div>
                        </div>
                      </div>
                      <kbd className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700/70 px-1.5 py-0.5 rounded-md shadow-2xs font-sans">Ctrl+O</kbd>
                    </button>

                    {onOpenLocalFolder && (
                      <button
                        onClick={() => {
                          setIsFilesMenuOpen(false);
                          onOpenLocalFolder();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
                      >
                        <div className="flex items-center gap-2.5">
                          <FolderTree className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                          <div>
                            <div className="font-semibold text-neutral-900 dark:text-white">Local Vault / Folder</div>
                            <div className="text-[10px] text-neutral-500">Open markdown from your disk</div>
                          </div>
                        </div>
                        <span className="text-[10px] font-medium text-neutral-400">Disk</span>
                      </button>
                    )}

                    {onOpenExportModal && (
                      <button
                        onClick={() => {
                          setIsFilesMenuOpen(false);
                          onOpenExportModal();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
                      >
                        <div className="flex items-center gap-2.5">
                          <Download className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
                          <div>
                            <div className="font-semibold text-neutral-900 dark:text-white">Export Document...</div>
                            <div className="text-[10px] text-neutral-500">PDF, Word (.docx), Markdown &amp; HTML</div>
                          </div>
                        </div>
                        <kbd className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/70 dark:border-neutral-700/70 px-1.5 py-0.5 rounded-md shadow-2xs font-sans">Ctrl+E</kbd>
                      </button>
                    )}

                    {onExportDocx && (
                      <button
                        onClick={() => {
                          setIsFilesMenuOpen(false);
                          onExportDocx();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between text-neutral-700 dark:text-neutral-300 cursor-pointer group transition-colors font-sans"
                      >
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                          <div>
                            <div className="font-semibold text-neutral-900 dark:text-white">Export Word (.docx)</div>
                            <div className="text-[10px] text-neutral-500">Download formatted .docx file</div>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono font-semibold text-brand-600 dark:text-brand-400">DOCX</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Quick Export Modal Trigger (PDF, DOCX, MD, HTML) */}
            {onOpenExportModal && (
              <button
                onClick={onOpenExportModal}
                className="hidden lg:flex w-8 h-8 rounded-lg border border-neutral-200/80 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors text-xs font-semibold cursor-pointer items-center justify-center shadow-2xs"
                title="Export Document — PDF, Word (.docx), Markdown, HTML (Ctrl+E)"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Consolidated Tools & Studio Dropdown Menu */}
            <EditorToolsMenu
              isOpen={isToolsMenuOpen}
              setIsOpen={setIsToolsMenuOpen}
              onBeforeOpen={() => {
                setIsFilesMenuOpen(false);
                setIsModeMenuOpen(false);
              }}
              onOpenPublish={onOpenPublish}
              onOpenPdfStudio={onOpenPdfStudio}
              onOpenExportModal={onOpenExportModal}
              onExportDocx={onExportDocx}
              onOpenOutline={onOpenOutline}
              onOpenRevisions={onOpenRevisions}
              onOpenDrawer={onOpenDrawer}
              isAdmin={isAdmin}
              onOpenTableBuilder={onOpenTableBuilder}
              onOpenImageModal={onOpenImageModal}
              onOpenTemplates={onOpenTemplates}
              onOpenSprintPopover={onOpenSprintPopover}
              onClearContent={onClearContent}
              onDeleteCurrentDoc={onDeleteCurrentDoc}
            />
          </div>
        </div>
      </header>
    </div>
  );
});

EditorHeader.displayName = 'EditorHeader';
