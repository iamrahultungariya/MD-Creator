import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import {
  CompileFormatEnum,
  createTypstCompiler,
} from '@myriaddreamin/typst.ts/compiler';
import {
  disableDefaultFontAssets,
  loadFonts,
  preloadFontAssets,
} from '@myriaddreamin/typst.ts/options.init';

const require = createRequire(import.meta.url);

test('Typst WASM PoC compiles offline Typst markup with local TTF font and table into valid vector PDF bytes', async () => {
  const wasmPath = require.resolve('@myriaddreamin/typst-ts-web-compiler/wasm');
  const wasmBytes = fs.readFileSync(wasmPath);
  const katexMainFont = fs.readFileSync(
    require.resolve('katex/dist/fonts/KaTeX_Main-Regular.ttf')
  );

  const compiler = createTypstCompiler();
  await compiler.init({
    beforeBuild: [
      disableDefaultFontAssets(),
      loadFonts([new Uint8Array(katexMainFont)]),
    ],
    getModule: () => wasmBytes,
  });

  const sampleTypst = `
#set page(paper: "a4", margin: 16mm)
#set text(font: "KaTeX_Main", size: 11pt)

= WriterMD PDF Engine V2 PoC

This is a real vector PDF compiled offline by Typst WASM with selectable text.

== Structured Table
#table(
  columns: (auto, 1fr, auto),
  [Phase], [Description], [Status],
  [P0], [Typst WASM Proof of Concept], [Verified],
  [P1], [Markdown AST to Typst Adapter], [Planned],
)
`;

  compiler.addSource('/main.typ', sampleTypst);

  const compiled = await compiler.compile({
    mainFilePath: '/main.typ',
    format: CompileFormatEnum.pdf,
    diagnostics: 'unix',
  });

  assert.ok(
    compiled.result instanceof Uint8Array,
    `Expected Uint8Array PDF output, diagnostics: ${JSON.stringify(compiled.diagnostics)}`
  );
  assert.ok(compiled.result.byteLength > 500, `Expected non-trivial PDF size, got ${compiled.result.byteLength}`);

  const header = Buffer.from(compiled.result.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-', 'Compiled output must start with %PDF- signature');

  const tail = Buffer.from(compiled.result.slice(-64)).toString('ascii');
  assert.ok(tail.includes('%%EOF'), 'Compiled PDF must end with %%EOF marker');
});

test('Typst WASM PoC compiles math equations when default text/math font assets are loaded', async () => {
  const wasmPath = require.resolve('@myriaddreamin/typst-ts-web-compiler/wasm');
  const wasmBytes = fs.readFileSync(wasmPath);

  const compiler = createTypstCompiler();
  await compiler.init({
    beforeBuild: [preloadFontAssets({ assets: ['text'] })],
    getModule: () => wasmBytes,
  });

  const mathTypst = `
#set page(paper: "a4", margin: 16mm)
= Math Test
Energy-mass equivalence: $ E = m c^2 $
`;

  compiler.addSource('/math.typ', mathTypst);

  const compiled = await compiler.compile({
    mainFilePath: '/math.typ',
    format: CompileFormatEnum.pdf,
    diagnostics: 'unix',
  });

  assert.ok(
    compiled.result instanceof Uint8Array,
    `Expected Uint8Array PDF output, diagnostics: ${JSON.stringify(compiled.diagnostics)}`
  );
  const header = Buffer.from(compiled.result.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');
});
