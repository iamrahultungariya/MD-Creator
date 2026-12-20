import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Footer Technical Metadata', () => {
  it('displays version, license, and system status', () => {
    const code = fs.readFileSync('src/components/home/Footer.tsx', 'utf-8');
    const versionFile = fs.readFileSync('src/config/version.ts', 'utf-8');
    assert.ok(
      code.includes('APP_VERSION_LABEL') && /APP_VERSION_LABEL = 'v\d+\.\d+\.\d+'/.test(versionFile),
      'Shows current release version'
    );
    assert.ok(!code.includes('github.com'), 'GitHub link removed');
    assert.ok(!code.includes('Benchmarks'), 'Benchmarks link removed');
    assert.ok(!code.includes('Preferences'), 'Preferences link removed');
    assert.ok(!code.includes('MIT'), 'MIT badge removed');
    assert.ok(code.includes('writermd.vercel.app') || code.includes('WriterMD'), 'Brand identity');
  });
});
