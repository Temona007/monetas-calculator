'use strict';

const assert = require('assert');
const engine = require('../js/mortgage-savings-engine.js');

const demoConfig = {
  currentAnnualRate: 0.06,
  annualRateImprovement: 0.0041,
  refinanceFeeAud: 800,
  refinanceIntervalYears: 2,
};

assert.strictEqual(engine.monthlyPayment(100_000, 0.06, 360) > 0, true);

const zero = engine.calculateMortgageSavings(0, 25, demoConfig);
assert.strictEqual(zero.totalSavingsAud, 0);

const r = engine.calculateMortgageSavings(500_000, 25, demoConfig);
assert.ok(r.totalSavingsAud > 0, 'total savings positive for sample input');
assert.ok(r.yearOneSavingsAud > 0, 'year one savings positive');

const again = engine.calculateMortgageSavings(500_000, 25, demoConfig);
assert.deepStrictEqual(r, again, 'deterministic for same inputs');

console.log('Monetas mortgage engine tests passed.', r);
