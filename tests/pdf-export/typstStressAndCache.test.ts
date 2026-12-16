import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { convertMarkdownToTypst } from '../../src/features/pdf-export/services/markdownToTypst';
import { buildTypstDocument } from '../../src/features/pdf-export/services/typstTemplate';
import {
  buildPdfCacheKey,
  sanitizePdfFilename,
} from '../../src/features/pdf-export/services/typstPdfEngine';
import type { PdfConfigState } from '../../src/features/pdf-export/types';

const BASE_CONFIG: PdfConfigState = {
  preset: 'editorial',
  fontFamily: 'sans',
  accentColor: '#8257F5',
  pageSize: 'a4',
  margins: 'normal',
  includeCoverPage: true,
  coverSubtitle: 'Stress & Regression Suite',
  coverAuthor: 'WriterMD QA',
  coverOrg: 'WriterMD',
  includeToc: true,
  includePageNumbers: true,
  watermarkText: '',
  pdfTheme: 'light',
};

describe('PDF Engine V2 P6 Stress & Cache Regression', () => {
  it('converts a 100-page scale Markdown document into Typst cleanly under 2500ms', () => {
    const sections: string[] = [];
    for (let i = 1; i <= 120; i++) {
      sections.push(
        `## Section ${i}: Architecture & Bilingual Notes 🚀\n\n` +
          `Paragraph ${i} with **bold**, *italic*, \`inline_code\`, Gujarati (ગુજરાતી પાઠ), and Hindi (हिन्दी पाठ).\n\n` +
          `| Phase | Owner | Status | Notes |\n` +
          `| --- | --- | --- | --- |\n` +
          `| P${i} | Engine | Ready | Verified vector layout |\n\n` +
          `\`\`\`ts\nconst section_${i} = ${i} * 2;\n\`\`\`\n`
      );
    }
    const largeMarkdown = `# 100-Page Stress Document\n\n${sections.join('\n')}`;

    const start = performance.now();
    const converted = convertMarkdownToTypst(largeMarkdown);
    const typstDoc = buildTypstDocument('Stress Test 100p', converted.typstBody, BASE_CONFIG);
    const elapsedMs = performance.now() - start;

    assert.ok(elapsedMs < 2500, `Expected <2500ms conversion, got ${elapsedMs.toFixed(1)}ms`);
    assert.ok(typstDoc.includes('#set document('));
    assert.ok(typstDoc.includes('#set heading(numbering: none, outlined: true)'));
    assert.ok(typstDoc.includes('table.header('));
    assert.ok(typstDoc.includes('Section 120:'));
  });

  it('produces deterministic cache keys that invalidate on any config or content change', () => {
    const key1 = buildPdfCacheKey('Doc A', '# Hello', BASE_CONFIG);
    const key2 = buildPdfCacheKey('Doc A', '# Hello', { ...BASE_CONFIG });
    assert.equal(key1, key2);

    const diffTheme = buildPdfCacheKey('Doc A', '# Hello', { ...BASE_CONFIG, pdfTheme: 'dark' });
    const diffMargin = buildPdfCacheKey('Doc A', '# Hello', { ...BASE_CONFIG, margins: 'wide' });
    const diffContent = buildPdfCacheKey('Doc A', '# Hello World', BASE_CONFIG);

    assert.notEqual(key1, diffTheme);
    assert.notEqual(key1, diffMargin);
    assert.notEqual(key1, diffContent);
  });

  it('sanitizes PDF download filenames safely', () => {
    assert.equal(sanitizePdfFilename('  10th Std: Notes / Final*  '), '10th_Std_Notes_Final.pdf');
    assert.equal(sanitizePdfFilename('   '), 'WriterMD_Document.pdf');
    assert.ok(sanitizePdfFilename('A'.repeat(120)).length <= 84);
  });
});
