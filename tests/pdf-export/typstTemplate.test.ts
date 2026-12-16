import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildTypstDocument } from '../../src/features/pdf-export/services/typstTemplate.ts';
import type { PdfConfigState } from '../../src/features/pdf-export/types.ts';

const baseConfig: PdfConfigState = {
  preset: 'editorial',
  fontFamily: 'sans',
  accentColor: '#8257F5',
  pageSize: 'a4',
  margins: 'normal',
  includeCoverPage: false,
  coverSubtitle: 'Architecture Spec',
  coverAuthor: 'Engineering Team',
  coverOrg: 'WriterMD',
  includeToc: false,
  includePageNumbers: true,
  watermarkText: '',
  pdfTheme: 'light',
};

describe('buildTypstDocument', () => {
  it('generates valid light-mode A4 Typst preamble and sticky headings', () => {
    const out = buildTypstDocument('My Spec', '= Heading One\n\nBody text.', baseConfig);
    assert.match(out, /paper: "a4"/);
    assert.match(out, /margin: \(x: 16mm, y: 16mm\)/);
    assert.match(out, /fill: rgb\("#ffffff"\)/);
    assert.match(out, /#show heading: set block\(sticky: true/);
    assert.match(out, /counter\(page\)\.display\("1 \/ 1", both: true\)/);
    assert.match(out, /= Heading One/);
  });

  it('supports dark theme, letter size, compact margins, cover page, TOC, and watermark', () => {
    const out = buildTypstDocument('Annual Report [2026]', '= Overview', {
      ...baseConfig,
      preset: 'corporate',
      fontFamily: 'serif',
      pageSize: 'letter',
      margins: 'compact',
      pdfTheme: 'dark',
      includeCoverPage: true,
      includeToc: true,
      includePageNumbers: false,
      watermarkText: 'CONFIDENTIAL',
    });

    assert.match(out, /paper: "us-letter"/);
    assert.match(out, /margin: \(x: 12mm, y: 12mm\)/);
    assert.match(out, /fill: rgb\("#0f172a"\)/);
    assert.match(out, /#outline\(title: \[Table of Contents\]/);
    assert.match(out, /rotate\(-35deg/);
    assert.match(out, /CONFIDENTIAL/);
    assert.match(out, /Annual Report \\\[2026\\\]/);
    assert.match(out, /header: none/);
    assert.match(out, /footer: none/);
  });

  it('falls back to default accent color on invalid hex input', () => {
    const out = buildTypstDocument('Test', 'Hello', {
      ...baseConfig,
      accentColor: 'not-a-hex',
    });
    assert.match(out, /rgb\("#8257F5"\)/);
  });

  it('produces distinct preset typography, numbering, and local fallback font stacks', () => {
    const technical = buildTypstDocument('Spec', '= Section', { ...baseConfig, preset: 'technical', fontFamily: 'mono' });
    const academic = buildTypstDocument('Paper', '= Abstract', { ...baseConfig, preset: 'academic', fontFamily: 'serif' });
    const corporate = buildTypstDocument('Brief', '= Summary', { ...baseConfig, preset: 'corporate', fontFamily: 'sans' });
    const minimalist = buildTypstDocument('Note', '= Intro', { ...baseConfig, preset: 'minimalist', fontFamily: 'sans' });

    assert.match(technical, /numbering: "1\.1"/);
    assert.match(technical, /"KaTeX_Typewriter"/);
    assert.match(academic, /justify: true/);
    assert.match(academic, /"KaTeX_Main"/);
    assert.match(corporate, /left: 3\.5pt \+ rgb\("#8257F5"\)/);
    assert.match(corporate, /"Liberation Sans"/);
    assert.match(minimalist, /spacing: 1\.05em/);
  });
});
