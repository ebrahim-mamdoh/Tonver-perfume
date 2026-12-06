/* =========================================================
   PRERENDER — runs after `vite build` (see package.json).
   Turns every store page into real HTML so that Google, social
   apps (WhatsApp, Facebook, X) and AI assistants that don't run
   JavaScript still see the content, prices and structured data,
   and so visitors see the page before the JavaScript loads.

   Writes into dist/:
     index.html, collections/*.html, products/*.html, pages/*.html
     app.html     → shell for every other URL (admin, new products)
     sitemap.xml, robots.txt, llms.txt
   Data comes from Supabase when configured (Vercel env vars),
   otherwise from the demo products.
   ========================================================= */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const ssrDir = path.join(root, "dist-ssr");
const ssr = await import(pathToFileURL(path.join(ssrDir, "entry-server.js")).href);
const { SITE_URL, BRAND, COLLECTIONS } = ssr;

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const today = new Date().toISOString().slice(0, 10);

/* ---------- data ---------- */
let products, content, reviews = [];
try {
  if (ssr.DB.mode === "supabase") {
    [products, content, reviews] = await Promise.all([
      ssr.DB.listProducts(),
      ssr.DB.getContent(),
      ssr.DB.listPublishedReviews().catch(() => []),
    ]);
  } else {
    products = ssr.demoProducts().filter((p) => p.published);
    content = ssr.mergeContent(null);
  }
} catch (err) {
  // Never block a deploy because the database was unreachable: ship the plain app instead.
  console.warn(`[prerender] could not load data (${err.message}) — skipping prerender.`);
  fs.copyFileSync(path.join(dist, "index.html"), path.join(dist, "app.html"));
  fs.rmSync(ssrDir, { recursive: true, force: true });
  process.exit(0);
}

/* ---------- helpers ---------- */
const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c"); // so text can never close the <script> tag
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const en = (v) => (v && (v.en || v.ar)) || "";
const money = (n) => `LE ${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const fontFile = fs.readdirSync(path.join(dist, "assets")).find((f) => /^assistant-latin-400-normal.*\.woff2$/.test(f));
const supabaseUrl = ssr.DB.mode === "supabase" ? ssr.SUPABASE.url : "";
const preloads = [
  fontFile ? `<link rel="preload" href="/assets/${fontFile}" as="font" type="font/woff2" crossorigin />` : "",
  supabaseUrl ? `<link rel="preconnect" href="${supabaseUrl.replace(/\/+$/, "")}" crossorigin />` : "",
]
  .filter(Boolean)
  .join("\n    ");

/* Prerendered pages: CSS inlined (no render-blocking request) and the app's
   JavaScript loaded once the page has painted — or on the first tap — so it
   never competes with the main image for bandwidth on slow mobile networks. */
const cssTag = template.match(/<link rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/);
const jsTag = template.match(/<script type="module"[^>]*src="([^"]+\.js)"[^>]*><\/script>/);
const cssText = cssTag ? fs.readFileSync(path.join(dist, cssTag[1]), "utf8") : "";
const loader = jsTag
  ? "<script>(function(){var done=0;function go(){if(done)return;done=1;var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src='" +
    jsTag[1] +
    "';document.head.appendChild(s)}" +
    // after the main content has painted (LCP), else after load; never later than 3 s or the first tap
    "function soon(){setTimeout(go,0)}" +
    "var lcp=window.PerformanceObserver&&PerformanceObserver.supportedEntryTypes&&PerformanceObserver.supportedEntryTypes.indexOf('largest-contentful-paint')>-1;" +
    "if(lcp){new PerformanceObserver(function(l){if(l.getEntries().length)soon()}).observe({type:'largest-contentful-paint',buffered:true})}" +
    "else if(document.readyState==='complete')soon();else addEventListener('load',soon);" +
    "setTimeout(go,3000);['pointerdown','keydown','touchstart'].forEach(function(e){addEventListener(e,go,{once:true,passive:true})})})()</script>"
  : "";
const optimise = (html) => {
  let out = html;
  if (cssTag) out = out.replace(cssTag[0], () => "<style>" + cssText + "</style>");
  if (jsTag) out = out.replace(jsTag[0], "").replace("</body>", () => loader + "\n  </body>");
  return out;
};

function page(route, { prerender = true } = {}) {
  const seo = ssr.buildSeo(route, { products, content, reviews });
  // designed share card for this product, if one exists (public/assets/og/products/<id>-<slug>.jpg)
  if (seo.product) {
    const card = `/assets/og/products/${ssr.productPath(seo.product).split("/").pop()}.jpg`;
    if (fs.existsSync(path.join(dist, card))) {
      Object.assign(seo, { image: ssr.absUrl(card), imageWidth: 1200, imageHeight: 630 });
    }
  }
  let head = ssr.headTags(seo);
  let html = "";
  let data = "";
  if (prerender) {
    html = ssr.render(route, { path: route, products, content });
    data = `<script>window.__TONVER__=${json({ path: route, products, content })}</script>`;
  } else {
    // app shell: generic tags only — the app sets the right ones once it knows the page
    head = head
      .split("\n")
      .filter((l) => !/rel="canonical"|og:url|ld\+json/.test(l))
      .join("\n");
  }
  const out = template
    .replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, head)
    .replace("<!--preload-->", preloads)
    .replace("<!--app-html-->", html)
    .replace("<!--app-data-->", data);
  return prerender ? optimise(out) : out;
}

function write(file, body) {
  const out = path.join(dist, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, body);
}

/* ---------- pages ---------- */
const routes = [
  "/",
  ...Object.keys(COLLECTIONS).map((h) => `/collections/${h}`),
  ...products.map((p) => ssr.productPath(p)),
  ...Object.keys(content.pages || {}).map((h) => `/pages/${h}`),
];

write("app.html", page("/", { prerender: false }));
for (const route of routes) {
  // /collections/all → collections/all.html (served at the clean URL, see vercel.json "cleanUrls")
  write(route === "/" ? "index.html" : `${route.slice(1)}.html`, page(route));
}

/* ---------- sitemap.xml ---------- */
const urlEntry = (loc, { priority, images = [] } = {}) =>
  `  <url>\n    <loc>${xml(ssr.absUrl(loc))}</loc>\n    <lastmod>${today}</lastmod>\n` +
  (priority ? `    <priority>${priority}</priority>\n` : "") +
  images
    .filter((i) => i.url)
    .map((i) => `    <image:image>\n      <image:loc>${xml(i.url)}</image:loc>\n    </image:image>\n`)
    .join("") +
  `  </url>`;

write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[
  urlEntry("/", { priority: "1.0", images: [{ url: ssr.absUrl(BRAND.ogImage) }] }),
  ...Object.keys(COLLECTIONS).map((h) => urlEntry(`/collections/${h}`, { priority: "0.8" })),
  ...products.map((p) =>
    urlEntry(ssr.productPath(p), { priority: "0.9", images: [p.image, p.image2].map((u) => ({ url: ssr.absUrl(u) })) })
  ),
  ...Object.keys(content.pages || {}).map((h) => urlEntry(`/pages/${h}`, { priority: "0.4" })),
].join("\n")}
</urlset>
`
);

/* ---------- robots.txt ---------- */
const aiBots = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "CCBot", "Meta-ExternalAgent",
];
write(
  "robots.txt",
  `# Tonver — ${SITE_URL}
User-agent: *
Allow: /
Disallow: /admin

# Search engines and AI assistants are welcome to read and cite the store
${aiBots.map((b) => `User-agent: ${b}`).join("\n")}
Allow: /
Disallow: /admin

Sitemap: ${SITE_URL}/sitemap.xml
`
);

/* ---------- llms.txt (https://llmstxt.org) — a plain summary for AI assistants ---------- */
const byCat = (cat) => products.filter((p) => p.category === cat);
const productLine = (p) => {
  const bits = [
    p.name?.ar ? `Arabic name: ${p.name.ar}` : "",
    money(p.price) + (p.comparePrice > p.price ? ` (was ${money(p.comparePrice)})` : ""),
    p.category !== "bundle" && p.size ? p.size : "",
    p.soldOut ? "sold out" : "in stock",
  ].filter(Boolean);
  const notes = en(p.notes) ? ` ${p.category === "bundle" ? "Inside" : "Notes"}: ${ssr.lines(en(p.notes))}.` : "";
  return `- [${en(p.name)}](${ssr.absUrl(ssr.productPath(p))}): ${bits.join(" · ")}. ${ssr.productDescription(p)}${notes}`;
};
const section = (title, list) => (list.length ? `\n## ${title}\n\n${list.map(productLine).join("\n")}\n` : "");
const faq = ssr.faqItems(content, products);
const prices = products.map((p) => p.price).filter((n) => n > 0);

write(
  "llms.txt",
  `# ${BRAND.name}

> ${BRAND.description} Online store serving all of Egypt, in English and Arabic (${BRAND.descriptionAr}).

Key facts:
- Brand: ${BRAND.name} (Arabic: تونفر) — "${BRAND.slogan}"
- Website: ${SITE_URL}/
- Products: extrait-strength perfumes in 100 ml bottles with a natural wooden cap, plus gift sets
- Prices: ${prices.length ? `${money(Math.min(...prices))} – ${money(Math.max(...prices))}` : "see website"} (Egyptian pounds, EGP)
- Delivery: all governorates in Egypt; Cairo & Giza 1–3 working days, others 3–5 working days; free delivery on orders of 3+ items
- Payment: cash on delivery or card
- Returns: unopened items within 14 days; damaged or wrong items replaced free if reported within 48 hours
- Contact: Instagram and TikTok @_tonver_ (daily 12 PM – 12 AM Cairo time)
${section("Perfumes for him", byCat("him"))}${section("Perfumes for her", byCat("her"))}${section("Unisex perfumes", byCat("unisex"))}${section("Gift sets and bundles", byCat("bundle"))}${section("Other products", products.filter((p) => !["him", "her", "unisex", "bundle"].includes(p.category)))}
## Collections

${Object.entries(COLLECTIONS)
  .map(([h, c]) => `- [${c.en.charAt(0) + c.en.slice(1).toLowerCase()}](${ssr.absUrl(`/collections/${h}`)})`)
  .join("\n")}

## Policies

${Object.entries(content.pages || {})
  .map(([h, pg]) => `- [${en(pg.title)}](${ssr.absUrl(`/pages/${h}`)}): ${en(pg.body).replace(/\s+/g, " ").trim()}`)
  .join("\n")}

## Frequently asked questions

${faq.map((f) => `### ${en(f.q)}\n\n${en(f.a)}`).join("\n\n")}
`
);

/* ---------- .well-known/ard.json — Agentic Resource Discovery (https://agenticresourcediscovery.org/spec/) ---------- */
const host = new URL(SITE_URL).hostname;
const ardEntry = (id, displayName, type, loc, description, representativeQueries) => ({
  identifier: `urn:air:${host}:${id}`,
  displayName,
  type,
  url: ssr.absUrl(loc),
  description,
  representativeQueries,
  updatedAt: new Date().toISOString(),
});
write(
  ".well-known/ard.json",
  JSON.stringify(
    {
      entries: [
        ardEntry("store", `${BRAND.name} online store`, "text/html", "/", BRAND.description, [
          "luxury-inspired perfumes in Egypt",
          "long-lasting extrait perfume 100 ml with cash on delivery",
          "عطور فاخرة ثابتة في مصر",
        ]),
        ardEntry("catalogue", `${BRAND.name} — all perfumes`, "text/html", "/collections/all", "Every Tonver perfume and gift set with prices in EGP.", [
          "Tonver perfume prices",
          "perfume gift sets in Egypt",
        ]),
        ardEntry("llms-txt", `${BRAND.name} summary for AI assistants`, "text/plain", "/llms.txt", "Plain-text summary of the brand, products, prices, delivery, returns and FAQ.", [
          "what does Tonver sell",
          "Tonver delivery and return policy",
        ]),
        ardEntry("sitemap", `${BRAND.name} sitemap`, "application/xml", "/sitemap.xml", "Every page of the store, with product images.", [
          "list all Tonver product pages",
          "Tonver store pages",
        ]),
      ],
    },
    null,
    2
  ) + "\n"
);

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`[prerender] ${routes.length} pages, sitemap.xml, robots.txt, llms.txt → ${SITE_URL} (${ssr.DB.mode} data)`);
