import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectRequiredFontIds,
  resolveRuntimeFontIds,
} from '../../src/features/pdf-export/services/typstFontCache.ts';
import { convertMarkdownToTypst } from '../../src/features/pdf-export/services/markdownToTypst.ts';
import { buildTypstDocument } from '../../src/features/pdf-export/services/typstTemplate.ts';
import { ACCENT_COLORS, type PdfConfigState } from '../../src/features/pdf-export/types.ts';

const sampleConfig: PdfConfigState = {
  preset: 'editorial',
  fontFamily: 'sans',
  accentColor: '#8257F5',
  pageSize: 'a4',
  margins: 'normal',
  includeCoverPage: false,
  coverSubtitle: 'Spec',
  coverAuthor: 'WriterMD Team',
  coverOrg: 'WriterMD',
  includeToc: true,
  includePageNumbers: true,
  watermarkText: '',
  pdfTheme: 'light',
};

describe('detectRequiredFontIds (P4)', () => {
  it('detects Gujarati and Devanagari scripts alongside preset font', () => {
    const ids = detectRequiredFontIds('નમસ્તે दुनिया — English', 'sans');
    assert.ok(ids.includes('inter-regular'));
    assert.ok(ids.includes('noto-sans-gujarati'));
    assert.ok(ids.includes('noto-sans-devanagari'));
  });

  it('detects JetBrains Mono when mono fontFamily is selected', () => {
    const ids = detectRequiredFontIds('Plain ASCII text', 'mono');
    assert.deepEqual(ids, ['jetbrains-mono-regular']);
  });

  it('resolves serif weights and OpenType math font when math is present', () => {
    const ids = resolveRuntimeFontIds('Theorem: $E = mc^2$', 'serif');
    assert.ok(ids.includes('libertinus-regular'));
    assert.ok(ids.includes('libertinus-bold'));
    assert.ok(ids.includes('newcm-math'));
  });

  it('includes corporate Ocean Blue (#0284c7) in ACCENT_COLORS', () => {
    assert.ok(ACCENT_COLORS.some((c) => c.hex.toLowerCase() === '#0284c7'));
  });
});

describe('P4 Tables & Asset Markers', () => {
  it('applies compact 8.5pt text and repeating table.header for wide 6-column tables', () => {
    const md = [
      '| PHASE | TOPIC | STATUS | OWNER | PRIORITY | ETA |',
      '| --- | --- | --- | --- | --- | --- |',
      '| P4 | Fonts | Ready | Core | High | Today |',
    ].join('\n');

    const { typstBody } = convertMarkdownToTypst(md);
    assert.match(typstBody, /#set text\(size: 8\.5pt\)/);
    assert.match(typstBody, /table\.header\(/);
  });

  it('emits deterministic @asset markers for Mermaid and images', () => {
    const md = [
      '```mermaid',
      'graph TD; A-->B;',
      '```',
      '',
      '![Logo](data:image/png;base64,iVBORw0KGgo=)',
    ].join('\n');

    const { typstBody, diagrams, images } = convertMarkdownToTypst(md);
    assert.equal(diagrams.length, 1);
    assert.equal(images.length, 1);
    assert.match(typstBody, /\/\/ @asset:diagram-1/);
    assert.match(typstBody, /\/\/ @asset:img-1/);
  });
});

describe('P5 Bookmarks & Outline', () => {
  it('enables native PDF bookmarks via outlined: true and document author', () => {
    const typst = buildTypstDocument('Guide', '= Intro', sampleConfig);
    assert.match(typst, /#set heading\(numbering: none, outlined: true\)/);
    assert.match(typst, /author: \("WriterMD Team",\)/);
    assert.match(typst, /#show outline\.entry\.where\(level: 1\)/);
  });
});
