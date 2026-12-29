/**
 * scripts/test-calculator.mjs
 * Automated deterministic unit tests for TikMargin calculator engine.
 */

import assert from "node:assert/strict";
import {
  DEFAULT_STATE,
  applyPresetForMarket,
  buildScenarioCsv,
  buildSummaryText,
  calculateUnitEconomics,
  parseStateFromQuery,
  serializeStateToQuery
} from "../public/calculator-engine.js";

// 1. Default Beauty US scenario matches Stitch Option A verified math
const base = calculateUnitEconomics(DEFAULT_STATE);
assert.equal(base.symbol, "$");
assert.equal(Number(base.referralCost.toFixed(2)), 1.80);
assert.equal(Number(base.affiliateCost.toFixed(2)), 4.50);
assert.equal(Number(base.samplesAndReturns.toFixed(2)), 2.25);
assert.equal(Number(base.adSpend.toFixed(2)), 13.63);
assert.equal(Number(base.totalCosts.toFixed(2)), 33.48);
assert.equal(Number(base.netProfit.toFixed(2)), -3.49);
assert.equal(Number(base.trueBreakEvenRoas.toFixed(2)), 2.96);
assert.equal(Number(base.paidOnlyRoas.toFixed(2)), 1.43);
assert.equal(base.status, "losing");
assert.equal(base.isPaidRoasProfitable, false);

// 2. Profitable scenario: high GMV Max ROI + lower organic share clears break-even floor
const winner = calculateUnitEconomics({ ...DEFAULT_STATE, roi: 5.0, organic: 20 });
assert.equal(winner.status, "profitable");
assert.equal(winner.isPaidRoasProfitable, true);
assert.ok(winner.netProfit > 4.0);
assert.equal(Number(winner.paidOnlyRoas.toFixed(2)), 4.00);

// 3. UK Market preset preserves 9% referral (and 5% for UK electronics) & GBP symbol
const ukBeauty = calculateUnitEconomics(applyPresetForMarket("beauty", "UK", "self"));
assert.equal(ukBeauty.symbol, "£");
assert.equal(ukBeauty.state.referral, 9.0);

const ukElecFbt = calculateUnitEconomics(applyPresetForMarket("electronics", "UK", "fbt"));
assert.equal(ukElecFbt.symbol, "£");
assert.equal(ukElecFbt.state.referral, 5.0);
assert.ok(ukElecFbt.shippingCost < 5.20);

// 4. Negative pre-ad margin safely returns null ROAS instead of Infinity/NaN
const underwater = calculateUnitEconomics({ ...DEFAULT_STATE, price: 10, cogs: 15 });
assert.equal(underwater.trueBreakEvenRoas, null);
assert.equal(underwater.target20Roas, null);
assert.equal(underwater.isPaidRoasProfitable, false);

// 5. URL query serialization round-trip
const qs = serializeStateToQuery(ukElecFbt.state);
const parsed = parseStateFromQuery(`?${qs}`);
assert.deepEqual(parsed, ukElecFbt.state);

// 6. CSV & Summary export sanity
const csv = buildScenarioCsv(base);
assert.ok(csv.includes("Metric,Value,Unit / Notes"));
assert.ok(csv.includes("Net Profit / Order,-3.49"));
assert.ok(csv.includes("True Break-Even Ad ROAS,2.96"));

const summary = buildSummaryText(base);
assert.ok(summary.includes("-$3.49"));
assert.ok(summary.includes("2.96x"));

console.log("ALL 6 TIKMARGIN UNIT ECONOMICS TESTS PASSED!");
