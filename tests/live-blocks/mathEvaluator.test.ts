import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateMathExpression,
  evaluateFormulaSet,
} from '../../src/features/live-blocks/calculator/mathEvaluator';

describe('Phase 3 Live Blocks: mathEvaluator', () => {
  it('evaluates arithmetic precedence, parentheses, exponents, and safe functions', () => {
    assert.equal(evaluateMathExpression('2 + 3 * 4', {}), 14);
    assert.equal(evaluateMathExpression('(2 + 3) * 4', {}), 20);
    assert.equal(evaluateMathExpression('2 ^ 3 ^ 2', {}), 512);
    assert.equal(evaluateMathExpression('round(max(10, sqrt(144)) / 7, 2)', {}), 1.71);
  });

  it('evaluates chained calculator outputs sequentially', () => {
    const out = evaluateFormulaSet(
      [
        { key: 'revenue', expression: 'price * customers' },
        { key: 'profit', expression: 'revenue - expenses' },
        { key: 'annual', expression: 'revenue * 12' },
      ],
      { price: 499, customers: 180, expenses: 5000 }
    );
    assert.equal(out.revenue, 89820);
    assert.equal(out.profit, 84820);
    assert.equal(out.annual, 1077840);
  });

  it('strictly rejects arbitrary JavaScript payloads and forbidden identifiers', () => {
    assert.throws(() => evaluateMathExpression('window.alert(1)', {}));
    assert.throws(() => evaluateMathExpression('process.exit(1)', {}));
    assert.throws(() => evaluateMathExpression('constructor("return 1")()', {}));
    assert.throws(() => evaluateMathExpression('"hello" + 1', {}));
  });
});
