import test from 'node:test';
import assert from 'node:assert/strict';
import * as docxMod from 'docx';
import JSZip from 'jszip';
import {
  compileLatexToOmmlNodes,
  createDocxMathNode,
  latexToUnicodeFallback,
  normalizeMathDelimiters,
  scanRemainingLatexArtifacts,
} from '../../src/features/docx-export/services/latexToOmml';
import { buildDocxDocument } from '../../src/features/docx-export/services/docxExportService';

test('normalizeMathDelimiters converts \\(...\\) and \\[...\\] outside code', () => {
  const input = [
    'Inline \\(p \\land q\\) and \\(\\neg p\\).',
    '',
    '\\[',
    'A = \\begin{bmatrix} 2 & 3 \\\\ 5 & 6 \\end{bmatrix}',
    '\\]',
    '',
    'Code `\\(raw\\)` and:',
    '```tex',
    '\\[raw\\]',
    '```',
  ].join('\n');

  const out = normalizeMathDelimiters(input);
  assert.ok(out.includes('$p \\land q$'));
  assert.ok(out.includes('$\\neg p$'));
  assert.ok(out.includes('$$\nA = \\begin{bmatrix} 2 & 3 \\\\ 5 & 6 \\end{bmatrix}\n$$'));
  assert.ok(out.includes('`\\(raw\\)`'));
  assert.ok(out.includes('```tex\n\\[raw\\]\n```'));
});

test('compileLatexToOmmlNodes handles bmatrix, frac, boxed, aligned, operatorname, pmod', () => {
  const matrix = compileLatexToOmmlNodes('A = \\begin{bmatrix} 2 & 3 & 4 \\\\ 5 & 6 & 7 \\end{bmatrix}');
  assert.equal(matrix.ok, true);
  assert.equal(JSON.stringify(matrix.elements).includes('"m:m"'), true);

  const fracBox = compileLatexToOmmlNodes('\\boxed{\\frac{a}{b} + \\operatorname{adj}(A) + A^{-1}}');
  assert.equal(fracBox.ok, true);
  const serialized = JSON.stringify(fracBox.elements);
  assert.ok(serialized.includes('"m:borderBox"'));
  assert.ok(serialized.includes('"m:f"'));
  assert.ok(serialized.includes('"m:sSup"'));
  assert.ok(serialized.includes('adj'));

  const aligned = compileLatexToOmmlNodes('\\begin{aligned} x &\\equiv 2 \\pmod{5} \\\\ y &= \\sqrt{x} \\end{aligned}');
  assert.equal(aligned.ok, true);
  const alignedStr = JSON.stringify(aligned.elements);
  assert.ok(alignedStr.includes('"m:eqArr"'));
  assert.ok(alignedStr.includes('"m:rad"'));
  assert.ok(alignedStr.includes('mod '));
});

test('latexToUnicodeFallback and scanRemainingLatexArtifacts work cleanly', () => {
  const fb = latexToUnicodeFallback('p \\land q \\equiv \\neg r \\subseteq \\Sigma');
  assert.equal(fb, 'p ∧ q ≡ ¬ r ⊆ Σ');
  assert.deepEqual(scanRemainingLatexArtifacts('normal text'), []);
  assert.deepEqual(scanRemainingLatexArtifacts('raw \\boxed{x} and \\begin{bmatrix}'), ['\\boxed', '\\begin']);
});

test('buildDocxDocument produces native OMML, restarted lists, proportional tables, and clean date', async () => {
  const md = [
    '# Unit 1: Logic & Matrices',
    '',
    '- 🔤 Symbols: \\(p \\land q\\), \\(p \\lor q\\), \\(\\neg p\\)',
    '',
    '| Symbol | Meaning | T/F |',
    '| --- | --- | --- |',
    '| \\(\\land\\) | Logical conjunction of two propositions | T |',
    '| \\(\\lor\\) | Logical disjunction of two propositions | F |',
    '',
    '\\[',
    'A = \\begin{bmatrix} 2 & 3 \\\\ 5 & 6 \\end{bmatrix}, \\quad \\boxed{A^{-1} = \\frac{1}{\\det(A)}\\operatorname{adj}(A)}',
    '\\]',
    '',
    '1. Question one',
    '2. Question two',
    '',
    'Answers:',
    '',
    '1. Answer one',
    '2. Answer two',
    '',
    '# Final Revision',
    '',
    'Done.',
  ].join('\n');

  const { doc, warnings } = await buildDocxDocument({
    title: 'Discrete Maths Notes',
    markdownContent: md,
    authorName: 'Test Author',
  });

  assert.equal(warnings.length, 0, `Unexpected warnings: ${warnings.join(', ')}`);

  const buffer = await docxMod.Packer.toBuffer(doc);
  const zip = await JSZip.loadAsync(buffer);
  const xml = await zip.file('word/document.xml')!.async('string');

  // 1. Native OMML equations exist (inline + table + display)
  const oMathMatches = xml.match(/<m:oMath>/g) || [];
  assert.ok(oMathMatches.length >= 6, `Expected >= 6 <m:oMath> nodes, got ${oMathMatches.length}`);
  assert.ok(xml.includes('<m:m>'), 'Expected native OMML matrix <m:m>');
  assert.ok(xml.includes('<m:f>'), 'Expected native OMML fraction <m:f>');
  assert.ok(xml.includes('<m:borderBox>'), 'Expected native OMML borderBox <m:borderBox>');

  // 2. No raw LaTeX leaked into <w:t>
  assert.equal(xml.includes('\\begin{bmatrix}'), false);
  assert.equal(xml.includes('\\boxed{'), false);
  assert.equal(xml.includes('\\frac{'), false);

  // 3. Ordered lists have distinct numId instances so numbering restarts
  const numIds = Array.from(xml.matchAll(/<w:numId w:val="(\d+)"\/>/g)).map((m) => m[1]);
  const uniqueNumIds = new Set(numIds);
  assert.ok(uniqueNumIds.size >= 2, `Expected >= 2 distinct numIds for list restart, got ${Array.from(uniqueNumIds).join(',')}`);

  // 4. Proportional table column widths (not all equal)
  const gridCols = Array.from(xml.matchAll(/<w:gridCol w:w="(\d+)"\/>/g)).map((m) => Number(m[1]));
  assert.equal(gridCols.length, 3);
  assert.ok(gridCols[1] > gridCols[2], `Expected wide description col (${gridCols[1]}) > narrow T/F col (${gridCols[2]})`);

  // 5. Unambiguous date format (e.g. 12 Dec 2026, not 12/11/2026)
  assert.equal(/\d{1,2}\/\d{1,2}\/\d{4}/.test(xml), false);
  assert.ok(/\d{1,2}\s+[A-Z][a-z]{2}\s+\d{4}/.test(xml));

  // 6. Page break before Final Revision
  assert.ok(xml.includes('<w:pageBreakBefore/>'));
});
