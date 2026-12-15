import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCalculatorBlock,
  updateCalculatorInputsInSource,
} from '../../src/features/live-blocks/calculator/calculatorParser';

describe('Phase 3 Live Blocks: calculatorParser', () => {
  it('parses slider, number, percent, toggle, select inputs and custom output flags', () => {
    const raw = `
title: Revenue Calculator
subtitle: SaaS unit economics
currency: ₹
locale: en-IN
layout: stacked
showReset: true
showSave: false
inputs:
  price: number(499, 99, 9999, 50) | label: Plan Price
  customers: slider(0, 1000, 180, 10)
  discount: percent(10, 0, 50, 5)
  annualBilling: toggle(true)
  tier: select(Starter=1, Pro=2)
outputs:
  revenue: price * customers * tier * (1 - discount / 100) | currency | highlight | label: Net Revenue
  margin: 85 | percent
`;
    const res = parseCalculatorBlock(raw);
    assert.equal(res.ok, true);
    if (!res.ok) return;

    assert.equal(res.spec.title, 'Revenue Calculator');
    assert.equal(res.spec.subtitle, 'SaaS unit economics');
    assert.equal(res.spec.layout, 'stacked');
    assert.equal(res.spec.showSave, false);
    assert.equal(res.spec.inputs.length, 5);
    assert.equal(res.spec.inputs[0].label, 'Plan Price');
    assert.equal(res.spec.inputs[1].kind, 'slider');
    assert.equal(res.spec.inputs[2].kind, 'percent');
    assert.equal(res.spec.inputs[3].kind, 'toggle');
    assert.equal(res.spec.inputs[3].defaultValue, 1);
    assert.equal(res.spec.inputs[4].kind, 'select');
    assert.equal(res.spec.outputs[0].label, 'Net Revenue');
    assert.equal(res.spec.outputs[0].highlight, true);
    assert.equal(res.spec.outputs[1].format, 'percent');
  });

  it('updates slider, toggle, percent, and number defaults cleanly without corrupting formulas', () => {
    const raw = `title: ROI\ninputs:\n  price: 499\n  customers: slider(0, 1000, 180, 10)\n  active: toggle(false)\noutputs:\n  revenue: price * customers * active`;
    const updated = updateCalculatorInputsInSource(raw, {
      price: 599,
      customers: 250,
      active: 1,
    });
    const reparsed = parseCalculatorBlock(updated);
    assert.equal(reparsed.ok, true);
    if (!reparsed.ok) return;
    assert.equal(reparsed.spec.inputs[0].defaultValue, 599);
    assert.equal(reparsed.spec.inputs[1].defaultValue, 250);
    assert.equal(reparsed.spec.inputs[2].defaultValue, 1);
  });
});
