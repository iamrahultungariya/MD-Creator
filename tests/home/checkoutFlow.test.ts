import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { useCheckoutModalStore } from '../../src/stores/useCheckoutModalStore';
import {
  SUBSCRIPTION_PLANS,
  WINTER_SALE_TOTAL_SEATS,
  WINTER_SALE_PRICE_USD,
  REGULAR_LIFETIME_PRICE_USD,
  getWinterSaleStatus,
  reserveEarlyBirdSpot,
  initiateStripeCheckout,
  initiateRazorpayCheckout,
} from '../../src/services/paymentService';

describe('Lifetime Checkout Flow & Winter Sale', () => {
  it('opens checkout locked to lifetime plan', () => {
    useCheckoutModalStore.getState().openCheckout('lifetime');
    const state = useCheckoutModalStore.getState();
    assert.strictEqual(state.isOpen, true);
    assert.strictEqual(state.selectedPlanId, 'lifetime');
    assert.strictEqual(state.entryPlanGroup, 'lifetime');

    useCheckoutModalStore.getState().closeCheckout();
    assert.strictEqual(useCheckoutModalStore.getState().isOpen, false);
  });

  it('provides Winter Sale ($29 for 20 seats -> $49) and staged gateway adapters', async () => {
    assert.strictEqual(WINTER_SALE_TOTAL_SEATS, 20);
    assert.strictEqual(WINTER_SALE_PRICE_USD, 29);
    assert.strictEqual(REGULAR_LIFETIME_PRICE_USD, 49);
    assert.strictEqual(SUBSCRIPTION_PLANS.lifetime.billingInterval, 'one_time');

    const status = getWinterSaleStatus();
    assert.strictEqual(status.totalSeats, 20);
    assert.strictEqual(status.activePriceUSD, 29);

    const invalidEmail = await reserveEarlyBirdSpot('not-an-email', 'lifetime');
    assert.strictEqual(invalidEmail.success, false);

    const stripeRes = await initiateStripeCheckout('lifetime', 'writer@studio.dev');
    assert.strictEqual(stripeRes.success, false);
    assert.strictEqual(stripeRes.status, 'staged');

    const razorpayRes = await initiateRazorpayCheckout('lifetime', 'writer@studio.dev');
    assert.strictEqual(razorpayRes.success, false);
    assert.strictEqual(razorpayRes.status, 'staged');
  });

  it('does not use legacy broken feedbacks insert in paymentService', () => {
    const serviceCode = fs.readFileSync('src/services/paymentService.ts', 'utf-8');
    assert.ok(!serviceCode.includes("from('feedbacks')"), 'Must not write reservations to feedbacks table');
    assert.ok(serviceCode.includes('reserve_early_bird_spot'), 'Must call reserve_early_bird_spot RPC');
  });

  it('implements native accessible dialog without decorative icons in CheckoutModal', () => {
    const modalCode = fs.readFileSync('src/components/checkout/CheckoutModal.tsx', 'utf-8');
    assert.ok(modalCode.includes('<dialog'), 'CheckoutModal must use native <dialog>');
    assert.ok(modalCode.includes('closedby="any"'), 'CheckoutModal must support light-dismiss');
    assert.ok(!modalCode.includes('backdrop-blur'), 'CheckoutModal must not use glassmorphism');
    assert.ok(!modalCode.includes('<Sparkles'), 'No decorative Sparkles icon');
    assert.ok(!modalCode.includes('<CreditCard'), 'No decorative CreditCard icon');
    assert.ok(!modalCode.includes('<Gift'), 'No decorative Gift icon');
    assert.ok(!modalCode.includes('<Lock'), 'No decorative Lock icon');
    assert.ok(!modalCode.includes('<CheckCircle2'), 'No decorative CheckCircle2 icon');
    assert.ok(modalCode.includes("import { X } from 'lucide-react'"), 'Only close X icon should be imported');
  });

  it('persists lifetime reservation and locks modal against repeated email prompts', async () => {
    const modalCode = fs.readFileSync('src/components/checkout/CheckoutModal.tsx', 'utf-8');
    const serviceCode = fs.readFileSync('src/services/paymentService.ts', 'utf-8');

    assert.ok(
      serviceCode.includes('getSavedEarlyBirdReservation'),
      'paymentService must export function to check saved reservation'
    );
    assert.ok(
      modalCode.includes('savedReservation'),
      'CheckoutModal must inspect existing reservations on modal open'
    );
    assert.ok(
      modalCode.includes('Use a different email'),
      'CheckoutModal must allow switching email if already locked'
    );
  });
});
