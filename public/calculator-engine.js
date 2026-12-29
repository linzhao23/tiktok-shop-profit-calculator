/**
 * public/calculator-engine.js
 * Pure deterministic TikTok Shop unit-economics & GMV Max ROAS engine.
 * Shared by the browser UI and Node.js automated test suite (zero dependencies).
 */

export const MARKETS = {
  US: {
    code: "US",
    currency: "USD",
    symbol: "$",
    defaultReferral: 6.0,
    selfShipDefault: 4.80,
    fbtDefault: 4.25,
    label: "United States (USD | 6%)"
  },
  UK: {
    code: "UK",
    currency: "GBP",
    symbol: "£",
    defaultReferral: 9.0,
    selfShipDefault: 3.45,
    fbtDefault: 2.95,
    label: "United Kingdom (GBP | 9%)"
  }
};

export const CATEGORY_PRESETS = {
  beauty: {
    id: "beauty",
    label: "Beauty",
    price: 29.99,
    cogs: 6.50,
    shippingUS: 4.80,
    shippingUK: 3.45,
    referralUS: 6.0,
    referralUK: 9.0,
    affiliate: 15,
    sample: 1.20,
    returns: 8,
    roi: 2.20,
    organic: 35
  },
  home: {
    id: "home",
    label: "Home & Kitchen",
    price: 38.00,
    cogs: 10.20,
    shippingUS: 6.40,
    shippingUK: 4.60,
    referralUS: 6.0,
    referralUK: 9.0,
    affiliate: 12,
    sample: 0.80,
    returns: 6,
    roi: 2.60,
    organic: 30
  },
  apparel: {
    id: "apparel",
    label: "Apparel",
    price: 34.50,
    cogs: 8.90,
    shippingUS: 5.10,
    shippingUK: 3.70,
    referralUS: 6.0,
    referralUK: 9.0,
    affiliate: 15,
    sample: 1.10,
    returns: 14,
    roi: 2.35,
    organic: 32
  },
  supplements: {
    id: "supplements",
    label: "Supplements",
    price: 42.00,
    cogs: 7.40,
    shippingUS: 4.50,
    shippingUK: 3.30,
    referralUS: 6.0,
    referralUK: 9.0,
    affiliate: 20,
    sample: 1.80,
    returns: 5,
    roi: 2.10,
    organic: 40
  },
  electronics: {
    id: "electronics",
    label: "Electronics",
    price: 54.00,
    cogs: 21.00,
    shippingUS: 6.90,
    shippingUK: 5.20,
    referralUS: 6.0,
    referralUK: 5.0,
    affiliate: 10,
    sample: 0.60,
    returns: 10,
    roi: 3.10,
    organic: 25
  }
};

export const DEFAULT_STATE = {
  market: "US",
  preset: "beauty",
  price: 29.99,
  cogs: 6.50,
  fulfillment: "self",
  shipping: 4.80,
  referral: 6.0,
  affiliate: 15,
  sample: 1.20,
  returns: 8,
  roi: 2.20,
  organic: 35
};

function clamp(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeState(raw = {}) {
  const market = raw.market === "UK" ? "UK" : "US";
  const fulfillment = raw.fulfillment === "fbt" ? "fbt" : "self";
  const preset = raw.preset && CATEGORY_PRESETS[raw.preset] ? raw.preset : "custom";

  return {
    market,
    preset,
    price: clamp(raw.price, 0.01, 100000, DEFAULT_STATE.price),
    cogs: clamp(raw.cogs, 0, 100000, DEFAULT_STATE.cogs),
    fulfillment,
    shipping: clamp(raw.shipping, 0, 10000, DEFAULT_STATE.shipping),
    referral: clamp(raw.referral, 0, 50, MARKETS[market].defaultReferral),
    affiliate: clamp(raw.affiliate, 0, 60, DEFAULT_STATE.affiliate),
    sample: clamp(raw.sample, 0, 10000, DEFAULT_STATE.sample),
    returns: clamp(raw.returns, 0, 50, DEFAULT_STATE.returns),
    roi: clamp(raw.roi, 0.1, 50, DEFAULT_STATE.roi),
    organic: clamp(raw.organic, 0, 90, DEFAULT_STATE.organic)
  };
}

export function applyPresetForMarket(presetId, market = "US", fulfillment = "self") {
  const p = CATEGORY_PRESETS[presetId] || CATEGORY_PRESETS.beauty;
  const isUK = market === "UK";
  const baseShipping = isUK ? p.shippingUK : p.shippingUS;
  const shipping = fulfillment === "fbt" ? Number((baseShipping * 0.88).toFixed(2)) : baseShipping;

  return sanitizeState({
    market,
    preset: p.id,
    price: p.price,
    cogs: p.cogs,
    fulfillment,
    shipping,
    referral: isUK ? p.referralUK : p.referralUS,
    affiliate: p.affiliate,
    sample: p.sample,
    returns: p.returns,
    roi: p.roi,
    organic: p.organic
  });
}

/**
 * Core deterministic TikTok Shop unit-economics calculation.
 * - Referral fee = Selling Price * referral%
 * - Affiliate fee = Selling Price * affiliate%
 * - Return reserve = (COGS + Shipping + Referral Fee) * returns%
 *   (models unrecoverable fulfillment + partial inventory/fee friction per returned unit)
 * - Pre-Ad Contribution = Price - (COGS + Referral + Affiliate + Shipping + Sample + Return Reserve)
 * - True Break-Even ROAS = Price / Pre-Ad Contribution (null if pre-ad contribution <= 0)
 * - 20% Margin Target ROAS = Price / (Pre-Ad Contribution - 0.20 * Price) (null if <= 0)
 * - Blended GMV Max Ad Spend = Price / Reported GMV Max ROI
 * - Effective Paid-Only ROAS = Reported GMV Max ROI * (1 - Organic/Affiliate Share%)
 */
export function calculateUnitEconomics(inputState) {
  const s = sanitizeState(inputState);
  const marketMeta = MARKETS[s.market];

  const price = s.price;
  const referralCost = price * (s.referral / 100);
  const affiliateCost = price * (s.affiliate / 100);
  const returnReserve = (s.cogs + s.shipping + referralCost) * (s.returns / 100);
  const samplesAndReturns = returnReserve + s.sample;

  const preAdCosts = s.cogs + referralCost + affiliateCost + s.shipping + samplesAndReturns;
  const preAdContribution = price - preAdCosts;
  const preAdMarginPct = (preAdContribution / price) * 100;

  const trueBreakEvenRoas = preAdContribution > 0 ? price / preAdContribution : null;
  const target20Contrib = preAdContribution - price * 0.20;
  const target20Roas = target20Contrib > 0 ? price / target20Contrib : null;

  const adSpend = price / s.roi;
  const totalCosts = preAdCosts + adSpend;
  const netProfit = price - totalCosts;
  const netMarginPct = (netProfit / price) * 100;

  const paidOnlyRoas = s.roi * (1 - s.organic / 100);
  const maxCpa = Math.max(0, preAdContribution);
  const isPaidRoasProfitable =
    trueBreakEvenRoas !== null && paidOnlyRoas >= trueBreakEvenRoas;

  let status = "losing";
  if (netProfit >= price * 0.10) status = "profitable";
  else if (netProfit >= 0) status = "thin";

  return {
    state: s,
    symbol: marketMeta.symbol,
    currency: marketMeta.currency,
    price,
    cogs: s.cogs,
    referralCost,
    affiliateCost,
    shippingCost: s.shipping,
    sampleCost: s.sample,
    returnReserve,
    samplesAndReturns,
    preAdCosts,
    preAdContribution,
    preAdMarginPct,
    adSpend,
    totalCosts,
    netProfit,
    netMarginPct,
    maxCpa,
    reportedRoas: s.roi,
    paidOnlyRoas,
    trueBreakEvenRoas,
    target20Roas,
    isPaidRoasProfitable,
    status
  };
}

export function formatMoney(value, symbol = "$") {
  const sign = value < 0 ? "-" : "";
  return `${sign}${symbol}${Math.abs(value).toFixed(2)}`;
}

export function formatRoas(value) {
  if (value === null || !Number.isFinite(value)) return "Unprofitable";
  return `${value.toFixed(2)}x`;
}

export function serializeStateToQuery(state) {
  const s = sanitizeState(state);
  const params = new URLSearchParams();
  params.set("m", s.market);
  if (s.preset !== "custom") params.set("cat", s.preset);
  params.set("p", s.price.toFixed(2));
  params.set("c", s.cogs.toFixed(2));
  params.set("f", s.fulfillment);
  params.set("sh", s.shipping.toFixed(2));
  params.set("ref", s.referral.toFixed(1));
  params.set("aff", String(Math.round(s.affiliate)));
  params.set("sm", s.sample.toFixed(2));
  params.set("ret", String(Math.round(s.returns)));
  params.set("roi", s.roi.toFixed(2));
  params.set("org", String(Math.round(s.organic)));
  return params.toString();
}

export function parseStateFromQuery(searchString) {
  const params = new URLSearchParams(searchString || "");
  if (!params.has("p") && !params.has("m") && !params.has("cat")) {
    return null;
  }
  return sanitizeState({
    market: params.get("m") || DEFAULT_STATE.market,
    preset: params.get("cat") || "custom",
    price: params.has("p") ? Number(params.get("p")) : DEFAULT_STATE.price,
    cogs: params.has("c") ? Number(params.get("c")) : DEFAULT_STATE.cogs,
    fulfillment: params.get("f") || DEFAULT_STATE.fulfillment,
    shipping: params.has("sh") ? Number(params.get("sh")) : DEFAULT_STATE.shipping,
    referral: params.has("ref") ? Number(params.get("ref")) : DEFAULT_STATE.referral,
    affiliate: params.has("aff") ? Number(params.get("aff")) : DEFAULT_STATE.affiliate,
    sample: params.has("sm") ? Number(params.get("sm")) : DEFAULT_STATE.sample,
    returns: params.has("ret") ? Number(params.get("ret")) : DEFAULT_STATE.returns,
    roi: params.has("roi") ? Number(params.get("roi")) : DEFAULT_STATE.roi,
    organic: params.has("org") ? Number(params.get("org")) : DEFAULT_STATE.organic
  });
}

function escapeCsvCell(val) {
  const str = String(val ?? "");
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function buildScenarioCsv(result) {
  const s = result.state;
  const rows = [
    ["Metric", "Value", "Unit / Notes"],
    ["Market", s.market, result.currency],
    ["Fulfillment Method", s.fulfillment === "fbt" ? "Fulfillment by TikTok (FBT)" : "Self-Ship", ""],
    ["Selling Price", result.price.toFixed(2), result.currency],
    ["Product Cost (COGS)", result.cogs.toFixed(2), result.currency],
    ["Platform Referral Fee", result.referralCost.toFixed(2), `${s.referral.toFixed(1)}%`],
    ["Creator Affiliate Commission", result.affiliateCost.toFixed(2), `${s.affiliate}%`],
    ["Shipping / Fulfillment Cost", result.shippingCost.toFixed(2), result.currency],
    ["Free Sample & Promo Cost", result.sampleCost.toFixed(2), result.currency],
    ["Return / Refund Reserve", result.returnReserve.toFixed(2), `${s.returns}% return rate`],
    ["Pre-Ad Contribution Margin", result.preAdContribution.toFixed(2), `${result.preAdMarginPct.toFixed(1)}%`],
    ["Reported GMV Max ROI", result.reportedRoas.toFixed(2), "x (Blended)"],
    ["Organic / Affiliate Blended Share", String(s.organic), "%"],
    ["Effective Paid-Only ROAS", result.paidOnlyRoas.toFixed(2), "x (After stripping organic share)"],
    ["Estimated GMV Max Ad Spend / Order", result.adSpend.toFixed(2), result.currency],
    ["Total Fees & Costs / Order", result.totalCosts.toFixed(2), result.currency],
    ["Net Profit / Order", result.netProfit.toFixed(2), `${result.netMarginPct.toFixed(1)}% net margin`],
    ["Max Break-Even CPA", result.maxCpa.toFixed(2), result.currency],
    ["True Break-Even Ad ROAS", result.trueBreakEvenRoas ? result.trueBreakEvenRoas.toFixed(2) : "N/A", "x (Zero-profit floor)"],
    ["20% Margin Target ROAS", result.target20Roas ? result.target20Roas.toFixed(2) : "N/A", "x (Healthy scale goal)"]
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n") + "\n";
}

export function buildSummaryText(result) {
  const s = result.state;
  return [
    `TikMargin — TikTok Shop Profit Summary (${s.market} / ${result.currency})`,
    `Selling Price: ${formatMoney(result.price, result.symbol)} | COGS: ${formatMoney(result.cogs, result.symbol)}`,
    `Referral (${s.referral.toFixed(1)}%): ${formatMoney(result.referralCost, result.symbol)} | Affiliate (${s.affiliate}%): ${formatMoney(result.affiliateCost, result.symbol)}`,
    `Fulfillment (${s.fulfillment === "fbt" ? "FBT" : "Self-Ship"}): ${formatMoney(result.shippingCost, result.symbol)} | Returns & Samples: ${formatMoney(result.samplesAndReturns, result.symbol)}`,
    `GMV Max Ad Spend (${result.reportedRoas.toFixed(2)}x reported ROI): ${formatMoney(result.adSpend, result.symbol)}`,
    `Net Profit / Order: ${formatMoney(result.netProfit, result.symbol)} (${result.netMarginPct.toFixed(1)}% margin)`,
    `True Paid-Only ROAS: ${result.paidOnlyRoas.toFixed(2)}x vs Break-Even Floor: ${formatRoas(result.trueBreakEvenRoas)} | 20% Target ROAS: ${formatRoas(result.target20Roas)}`
  ].join("\n");
}
