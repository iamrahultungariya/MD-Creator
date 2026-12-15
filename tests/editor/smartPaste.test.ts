import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { markdown } from '@codemirror/lang-markdown';
import { GFM } from '@lezer/markdown';
import {
  computeSmartPasteTransaction,
  convertHtmlToMarkdown,
  parseCsvTable,
  detectCodeSnippet,
} from '../../src/features/editor/extensions/smartPaste';

function makeState(doc: string, anchor: number, head?: number) {
  return EditorState.create({
    doc,
    selection: { anchor, head: head ?? anchor },
    extensions: [markdown({ extensions: GFM })],
  });
}

describe('Smart Markdown Paste Engine', () => {
  it('wraps selected text with pasted URL into a Markdown link', () => {
    const state = makeState('Check out WriterMD today.', 10, 18); // "WriterMD"
    const spec = computeSmartPasteTransaction(
      state,
      { plainText: 'https://example.com/writermd' },
      'smart'
    );
    assert.ok(spec);
    const next = state.update(spec).state.doc.toString();
    assert.equal(next, 'Check out [WriterMD](https://example.com/writermd) today.');
  });

  it('converts HTML clipboard content to clean CommonMark/GFM Markdown', () => {
    const html = '<h2>Overview</h2><p>Hello <strong>world</strong> and <a href="https://a.com">link</a>.</p><ul><li>One</li><li>Two</li></ul>';
    const md = convertHtmlToMarkdown(html);
    assert.ok(md);
    assert.match(md, /## Overview/);
    assert.match(md, /\*\*world\*\*/);
    assert.match(md, /\[link\]\(https:\/\/a\.com\)/);
    assert.match(md, /- One/);
    assert.match(md, /- Two/);
  });

  it('converts TSV and CSV tabular clipboard data into aligned Markdown tables', () => {
    const state = makeState('', 0);
    const tsvSpec = computeSmartPasteTransaction(
      state,
      { plainText: 'Name\tRole\nAlice\tEngineer\nBob\tDesigner' },
      'smart'
    );
    assert.ok(tsvSpec);
    const tsvDoc = state.update(tsvSpec).state.doc.toString();
    assert.match(tsvDoc, /\| Name\s+\| Role\s+\|/);
    assert.match(tsvDoc, /\| Alice\s+\| Engineer\s+\|/);

    const csvParsed = parseCsvTable('Item,Qty,Price\nApple,3,1.50\nBanana,5,2.00');
    assert.ok(csvParsed);
    assert.deepEqual(csvParsed.headers, ['Item', 'Qty', 'Price']);
    assert.equal(csvParsed.rows.length, 2);
  });

  it('wraps multi-line source code in a fenced code block and supports plain/code modes', () => {
    const code = 'import { useState } from "react";\nexport function Demo() {\n  return null;\n}';
    const detected = detectCodeSnippet(code);
    assert.equal(detected.isCode, true);
    assert.equal(detected.lang, 'ts');

    const state = makeState('', 0);
    const smartSpec = computeSmartPasteTransaction(state, { plainText: code }, 'smart');
    assert.ok(smartSpec);
    const smartDoc = state.update(smartSpec).state.doc.toString();
    assert.ok(smartDoc.startsWith('```ts\n'));
    assert.ok(smartDoc.endsWith('\n```'));

    const plainSpec = computeSmartPasteTransaction(state, { plainText: code }, 'plain');
    assert.ok(plainSpec);
    assert.equal(state.update(plainSpec).state.doc.toString(), code);
  });

  it('pastes raw text when cursor is already inside a fenced code block', () => {
    const doc = '```ts\n\n```';
    const state = makeState(doc, 6);
    const spec = computeSmartPasteTransaction(
      state,
      { plainText: 'https://example.com' },
      'smart'
    );
    assert.ok(spec);
    assert.equal(state.update(spec).state.doc.toString(), '```ts\nhttps://example.com\n```');
  });
});
