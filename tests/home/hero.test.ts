import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Hero Section Copy & Anti-Slop Check', () => {
  it('uses crisp, user-friendly copy without badges or marketing fluff', () => {
    const code = fs.readFileSync('src/components/home/Hero.tsx', 'utf-8');
    assert.ok(code.includes('Your words. More possibilities.'), 'Headline must match spec');
    assert.ok(code.includes('Local-First Markdown Studio'), 'Eyebrow must match spec');
    assert.ok(code.includes('Start Writing'), 'Primary CTA must match spec');
    assert.ok(!code.includes('FREE • LOCAL-FIRST MARKDOWN EDITOR'), 'Top badge must be removed');
    assert.ok(!code.includes('100% private • Works completely offline'), 'Bottom pill must be removed');
    assert.ok(!code.includes('Supercharge'), 'No marketing cliches');
    assert.ok(!code.includes('Revolutionize'), 'No marketing cliches');
    assert.ok(!code.includes('backdrop-blur'), 'No glassmorphism');
  });
});
