import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canWarmInBackground } from '../../src/services/offlineWarmupService';

describe('offlineWarmupService: network-aware warmup guard', () => {
  it('returns false when navigator is offline', () => {
    assert.equal(canWarmInBackground({ onLine: false }), false);
  });

  it('returns true when online and connection info is unavailable (e.g., Safari/Firefox)', () => {
    assert.equal(canWarmInBackground({ onLine: true }), true);
  });

  it('returns false when Data Saver (saveData) is enabled', () => {
    assert.equal(
      canWarmInBackground({ onLine: true, connection: { saveData: true, effectiveType: '4g' } }),
      false
    );
  });

  it('returns false on slow-2g or 2g connections', () => {
    assert.equal(
      canWarmInBackground({ onLine: true, connection: { saveData: false, effectiveType: '2g' } }),
      false
    );
    assert.equal(
      canWarmInBackground({ onLine: true, connection: { saveData: false, effectiveType: 'slow-2g' } }),
      false
    );
  });

  it('returns true on 3g or 4g without saveData', () => {
    assert.equal(
      canWarmInBackground({ onLine: true, connection: { saveData: false, effectiveType: '4g' } }),
      true
    );
  });
});
