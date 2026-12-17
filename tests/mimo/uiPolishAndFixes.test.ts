import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Mimo UI Fixes: XHigh Scope, No Web Search / Doc Cap, Pin Modal, Clipboard & Diff Windowing', () => {
  it('scopes XHigh to gemini-4-hydrogen only and removes Web Search Grounding and Monthly Doc Gen cap', () => {
    const modalCode = fs.readFileSync('src/features/mimo/components/MimoSettingsModal.tsx', 'utf-8');
    const storeCode = fs.readFileSync('src/features/mimo/stores/useMimoStore.ts', 'utf-8');

    assert.ok(modalCode.includes('THINKING_OPTIONS_BY_MODEL'), 'MimoSettingsModal must scope thinking options by model');
    assert.ok(!modalCode.includes('Web Search Grounding'), 'Web Search Grounding toggle must be removed');
    assert.ok(!modalCode.includes('Monthly AI Doc Generator'), 'Monthly AI Doc Generator cap card must be removed');
    assert.ok(!storeCode.includes('monthlyDocGen >= 3'), 'Monthly doc generation cap must be removed from store');
  });

  it('fixes Pin Reference Notes modal with createPortal and removes winter theme', () => {
    const pinCode = fs.readFileSync('src/features/mimo/components/drawer/MimoDocPinSelector.tsx', 'utf-8');
    assert.ok(pinCode.includes('createPortal('), 'MimoDocPinSelector must render via createPortal');
    assert.ok(!pinCode.includes('MimoCornerFrostAccents'), 'MimoDocPinSelector must not use winter frost accents');
    assert.ok(!pinCode.includes('mimo-frost-'), 'MimoDocPinSelector must not use mimo-frost classes');
  });

  it('uses resilient copyToClipboard and 3-line windowed diff rendering with Load more', () => {
    const diffCode = fs.readFileSync('src/features/mimo/components/MimoDiffCard.tsx', 'utf-8');
    const msgCode = fs.readFileSync('src/features/mimo/components/MimoChatMessage.tsx', 'utf-8');
    const clipCode = fs.readFileSync('src/utils/clipboard.ts', 'utf-8');

    assert.ok(clipCode.includes("execCommand('copy')"), 'clipboard helper must include execCommand fallback');
    assert.ok(diffCode.includes('INITIAL_VISIBLE_LINES = 3'), 'MimoDiffCard must default to 3 visible lines');
    assert.ok(diffCode.includes('Load more'), 'MimoDiffCard must show Load more button for long diffs');
    assert.ok(diffCode.includes('copyToClipboard'), 'MimoDiffCard must use copyToClipboard');
    assert.ok(msgCode.includes('copyToClipboard'), 'MimoChatMessage must use copyToClipboard');
  });
});
