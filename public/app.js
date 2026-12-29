/**
 * public/app.js
 * Client-side controller for TikMargin Option A Split Workbench (zero dependencies).
 */

import {
  DEFAULT_STATE,
  MARKETS,
  applyPresetForMarket,
  buildScenarioCsv,
  buildSummaryText,
  calculateUnitEconomics,
  formatMoney,
  formatRoas,
  parseStateFromQuery,
  sanitizeState,
  serializeStateToQuery
} from "./calculator-engine.js";

let state = { ...DEFAULT_STATE };

const els = {
  price: document.getElementById("inp-price"),
  cogs: document.getElementById("inp-cogs"),
  shipping: document.getElementById("inp-shipping"),
  referral: document.getElementById("inp-referral"),
  affiliate: document.getElementById("inp-affiliate"),
  sample: document.getElementById("inp-sample"),
  returns: document.getElementById("inp-returns"),
  roi: document.getElementById("inp-roi"),
  organic: document.getElementById("inp-organic"),
  valAffiliate: document.getElementById("val-affiliate"),
  valReturns: document.getElementById("val-returns"),
  valOrganic: document.getElementById("val-organic"),
  kpiProfit: document.getElementById("kpi-profit"),
  kpiMargin: document.getElementById("kpi-margin"),
  kpiCosts: document.getElementById("kpi-costs"),
  kpiBeRoas: document.getElementById("kpi-be-roas"),
  kpiBadge: document.getElementById("kpi-status-badge"),
  gmvReported: document.getElementById("gmv-reported"),
  gmvPaidOnly: document.getElementById("gmv-paid-only"),
  gmvBreakeven: document.getElementById("gmv-breakeven"),
  gmvTarget20: document.getElementById("gmv-target20"),
  gmvPill: document.getElementById("gmv-verdict-pill"),
  gmvCopy: document.getElementById("gmv-verdict-copy"),
  waterfallTitle: document.getElementById("waterfall-title"),
  waterfallRows: document.getElementById("waterfall-rows"),
  barReportedGhost: document.getElementById("bar-reported-ghost"),
  barPaidRoas: document.getElementById("bar-paid-roas"),
  lineBreakeven: document.getElementById("line-breakeven"),
  lineTarget20: document.getElementById("line-target20"),
  legendPaidSwatch: document.getElementById("legend-paid-swatch")
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusIconSvg(kind) {
  if (kind === "profitable") {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3 4.7-5.3"/></svg>';
  }
  if (kind === "thin") {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 3L2 20h20L12 3z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><circle cx="12" cy="16" r="0.8" fill="currentColor"/></svg>';
}

function syncInputsFromState() {
  els.price.value = state.price.toFixed(2);
  els.cogs.value = state.cogs.toFixed(2);
  els.shipping.value = state.shipping.toFixed(2);
  els.referral.value = state.referral.toFixed(1);
  els.affiliate.value = String(Math.round(state.affiliate));
  els.sample.value = state.sample.toFixed(2);
  els.returns.value = String(Math.round(state.returns));
  els.roi.value = state.roi.toFixed(2);
  els.organic.value = String(Math.round(state.organic));
}

function syncControlStyles() {
  document.querySelectorAll(".market-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.market === state.market);
  });
  document.querySelectorAll(".fulfill-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.fulfill === state.fulfillment);
  });
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === state.preset);
  });
}

function render() {
  const res = calculateUnitEconomics(state);
  const sym = res.symbol;

  document.querySelectorAll(".curr-sym").forEach((node) => {
    node.textContent = sym;
  });

  els.valAffiliate.textContent = `${Math.round(res.state.affiliate)}%`;
  els.valReturns.textContent = `${Math.round(res.state.returns)}%`;
  els.valOrganic.textContent = `${Math.round(res.state.organic)}%`;

  // KPI Strip
  els.kpiProfit.textContent = formatMoney(res.netProfit, sym);
  els.kpiMargin.textContent = `${res.netMarginPct.toFixed(1)}%`;
  els.kpiCosts.textContent = formatMoney(res.totalCosts, sym);
  els.kpiBeRoas.textContent = formatRoas(res.trueBreakEvenRoas);

  if (res.status === "profitable") {
    els.kpiProfit.className = "kpi-value is-profit tabular-nums";
    els.kpiBadge.className = "status-badge badge-profit";
    els.kpiBadge.innerHTML = `${statusIconSvg("profitable")}<span>Profitable</span>`;
  } else if (res.status === "thin") {
    els.kpiProfit.className = "kpi-value is-thin tabular-nums";
    els.kpiBadge.className = "status-badge badge-thin";
    els.kpiBadge.innerHTML = `${statusIconSvg("thin")}<span>Thin Margin</span>`;
  } else {
    els.kpiProfit.className = "kpi-value is-loss tabular-nums";
    els.kpiBadge.className = "status-badge badge-loss";
    els.kpiBadge.innerHTML = `${statusIconSvg("losing")}<span>Losing Money</span>`;
  }

  // GMV Max Reality Check
  els.gmvReported.textContent = `${res.reportedRoas.toFixed(2)}x`;
  els.gmvPaidOnly.textContent = `Paid-only: ${res.paidOnlyRoas.toFixed(2)}x`;
  els.gmvPaidOnly.className = `roas-sub-alert tabular-nums ${res.isPaidRoasProfitable ? "is-profit" : "is-loss"}`;
  els.gmvBreakeven.textContent = formatRoas(res.trueBreakEvenRoas);
  els.gmvTarget20.textContent = formatRoas(res.target20Roas);

  if (res.trueBreakEvenRoas === null) {
    els.gmvPill.className = "status-badge badge-loss";
    els.gmvPill.textContent = "Negative Unit Margin";
    els.gmvCopy.textContent =
      "Your pre-ad costs already exceed your selling price. Lower COGS, shipping, or affiliate commission before spending on GMV Max ads.";
  } else if (res.isPaidRoasProfitable) {
    els.gmvPill.className = "status-badge badge-profit";
    els.gmvPill.textContent = "Paid ROAS Cleared";
    els.gmvCopy.textContent = `Even after stripping ${Math.round(res.state.organic)}% organic/affiliate share, your ${res.paidOnlyRoas.toFixed(2)}x paid ROAS clears the ${res.trueBreakEvenRoas.toFixed(2)}x break-even floor.`;
  } else {
    els.gmvPill.className = "status-badge badge-loss";
    els.gmvPill.textContent = "Phantom Profit Alert";
    els.gmvCopy.textContent = `Your ${res.reportedRoas.toFixed(2)}x GMV Max dashboard ROI blends ${Math.round(res.state.organic)}% organic/affiliate sales. Once stripped out, your true paid ROAS (${res.paidOnlyRoas.toFixed(2)}x) is below the ${res.trueBreakEvenRoas.toFixed(2)}x break-even floor.`;
  }

  // SVG ROAS Gauge
  const refHigh = Math.max(
    5,
    res.reportedRoas + 0.5,
    res.trueBreakEvenRoas ? Math.min(res.trueBreakEvenRoas * 1.4, 15) : 5,
    res.target20Roas ? Math.min(res.target20Roas * 1.15, 16) : 5
  );
  const toX = (val) => Math.min(592, Math.max(8, (val / refHigh) * 600));

  const paidColor = res.isPaidRoasProfitable ? "#15803D" : "#BA1A1A";
  els.barReportedGhost.setAttribute("width", toX(res.reportedRoas).toFixed(1));
  els.barPaidRoas.setAttribute("width", toX(res.paidOnlyRoas).toFixed(1));
  els.barPaidRoas.setAttribute("fill", paidColor);
  els.legendPaidSwatch.style.background = paidColor;

  if (res.trueBreakEvenRoas !== null) {
    const beX = toX(res.trueBreakEvenRoas).toFixed(1);
    els.lineBreakeven.setAttribute("x1", beX);
    els.lineBreakeven.setAttribute("x2", beX);
    els.lineBreakeven.style.display = "";
  } else {
    els.lineBreakeven.style.display = "none";
  }

  if (res.target20Roas !== null) {
    const t20X = toX(res.target20Roas).toFixed(1);
    els.lineTarget20.setAttribute("x1", t20X);
    els.lineTarget20.setAttribute("x2", t20X);
    els.lineTarget20.style.display = "";
  } else {
    els.lineTarget20.style.display = "none";
  }

  // Waterfall Rows
  els.waterfallTitle.textContent = `Where every ${formatMoney(res.price, sym)} order goes`;
  const rows = [
    { label: "Product COGS", val: res.cogs, barCls: "bar-cogs", valCls: "" },
    { label: `TikTok Referral Fee (${res.state.referral.toFixed(1)}%)`, val: res.referralCost, barCls: "bar-referral", valCls: "" },
    { label: `Creator Affiliate (${Math.round(res.state.affiliate)}%)`, val: res.affiliateCost, barCls: "bar-affiliate", valCls: "" },
    {
      label: res.state.fulfillment === "fbt" ? "Fulfillment by TikTok (FBT)" : "Self-Ship Postage",
      val: res.shippingCost,
      barCls: "bar-shipping",
      valCls: ""
    },
    { label: "Returns & Free Samples", val: res.samplesAndReturns, barCls: "bar-returns", valCls: "" },
    { label: "GMV Max Ad Spend", val: res.adSpend, barCls: "bar-ad", valCls: "" },
    {
      label: res.netProfit >= 0 ? "Remaining Net Profit" : "Net Loss / Order",
      val: res.netProfit,
      barCls: res.netProfit >= 0 ? "bar-profit" : "bar-loss",
      valCls: res.netProfit >= 0 ? "is-profit" : "is-loss"
    }
  ];

  els.waterfallRows.innerHTML = rows
    .map((item) => {
      const pct = Math.min(100, Math.max(2, (Math.abs(item.val) / res.price) * 100));
      return `
        <div class="wf-row">
          <span class="wf-label">${escapeHtml(item.label)}</span>
          <div class="wf-track">
            <div class="wf-bar ${item.barCls}" style="width:${pct.toFixed(1)}%"></div>
          </div>
          <span class="wf-val tabular-nums ${item.valCls}">${escapeHtml(formatMoney(item.val, sym))}</span>
        </div>
      `;
    })
    .join("");
}

function flashButtonLabel(btnEl, tempText, originalText) {
  const span = btnEl.querySelector("span") || btnEl;
  span.textContent = tempText;
  setTimeout(() => {
    span.textContent = originalText;
  }, 1500);
}

function downloadCsvFile(filename, content) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function bindEvents() {
  const numericFields = [
    "price",
    "cogs",
    "shipping",
    "referral",
    "affiliate",
    "sample",
    "returns",
    "roi",
    "organic"
  ];

  numericFields.forEach((key) => {
    els[key].addEventListener("input", (e) => {
      const raw = parseFloat(e.target.value);
      state[key] = Number.isFinite(raw) ? raw : 0;
      state.preset = "custom";
      syncControlStyles();
      render();
    });
  });

  document.querySelectorAll(".market-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMarket = btn.dataset.market === "UK" ? "UK" : "US";
      if (state.preset !== "custom") {
        state = applyPresetForMarket(state.preset, nextMarket, state.fulfillment);
      } else {
        const meta = MARKETS[nextMarket];
        state = sanitizeState({
          ...state,
          market: nextMarket,
          referral: meta.defaultReferral,
          shipping: state.fulfillment === "fbt" ? meta.fbtDefault : meta.selfShipDefault
        });
      }
      syncInputsFromState();
      syncControlStyles();
      render();
    });
  });

  document.querySelectorAll(".fulfill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextFulfill = btn.dataset.fulfill === "fbt" ? "fbt" : "self";
      if (state.preset !== "custom") {
        state = applyPresetForMarket(state.preset, state.market, nextFulfill);
      } else {
        const meta = MARKETS[state.market];
        state = sanitizeState({
          ...state,
          fulfillment: nextFulfill,
          shipping: nextFulfill === "fbt" ? meta.fbtDefault : meta.selfShipDefault
        });
      }
      syncInputsFromState();
      syncControlStyles();
      render();
    });
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state = applyPresetForMarket(btn.dataset.preset, state.market, state.fulfillment);
      syncInputsFromState();
      syncControlStyles();
      render();
    });
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    state = { ...DEFAULT_STATE };
    syncInputsFromState();
    syncControlStyles();
    window.history.replaceState({}, "", window.location.pathname);
    render();
  });

  const copyBtn = document.getElementById("btn-copy");
  copyBtn.addEventListener("click", async () => {
    const res = calculateUnitEconomics(state);
    try {
      await navigator.clipboard.writeText(buildSummaryText(res));
      flashButtonLabel(copyBtn, "Copied!", "Copy Summary");
    } catch {
      flashButtonLabel(copyBtn, "Copy failed", "Copy Summary");
    }
  });

  const csvBtn = document.getElementById("btn-csv");
  csvBtn.addEventListener("click", () => {
    const res = calculateUnitEconomics(state);
    const filename = `tikmargin-${state.market.toLowerCase()}-${state.preset}-scenario.csv`;
    downloadCsvFile(filename, buildScenarioCsv(res));
    flashButtonLabel(csvBtn, "CSV Downloaded", "Export CSV");
  });

  const shareBtn = document.getElementById("btn-share");
  shareBtn.addEventListener("click", async () => {
    const query = serializeStateToQuery(state);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${query}`;
    window.history.replaceState({}, "", `?${query}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      flashButtonLabel(shareBtn, "Link Copied!", "Share Scenario Link");
    } catch {
      flashButtonLabel(shareBtn, "URL Updated", "Share Scenario Link");
    }
  });

  const waitlistBtn = document.getElementById("btn-waitlist");
  const waitlistMsg = document.getElementById("waitlist-msg");
  waitlistBtn.addEventListener("click", () => {
    waitlistBtn.disabled = true;
    waitlistBtn.textContent = "Vote Recorded";
    waitlistMsg.textContent = "Thanks! We are prioritizing the $9 100-SKU bulk CSV profit & GMV Max simulator pack.";
  });
}

function init() {
  const fromUrl = parseStateFromQuery(window.location.search);
  if (fromUrl) {
    state = fromUrl;
  }
  syncInputsFromState();
  syncControlStyles();
  bindEvents();
  render();
}

document.addEventListener("DOMContentLoaded", init);
