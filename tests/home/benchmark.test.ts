import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Why WriterMD & Live Blocks Anti-Slop Check', () => {
  it('uses calm, benefit-focused ownership copy without unverified benchmark claims', () => {
    const code = fs.readFileSync('src/components/home/WhyWriterMdSection.tsx', 'utf-8');
    assert.ok(code.includes('Built for speed, privacy, and ownership.'), 'Ownership headline must match');
    assert.ok(code.includes('Why WriterMD feels different'), 'Softened value table must be present');
    assert.ok(!code.includes('< 80ms'), 'Unverified latency claim must be removed');
    assert.ok(!code.includes('Traditional Cloud Suites'), 'Competitor framing must be removed');
    assert.ok(!code.includes('backdrop-blur'), 'No glassmorphism');
  });

  it('showcases all 4 Live Blocks pillars without glassmorphism', () => {
    const code = fs.readFileSync('src/components/home/LiveBlocksSection.tsx', 'utf-8');
    assert.ok(code.includes('Interactive Charts'));
    assert.ok(code.includes('Live Calculators'));
    assert.ok(code.includes('Interactive Data Tables'));
    assert.ok(code.includes('Smart Layouts'));
    assert.ok(!code.includes('backdrop-blur'), 'No glassmorphism');
  });
});
