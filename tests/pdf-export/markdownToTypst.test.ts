import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertMarkdownToTypst,
  escapeTypstText,
  latexMathToTypst,
} from '../../src/features/pdf-export/services/markdownToTypst.ts';

test('escapeTypstText escapes Typst-significant characters safely', () => {
  const input = 'Price is $100 #sale *bold* [tag] @user C:\\temp';
  const escaped = escapeTypstText(input);
  assert.ok(escaped.includes('\\$100'));
  assert.ok(escaped.includes('\\#sale'));
  assert.ok(escaped.includes('\\[tag\\]'));
  assert.ok(escaped.includes('\\@user'));
  assert.ok(escaped.includes('C:\\\\temp'));
});

test('latexMathToTypst converts fractions, roots, and operators', () => {
  assert.equal(latexMathToTypst('\\frac{a}{b} + \\sqrt{x}'), 'frac(a, b) + sqrt(x)');
  assert.equal(latexMathToTypst('E = m c^2 \\times \\alpha'), 'E = m c^2 times alpha');
});

test('convertMarkdownToTypst converts headings, GFM tables with repeating headers, task lists, and math', () => {
  const md = `---
title: Test Doc
---

# Main Title

Hello **world** and _Typst_ with \`inline\` code and [link](https://example.com).

- [x] Completed task
- [ ] Pending task

| Phase | Description | Status |
| :--- | :---: | ---: |
| P0 | Typst WASM Proof of Concept | Done |
| P1 | Markdown AST Adapter | Active |

$$
\\frac{1}{2} m v^2
$$
`;

  const result = convertMarkdownToTypst(md);

  assert.equal(result.stats.headings, 1);
  assert.equal(result.stats.tables, 1);
  assert.equal(result.stats.mathBlocks, 1);
  assert.ok(result.typstBody.includes('= Main Title'));
  assert.ok(result.typstBody.includes('#strong[world]'));
  assert.ok(result.typstBody.includes('#emph[Typst]'));
  assert.ok(result.typstBody.includes('#link("https://example.com")[link]'));
  assert.ok(result.typstBody.includes('- [✓] Completed task'));
  assert.ok(result.typstBody.includes('- [ ] Pending task'));
  assert.ok(result.typstBody.includes('table.header('));
  assert.ok(result.typstBody.includes('align: (left, center, right)'));
  assert.ok(result.typstBody.includes('$ frac(1, 2) m v^2 $'));
});

test('convertMarkdownToTypst preserves Hindi, Gujarati, and emoji characters', () => {
  const md = `## नमस्ते भारत 🚀\n\nગુજરાતી લખાણ અને English text.`;
  const result = convertMarkdownToTypst(md);
  assert.ok(result.typstBody.includes('== नमस्ते भारत 🚀'));
  assert.ok(result.typstBody.includes('ગુજરાતી લખાણ અને English text.'));
});

test('convertMarkdownToTypst extracts mermaid/echarts diagrams and warns on raw HTML', () => {
  const md = `\`\`\`mermaid
graph TD; A-->B;
\`\`\`

<div class="custom">Raw</div>
`;
  const result = convertMarkdownToTypst(md);
  assert.equal(result.diagrams.length, 1);
  assert.equal(result.diagrams[0].kind, 'mermaid');
  assert.ok(result.typstBody.includes('@asset:diagram-1'));
  assert.ok(result.warnings.some((w) => w.type === 'unsupported-html'));
});

test('convertMarkdownToTypst keeps small code blocks non-breakable and long ones breakable', () => {
  const shortCode = '```ts\nconst a = 1;\n```';
  const longLines = Array.from({ length: 30 }, (_, i) => `const x${i} = ${i};`).join('\n');
  const longCode = `\`\`\`ts\n${longLines}\n\`\`\``;

  const shortRes = convertMarkdownToTypst(shortCode);
  const longRes = convertMarkdownToTypst(longCode);

  assert.ok(shortRes.typstBody.includes('#block(breakable: false,'));
  assert.ok(longRes.typstBody.includes('#block(breakable: true,'));
});

test('convertMarkdownToTypst renders chart, calculator, datatable, and live layout directives', () => {
  const md = `
\`\`\`chart
type: scatter
title: Testing
data:
  Jan: 120
  Feb: 185
\`\`\`

\`\`\`calculator
title: Startup Revenue Calculator
currency: ₹
locale: en-IN
inputs:
  price: 499
  customers: slider(0, 1000, 900, 10)
  expenses: 5000
outputs:
  revenue: price * customers
  profit: revenue - expenses | highlight
\`\`\`

\`\`\`datatable
title: Metrics Table
aggregate: sum
| Item | Amount |
| --- | --- |
| A | 100 |
| B | 250 |
\`\`\`

::::columns{cols=2} :::metric{label=“Load time” value=“0.8s” delta=“+12%”} ::: :::metric{label=“Offline support” value=“100%”} ::: ::::

::::tabs :::tab{label=“Overview”} Summary content goes here. ::: :::tab{label=“Details”} Detailed notes go here. ::: ::::

:::progress{label="Launch" value="80" status="Active"}
:::
`;

  const result = convertMarkdownToTypst(md);

  assert.equal(result.diagrams.length, 1);
  assert.equal(result.diagrams[0].kind, 'chart');
  assert.ok(result.typstBody.includes('// @asset:diagram-1'));

  assert.ok(result.typstBody.includes('Startup Revenue Calculator'));
  assert.ok(result.typstBody.includes('4,49,100') || result.typstBody.includes('449,100'));
  assert.ok(!result.typstBody.includes('lang: "calculator"'));

  assert.ok(result.typstBody.includes('Metrics Table'));
  assert.ok(result.typstBody.includes('Total'));
  assert.ok(result.typstBody.includes('350'));
  assert.ok(!result.typstBody.includes('lang: "datatable"'));

  assert.ok(result.typstBody.includes('#grid(columns: (1fr, 1fr)'));
  assert.ok(result.typstBody.includes('LOAD TIME'));
  assert.ok(result.typstBody.includes('0.8s'));
  assert.ok(result.typstBody.includes('+12%'));
  assert.ok(result.typstBody.includes('Overview'));
  assert.ok(result.typstBody.includes('Summary content goes here.'));
  assert.ok(result.typstBody.includes('Details'));
  assert.ok(result.typstBody.includes('80%'));
  assert.ok(!result.typstBody.includes(':::columns'));
  assert.ok(!result.typstBody.includes(':::metric'));
  assert.ok(!result.typstBody.includes(':::tabs'));
});

test('convertMarkdownToTypst matches semantic callout colors (purple NOTE) and rich inline syntax', () => {
  const md = `
> [!NOTE]
> Purple note content.

> [!TIP]
> Emerald tip content.

==Highlighted== and <kbd>Ctrl+P</kbd>
`;

  const lightRes = convertMarkdownToTypst(md, { pdfTheme: 'light' });
  assert.ok(lightRes.typstBody.includes('#8257F5'), 'NOTE must use Brand Violet #8257F5');
  assert.ok(lightRes.typstBody.includes('#F6F3FF'), 'NOTE light fill must match WriterMD preview');
  assert.ok(lightRes.typstBody.includes('#059669'), 'TIP must use Emerald #059669');
  assert.ok(!lightRes.typstBody.includes('luma(120)'), 'Callout must not render neutral grey');
  assert.ok(lightRes.typstBody.includes('#highlight('));
  assert.ok(lightRes.typstBody.includes('Ctrl+P'));
  assert.equal(lightRes.warnings.length, 0);

  const darkRes = convertMarkdownToTypst(md, { pdfTheme: 'dark' });
  assert.ok(darkRes.typstBody.includes('#1D1530'), 'Dark mode NOTE must use dark violet fill');
  assert.ok(!darkRes.typstBody.includes('luma(248)'), 'Dark mode must not emit light luma(248) fills');
});
