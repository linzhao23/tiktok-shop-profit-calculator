# TikMargin — TikTok Shop Fee & Profit Calculator (2026)

A free, zero-login **TikTok Shop Fee & Profit Calculator** built for US (`USD`, 6% referral fee) and UK (`GBP`, 9% referral fee) sellers, operators, and affiliates.

- **Live Demo**: https://tiktok-shop-profit-calculator.1159882124.workers.dev/
- **Zero Backend API Costs**: 100% deterministic browser-side calculation deployed on Cloudflare Workers Static Assets.
- **Design System**: Built from the Stitch Canvas **TikMargin Ledger** system (`Option A — Power-Seller Split Workbench`).

## Core Features
1. **Complete 2026 Unit Economics**: Models Selling Price, COGS, Self-Ship vs Fulfillment by TikTok (FBT), US/UK Platform Referral Fees, Creator Affiliate Commission (`0–30%`), Free Samples, and Return/Refund Reserves (`0–25%`).
2. **GMV Max Reality Check**: Strips blended organic/affiliate sales share out of TikTok's reported GMV Max ROI to expose true paid-only ROAS against your **True Break-Even Ad ROAS** and **20% Target Margin ROAS**.
3. **Interactive Waterfall + Exports**: Real-time cost waterfall per order, one-click **Copy Summary**, **Export CSV**, and **Share Scenario Link** (URL query persistence).
4. **SEO & AEO Ready**: Explicit `/robots.txt`, `/sitemap.xml`, and `/llms.txt` Worker routes with structured observability logging plus `WebApplication` & `FAQPage` JSON-LD.

## Local Development & Tests

```bash
npm test
npm run dev
```

Visit `http://localhost:8789`.
