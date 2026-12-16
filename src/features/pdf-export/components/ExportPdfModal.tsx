import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Printer, Download, X, ZoomIn, ZoomOut, Loader2, Eye, Sliders, AlertCircle } from 'lucide-react';
import {
  PdfPreset,
  FontFamily,
  PageSize,
  MarginSize,
  PdfTheme,
  PdfConfigState,
  ExportPdfModalProps,
  TocItem
} from '../types';
import { executePdfPrint } from '../services/pdfPrintService';
import {
  compileMarkdownToPdf,
  downloadCompiledPdfBytes,
  useTypstPdfPreview,
} from '../services/typstPdfEngine';
import { PdfExportSidebar } from './PdfExportSidebar';
import { PdfExportPreview } from './PdfExportPreview';
import { PdfJsCanvasPreview } from './PdfJsCanvasPreview';
import { ModalPortal } from '../../../components/common/ModalPortal';

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({
  isOpen,
  onClose,
  documentTitle,
  documentContent,
}) => {
  // Mobile Tab State ('preview' | 'settings')
  const [mobileTab, setMobileTab] = useState<'preview' | 'settings'>('preview');

  // Document Theme Isolation ('light' | 'dark', defaults to 'light')
  const [pdfTheme, setPdfTheme] = useState<PdfTheme>('light');

  // Preset & Typography state
  const [preset, setPreset] = useState<PdfPreset>('editorial');
  const [fontFamily, setFontFamily] = useState<FontFamily>('sans');
  const [accentColor, setAccentColor] = useState<string>('#8257F5');
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [margins, setMargins] = useState<MarginSize>('normal');

  // Structural Toggles
  const [includeCoverPage, setIncludeCoverPage] = useState<boolean>(false);
  const [coverSubtitle, setCoverSubtitle] = useState<string>('Technical Architecture & Specifications');
  const [coverAuthor, setCoverAuthor] = useState<string>('Engineering Team');
  const [coverOrg, setCoverOrg] = useState<string>('WriterMD Publishing');

  const [includeToc, setIncludeToc] = useState<boolean>(false);
  const [includePageNumbers, setIncludePageNumbers] = useState<boolean>(true);
  const [watermarkText, setWatermarkText] = useState<string>('');

  // Preview zoom: Default to 45% on mobile to fit screen width, 85% on desktop
  const [zoomLevel, setZoomLevel] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      return 45;
    }
    return 85;
  });

  const handleFitWidth = useCallback(() => {
    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 390;
    const targetWidth = pageSize === 'letter' ? 816 : 794;
    const availableWidth = screenWidth < 640 ? screenWidth - 28 : Math.min(screenWidth - 460, 900);
    const calculated = Math.round((availableWidth / targetWidth) * 100);
    setZoomLevel(Math.max(30, Math.min(125, calculated)));
  }, [pageSize]);

  // Direct download state & progress
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<{ percent: number; message: string } | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const pdfConfig = useMemo<PdfConfigState>(
    () => ({
      preset,
      fontFamily,
      accentColor,
      pageSize,
      margins,
      includeCoverPage,
      coverSubtitle,
      coverAuthor,
      coverOrg,
      includeToc,
      includePageNumbers,
      watermarkText,
      pdfTheme,
    }),
    [
      preset,
      fontFamily,
      accentColor,
      pageSize,
      margins,
      includeCoverPage,
      coverSubtitle,
      coverAuthor,
      coverOrg,
      includeToc,
      includePageNumbers,
      watermarkText,
      pdfTheme,
    ],
  );

  const typstPreview = useTypstPdfPreview(isOpen, documentTitle, documentContent, pdfConfig);

  // Extract Table of Contents from markdown headings (H1, H2, H3), ignoring fenced code blocks
  const tableOfContents = useMemo<TocItem[]>(() => {
    const strippedFences = documentContent.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, '');
    const headingRegex = /^(#{1,3})\s+(.+)$/gm;
    const items: TocItem[] = [];
    let match;
    while ((match = headingRegex.exec(strippedFences)) !== null) {
      items.push({
        level: match[1].length,
        title: match[2].trim(),
      });
    }
    return items;
  }, [documentContent]);

  // Preset switch handler
  const handleSelectPreset = useCallback((p: PdfPreset) => {
    setPreset(p);
    if (p === 'editorial') {
      setFontFamily('sans');
      setAccentColor('#8257F5');
      setMargins('normal');
      setIncludeCoverPage(false);
      setIncludeToc(false);
    } else if (p === 'technical') {
      setFontFamily('mono');
      setAccentColor('#0f172a');
      setMargins('compact');
      setIncludeCoverPage(false);
      setIncludeToc(true);
    } else if (p === 'academic') {
      setFontFamily('serif');
      setAccentColor('#059669');
      setMargins('wide');
      setIncludeCoverPage(true);
      setIncludeToc(true);
    } else if (p === 'corporate') {
      setFontFamily('sans');
      setAccentColor('#0284c7');
      setMargins('normal');
      setIncludeCoverPage(true);
      setIncludeToc(true);
    } else if (p === 'minimalist') {
      setFontFamily('sans');
      setAccentColor('#0f172a');
      setMargins('wide');
      setIncludeCoverPage(false);
      setIncludeToc(false);
    }
  }, []);

  // 1-Click Direct Download PDF (Uses the exact compiled Typst PDF bytes shown in preview)
  const handleDirectDownload = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      if (typstPreview.pdfBytes && !typstPreview.isCompiling) {
        setDownloadProgress({ percent: 90, message: 'Saving PDF...' });
        downloadCompiledPdfBytes(typstPreview.pdfBytes, documentTitle);
        setDownloadProgress({ percent: 100, message: 'Saved!' });
        return;
      }

      setDownloadProgress({ percent: 35, message: 'Compiling vector PDF...' });
      const bundle = await compileMarkdownToPdf(documentTitle, documentContent, pdfConfig);
      setDownloadProgress({ percent: 90, message: 'Saving PDF...' });
      downloadCompiledPdfBytes(bundle.pdfBytes, documentTitle);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'PDF generation failed. Try "Print / Vector PDF" as fallback.';
      setDownloadError(message);
    } finally {
      setIsDownloading(false);
      setDownloadProgress(null);
    }
  }, [
    isDownloading,
    typstPreview.pdfBytes,
    typstPreview.isCompiling,
    documentTitle,
    documentContent,
    pdfConfig,
  ]);

  // Lazy-mount off-screen DOM only when System Print fallback is requested
  const [mountPrintFallback, setMountPrintFallback] = useState<boolean>(false);

  // System Print PDF trigger (Opens native browser print dialog)
  const handlePrintPdf = useCallback(() => {
    setMountPrintFallback(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        executePdfPrint({
          documentTitle,
          pageSize,
          margins,
          fontFamily,
          accentColor,
          watermarkText,
          includeCoverPage,
          includeToc: includeToc && tableOfContents.length > 0,
        });
        window.setTimeout(() => setMountPrintFallback(false), 1500);
      });
    });
  }, [
    documentTitle,
    pageSize,
    margins,
    fontFamily,
    accentColor,
    watermarkText,
    includeCoverPage,
    includeToc,
    tableOfContents.length,
  ]);

  // Keyboard shortcut listener: Ctrl+P / Cmd+P to print, Ctrl+S to download PDF, Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        handlePrintPdf();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        e.stopPropagation();
        handleDirectDownload();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose, handlePrintPdf, handleDirectDownload]);

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div
        data-pdf-studio-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget && !isDownloading) {
            onClose();
          }
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 overflow-hidden font-sans"
      >
      <div className="w-full h-full max-w-[1550px] max-h-screen sm:max-h-[96vh] m-0 sm:m-4 bg-white dark:bg-neutral-900 border-0 sm:border border-neutral-200 dark:border-neutral-800 rounded-none sm:rounded-md shadow-2xl flex flex-col overflow-hidden min-h-0 font-sans">
        {/* Studio Top Navigation Bar */}
        <div data-pdf-studio-navbar="true" className="px-3 sm:px-6 py-2.5 sm:py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/80 dark:bg-neutral-900 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-sm bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center border border-brand-500/20 shadow-2xs shrink-0">
              <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white truncate">
                  <span className="sm:hidden">PDF Studio</span>
                  <span className="hidden sm:inline">Document Print &amp; PDF Studio</span>
                </h1>
                <span className="hidden xs:inline-block px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-400 border border-brand-200 dark:border-brand-800 shrink-0">
                  Vector Sharp
                </span>
              </div>
              <p className="hidden sm:block text-xs text-neutral-500 dark:text-neutral-400 truncate">
                Publication-grade vector printing &amp; PDF export engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Desktop Zoom Controls */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-sm shadow-2xs">
              <button
                type="button"
                onClick={() => setZoomLevel((prev) => Math.max(30, prev - 10))}
                className="p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-white rounded-md transition-colors cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFitWidth}
                className="font-mono font-semibold px-1 min-w-[42px] text-center text-[11px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                title="Click to Fit Width"
              >
                {zoomLevel}%
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((prev) => Math.min(125, prev + 10))}
                className="p-1 text-neutral-500 hover:text-neutral-900 dark:hover:text-white rounded-md transition-colors cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Primary Vector Print / Save as PDF Button */}
            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={isDownloading}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-sm bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold shadow-2xs transition-colors duration-150 flex items-center gap-1.5 sm:gap-2 cursor-pointer disabled:cursor-not-allowed"
              title="Print Document or Save as Vector PDF (Ctrl+P / Cmd+P)"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
              <span className="hidden xs:inline">Print / Vector PDF (Searchable)</span>
              <span className="xs:hidden">Print</span>
            </button>

            {/* Direct 1-Click Download PDF Button */}
            <button
              type="button"
              onClick={handleDirectDownload}
              disabled={isDownloading}
              className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-sm bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-[#2A2338] disabled:opacity-50 text-neutral-800 dark:text-neutral-200 text-xs font-semibold border border-neutral-200 dark:border-neutral-800 transition-colors duration-150 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              title="Direct File Download (Ctrl+S / Cmd+S)"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin text-neutral-500 shrink-0" />
                  <span className="truncate max-w-[100px] sm:max-w-none">{downloadProgress?.message || 'Generating...'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="hidden xs:inline">Download</span>
                </>
              )}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-sm text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Close Studio"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Download Error Banner (never fail silently) */}
        {downloadError && (
          <div
            role="alert"
            className="px-4 py-2.5 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900/60 flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span className="truncate font-medium">PDF Download failed: {downloadError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDownloadError(null)}
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/50 text-red-500 cursor-pointer shrink-0"
              aria-label="Dismiss PDF error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mobile Tab Switcher (< lg) */}
        <div className="lg:hidden flex items-center justify-between px-3 py-1.5 bg-neutral-100/90 dark:bg-neutral-950/80 border-b border-neutral-200 dark:border-neutral-800 shrink-0 select-none">
          <div className="inline-flex rounded-sm bg-neutral-200/80 dark:bg-neutral-800 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`px-3 py-1 rounded-sm flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                mobileTab === 'preview'
                  ? 'bg-white dark:bg-neutral-700 text-neutral-950 dark:text-white shadow-xs font-bold'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('settings')}
              className={`px-3 py-1 rounded-sm flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                mobileTab === 'settings'
                  ? 'bg-white dark:bg-neutral-700 text-neutral-950 dark:text-white shadow-xs font-bold'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          </div>

          {/* Mobile Zoom Quick Controls */}
          {mobileTab === 'preview' && (
            <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 px-2 py-0.5 rounded-sm border border-neutral-200 dark:border-neutral-700 text-xs shadow-2xs">
              <button
                type="button"
                onClick={() => setZoomLevel((prev) => Math.max(30, prev - 10))}
                className="p-1 text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleFitWidth}
                className="px-1 font-mono text-[10px] font-bold text-brand-600 dark:text-brand-400 cursor-pointer"
                title="Click to Fit Width"
              >
                {zoomLevel}%
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((prev) => Math.min(125, prev + 10))}
                className="p-1 text-neutral-500 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Studio Main Workspace (Split View) */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 w-full">
          <div className={`h-full min-h-0 ${mobileTab === 'settings' ? 'flex flex-1 w-full' : 'hidden'} lg:flex lg:w-[380px] xl:w-[420px] shrink-0 overflow-hidden`}>
            <PdfExportSidebar
              preset={preset}
              onSelectPreset={handleSelectPreset}
              pdfTheme={pdfTheme}
              onChangePdfTheme={setPdfTheme}
              fontFamily={fontFamily}
              onChangeFontFamily={setFontFamily}
              accentColor={accentColor}
              onChangeAccentColor={setAccentColor}
              pageSize={pageSize}
              onChangePageSize={setPageSize}
              margins={margins}
              onChangeMargins={setMargins}
              includeCoverPage={includeCoverPage}
              onChangeIncludeCoverPage={setIncludeCoverPage}
              coverSubtitle={coverSubtitle}
              onChangeCoverSubtitle={setCoverSubtitle}
              coverAuthor={coverAuthor}
              onChangeCoverAuthor={setCoverAuthor}
              coverOrg={coverOrg}
              onChangeCoverOrg={setCoverOrg}
              includeToc={includeToc}
              onChangeIncludeToc={setIncludeToc}
              tableOfContents={tableOfContents}
              includePageNumbers={includePageNumbers}
              onChangeIncludePageNumbers={setIncludePageNumbers}
              watermarkText={watermarkText}
              onChangeWatermarkText={setWatermarkText}
            />
          </div>

          <div className={`h-full min-h-0 flex-1 ${mobileTab === 'preview' ? 'flex' : 'hidden'} lg:flex overflow-hidden`}>
            <PdfJsCanvasPreview
              pdfBytes={typstPreview.pdfBytes}
              zoomLevel={zoomLevel}
              isCompiling={typstPreview.isCompiling}
              error={typstPreview.error}
              warnings={typstPreview.warnings}
              durationMs={typstPreview.durationMs}
              onRetry={typstPreview.recompileNow}
            />
          </div>
        </div>

        {/* Off-screen DOM layout mounted lazily only for System Print fallback */}
        {mountPrintFallback && (
          <div
            className="fixed -left-[99999px] top-0 w-[900px] opacity-0 pointer-events-none select-none overflow-hidden"
            aria-hidden="true"
          >
            <PdfExportPreview
              zoomLevel={100}
              pdfTheme={pdfTheme}
              includeCoverPage={includeCoverPage}
              coverOrg={coverOrg}
              preset={preset}
              accentColor={accentColor}
              documentTitle={documentTitle}
              coverSubtitle={coverSubtitle}
              coverAuthor={coverAuthor}
              fontFamily={fontFamily}
              pageSize={pageSize}
              margins={margins}
              watermarkText={watermarkText}
              includeToc={includeToc}
              tableOfContents={tableOfContents}
              includePageNumbers={includePageNumbers}
              documentContent={documentContent}
            />
          </div>
        )}
      </div>
    </div>
  </ModalPortal>
);
};
