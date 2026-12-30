/**
 * src/worker.js
 * Cloudflare Workers entrypoint for TikMargin (TikTok Shop Fee & Profit Calculator).
 * Serves explicit crawler metadata routes with observability telemetry and delegates
 * all static application assets to ./public via env.ASSETS.
 */

const SITE_ORIGIN = "https://tikmargin.leanutils.com";

const ROBOTS_TXT = `User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;

const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_ORIGIN}/</loc>
    <lastmod>2026-12-30</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/about</loc>
    <lastmod>2026-12-30</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/privacy</loc>
    <lastmod>2026-12-30</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/terms</loc>
    <lastmod>2026-12-30</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>
</urlset>
`;

const LLMS_TXT = `# TikMargin — TikTok Shop Fee & Profit Calculator (2026)

> Free, zero-login TikTok Shop fee and net profit calculator for US (USD, 6% standard referral fee) and UK (GBP, 9% referral fee) sellers. Calculates true per-order net profit, hidden fees, unit economics waterfall, and GMV Max True Break-Even Ad ROAS after stripping blended organic/affiliate sales.

Canonical URL: ${SITE_ORIGIN}/

## Key Features
- [TikTok Shop Fee & Profit Calculator](${SITE_ORIGIN}/): Instant US & UK seller margin calculator with 5 category presets (Beauty, Home & Kitchen, Apparel, Supplements, Electronics).
- [GMV Max Reality Check](${SITE_ORIGIN}/#gmv-max-check): Converts TikTok's reported GMV Max ROI into paid-only ROAS by removing organic/affiliate share and compares it against True Break-Even ROAS and 20% Target Margin ROAS.
- [2026 TikTok Shop Fee Guide](${SITE_ORIGIN}/#fee-guide): Unit economics waterfall breakdown and 2026 US/UK fee reference table.
- [TikTok Shop Seller FAQ](${SITE_ORIGIN}/#faq): Direct answers on 2026 TikTok Shop fees, Phantom Profit on GMV Max, and Break-Even ROAS math.
`;

export default {
  async fetch(request, env, _ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return new Response(
        JSON.stringify({
          ok: true,
          service: "tiktok-shop-profit-calculator",
          timestamp: new Date().toISOString()
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
          }
        }
      );
    }

    if (
      url.pathname === "/robots.txt" ||
      url.pathname === "/sitemap.xml" ||
      url.pathname === "/llms.txt"
    ) {
      console.log(
        JSON.stringify({
          event: "crawler_file_served",
          path: url.pathname,
          method: request.method,
          userAgent: (request.headers.get("user-agent") || "").slice(0, 160),
          colo: request.cf?.colo || "unknown"
        })
      );

      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method Not Allowed", {
          status: 405,
          headers: { Allow: "GET, HEAD" }
        });
      }

      const body =
        url.pathname === "/robots.txt"
          ? ROBOTS_TXT
          : url.pathname === "/sitemap.xml"
            ? SITEMAP_XML
            : LLMS_TXT;
      const contentType =
        url.pathname === "/sitemap.xml"
          ? "application/xml; charset=utf-8"
          : "text/plain; charset=utf-8";

      return new Response(request.method === "HEAD" ? null : body, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=300",
          "X-Content-Type-Options": "nosniff"
        }
      });
    }

    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  }
};
