import { FontFamily, MarginSize, PageSize } from '../types';

export interface PrintPdfOptions {
  documentTitle: string;
  pageSize: PageSize;
  margins: MarginSize;
  fontFamily: FontFamily;
  accentColor: string;
  watermarkText?: string;
  includeCoverPage?: boolean;
  includeToc?: boolean;
}

/**
 * System Print Dialog trigger via an isolated, clean print iframe.
 * Avoids any modal navbars, dark mode boxes, or UI chrome leaking into the print stream.
 * Provides 100% vector-sharp text, crisp native OS printing, and zero black boxes.
 */
export function executePdfPrint(options?: PrintPdfOptions): void {
  // 1. Locate the rendered sheets from the preview
  const sheets = Array.from(document.querySelectorAll<HTMLElement>('[data-pdf-sheet="true"]'));
  if (sheets.length === 0) {
    window.print();
    return;
  }

  // 2. Clone the clean inner HTML of all printable sheets
  const contentHtml = sheets
    .map((s) => s.outerHTML)
    .join('\n<div style="page-break-after: always; break-after: page;"></div>\n');

  // 3. Create a clean, isolated hidden iframe in the document
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  // 4. Collect stylesheets from parent document (fonts, KaTeX, highlight.js)
  const headElements: string[] = [];
  document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    headElements.push(node.outerHTML);
  });

  const fontCss = options?.fontFamily === 'serif'
    ? '"Literata Variable", Georgia, serif'
    : options?.fontFamily === 'mono'
    ? '"Geist Mono Variable", ui-monospace, monospace'
    : '"Geist Variable", system-ui, sans-serif';

  const marginMm = options?.margins === 'compact' ? '12mm' : options?.margins === 'wide' ? '24mm' : '16mm';
  const pageSizeStr = options?.pageSize === 'letter' ? 'letter' : 'A4';

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>${options?.documentTitle || 'Document'}</title>
        ${headElements.join('\n')}
        <style>
          @page {
            size: ${pageSizeStr} portrait;
            margin: ${marginMm};
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-sizing: border-box;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #111827 !important;
            font-family: ${fontCss} !important;
            -webkit-font-smoothing: antialiased;
          }
          /* Strictly suppress any UI indicators or chrome */
          .no-print, .pdf-page-indicator {
            display: none !important;
          }
          .pdf-paper-sheet {
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            color: #111827 !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            page-break-after: always !important;
            break-after: page !important;
            min-height: 92vh !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
          .pdf-paper-sheet:last-of-type {
            page-break-after: auto !important;
            break-after: auto !important;
          }
          h1, h2, h3, h4, h5, h6 {
            page-break-after: avoid !important;
            break-after: avoid !important;
            break-inside: avoid !important;
            color: #111827 !important;
          }
          p, li, blockquote {
            break-inside: auto;
            orphans: 3;
            widows: 3;
            color: #1f2937 !important;
            line-height: 1.6;
          }
          pre, code, img, .katex-display, tr {
            break-inside: avoid !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            margin: 16px 0 !important;
            break-inside: auto !important;
          }
          thead {
            display: table-header-group !important;
          }
          th, td {
            border: 1px solid #e5e7eb !important;
            padding: 8px 12px !important;
            font-size: 13px !important;
            word-break: break-word;
            overflow-wrap: anywhere;
          }
          th {
            background-color: #f9fafb !important;
            font-weight: 600 !important;
          }
          pre {
            background-color: #f8fafc !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 8px !important;
            padding: 12px 14px !important;
            font-size: 12px !important;
          }
          .pdf-running-header {
            border-bottom: 1px solid #e5e7eb !important;
            padding-bottom: 8px !important;
            margin-bottom: 20px !important;
            font-size: 11px !important;
            color: #6b7280 !important;
            display: flex !important;
            justify-content: space-between !important;
          }
          .pdf-running-footer {
            border-top: 1px solid #e5e7eb !important;
            padding-top: 8px !important;
            margin-top: 28px !important;
            font-size: 10px !important;
            color: #6b7280 !important;
            display: flex !important;
            justify-content: space-between !important;
          }
        </style>
      </head>
      <body>
        ${contentHtml}
      </body>
    </html>
  `);
  doc.close();

  // 5. Trigger print inside the isolated iframe after rendering
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          document.body.removeChild(iframe);
        }
      }, 2500);
    }
  }, 300);
}
