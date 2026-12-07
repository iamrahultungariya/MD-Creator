import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildMirrorFilename, restoreFullVaultFromJson } from '../../src/services/vaultProtectionService';

describe('vaultProtectionService: mirror filename & backup validation', () => {
  it('sanitizes illegal OS filename characters and appends a collision-safe ID suffix', () => {
    const filename = buildMirrorFilename('Project: Alpha/Beta? *2026*', 'doc_1234567890');
    assert.equal(filename, 'Project AlphaBeta 2026--567890.md');
  });

  it('falls back to Untitled Document when title is empty or all illegal chars', () => {
    const filename = buildMirrorFilename('///:::', 'abc12345');
    assert.equal(filename, 'Untitled Document--c12345.md');
  });

  it('rejects invalid vault backup JSON payloads cleanly', async () => {
    await assert.rejects(
      () => restoreFullVaultFromJson(JSON.stringify({ app: 'OtherApp', documents: [] })),
      /Invalid MD Writer vault backup file/
    );
    await assert.rejects(
      () => restoreFullVaultFromJson('not-json'),
      SyntaxError
    );
  });
});
