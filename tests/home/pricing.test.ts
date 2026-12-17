import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

describe('Pricing Matrix Architecture', () => {
  it('features Free ($0) and Lifetime ($29 Winter Sale -> $49) without Monthly Pro', () => {
    const code = fs.readFileSync('src/pages/PricingPage.tsx', 'utf-8');
    assert.ok(code.includes('$0'), 'Free forever tier');
    assert.ok(code.includes('Winter Sale'), 'Winter Sale badge');
    assert.ok(code.includes('CLOUD_SYNC_FAIR_USE_GB') && code.includes('fair-use cap'), '2 GB cloud sync fair-use cap stated');
    assert.ok(code.includes('all v3.x releases'), 'Clear lifetime version wording');
    assert.ok(code.includes('14-day no-questions-asked refund'), 'Clear refund terms');
    assert.ok(code.includes('Razorpay / Stripe'), 'Payment provider stated');
    assert.ok(code.includes('<Footer />'), 'Footer rendered on PricingPage');
    assert.ok(!code.includes('pro_monthly'), 'Monthly Pro removed');
    assert.ok(!code.includes('pro_annual'), 'Annual Pro removed');
    assert.ok(!code.includes('HURRY'), 'No fake countdown scarcity');
  });

  it('keeps clean surfaces without decorative card icons or glassmorphism', () => {
    const pageCode = fs.readFileSync('src/pages/PricingPage.tsx', 'utf-8');

    assert.ok(!pageCode.includes('<Check'), 'PricingPage must not render Check icons in cards or matrix');
    assert.ok(!pageCode.includes('<Minus'), 'PricingPage must not render Minus icons in comparison table');
    assert.ok(!pageCode.includes('backdrop-blur'), 'PricingPage must use flat solid surfaces without glassmorphism');
  });
});
