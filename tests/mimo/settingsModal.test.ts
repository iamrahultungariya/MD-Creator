import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Part C: Mimo Settings Modal (Ctrl+Shift+L) & Redesigned Usage Dashboard', () => {
  it('renders MimoSettingsModal with flat design system, Ctrl+Shift+L hint, and honest Unknown metrics', () => {
    const modalCode = fs.readFileSync('src/features/mimo/components/MimoSettingsModal.tsx', 'utf-8');

    assert.ok(!modalCode.includes('backdrop-blur'), 'MimoSettingsModal must not use backdrop-blur');
    assert.ok(!modalCode.includes('animate-ping'), 'MimoSettingsModal must not use animate-ping');
    assert.ok(modalCode.includes('tabular-nums'), 'MimoSettingsModal usage metrics must use tabular-nums');
    assert.ok(modalCode.includes('Ctrl+Shift+L'), 'MimoSettingsModal should display Ctrl+Shift+L shortcut');
    assert.ok(!modalCode.includes('Ctrl+Shift+G'), 'MimoSettingsModal should not display legacy Ctrl+Shift+G shortcut');
    assert.ok(modalCode.includes("'gemini-3.5-flash-lite': []"), 'MimoSettingsModal must not show Minimal/Low thinking options for gemini-3.5-flash-lite');
    assert.ok(modalCode.includes("'Unknown'"), 'MimoSettingsModal must display Unknown when telemetry metadata is missing');
    assert.ok(modalCode.includes("id: 'general'") && modalCode.includes("id: 'byok'") && modalCode.includes("id: 'style'") && modalCode.includes("id: 'usage'"));
  });

  it('wires Ctrl+Shift+L in EditorPage, removes Settings buttons from header/dock, and allows selecting gemini-4-hydrogen', () => {
    const editorCode = fs.readFileSync('src/pages/EditorPage.tsx', 'utf-8');
    const headerCode = fs.readFileSync('src/features/mimo/components/drawer/MimoDrawerHeader.tsx', 'utf-8');
    const dockCode = fs.readFileSync('src/features/mimo/components/drawer/MimoInputDock.tsx', 'utf-8');
    const ringCode = fs.readFileSync('src/features/mimo/components/MimoQuotaRing.tsx', 'utf-8');
    const storeCode = fs.readFileSync('src/features/mimo/stores/useMimoStore.ts', 'utf-8');

    assert.ok(
      editorCode.includes("e.key.toLowerCase() === 'l'") && editorCode.includes('e.shiftKey'),
      'EditorPage must handle Ctrl+Shift+L shortcut for Mimo Settings Modal'
    );
    assert.ok(!headerCode.includes('openSettingsModal'), 'MimoDrawerHeader must not render a Settings button');
    assert.ok(!dockCode.includes('openSettingsModal'), 'MimoInputDock must not render a Settings button');
    assert.ok(storeCode.includes("selectedModel === 'gemini-4-hydrogen'"), 'useMimoStore must allow selecting gemini-4-hydrogen');
    assert.ok(dockCode.includes('MimoDocPinSelector'), 'MimoInputDock must keep @doc pin selector');
    assert.ok(dockCode.includes('isModelMenuOpen'), 'MimoInputDock must keep model selector');
    assert.ok(dockCode.includes('isThinkingMenuOpen'), 'MimoInputDock must keep thinking selector');
    assert.ok(!dockCode.includes('MimoCornerFrostAccents'), 'MimoInputDock must not render winter frost accents');
    assert.ok(!dockCode.includes('snow-fall'), 'MimoInputDock must not render winter snow overlay');
    assert.ok(ringCode.includes("openSettingsModal('usage')"), 'MimoQuotaRing must open Usage tab');
  });
});
