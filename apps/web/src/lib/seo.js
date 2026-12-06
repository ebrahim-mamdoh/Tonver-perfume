/* =========================================================
   SEO / GEO / AEO
   One place that decides, for every URL, the page title,
   description, canonical link, social preview (Open Graph)
   and structured data (JSON-LD) that Google, social apps and
   AI assistants read. Used by:
     - scripts/prerender.mjs  → written into each static HTML page
     - store/Seo.jsx          → kept in sync while browsing
   ========================================================= */
import { COLLECTIONS, STORE } from "../config";

/* Set at build time (vite.config.js): custom SITE_URL, else the Vercel production domain */
export const SITE_URL = String(import.meta.env.VITE_SITE_URL || "https://tonver-perfume.vercel.app").replace(/\/+$/, "");

export const BRAND = {
  name: STORE.name,
  alternateName: ["Tonver Perfume", "Tonver Exclusive Perfume", "تونفر", "عطور تونفر"],
  slogan: "Luxury inspired. Bold. Timeless.",
  description:
    "Tonver is an Egyptian fragrance house making long-lasting, luxury-inspired extrait perfumes at an honest price, bottled in a signature round glass with a natural wooden cap.",
  descriptionAr: "تونفر علامة عطور مصرية بتقدّم عطور فاخرة وثابتة بتركيز إكستريت وبسعر عادل، في زجاجة مدوّرة مميزة بغطاء خشب طبيعي.",
  logo: "/assets/logo.webp",
  ogImage: "/assets/og/tonver-og.jpg",
  ogImageAlt: "Tonver – تونفر: three Tonver perfume bottles with wooden caps at sunset — فخامة مُلهِمة، جريئة وخالدة",
  country: "EG",
  currency: "EGP",
};

const CATEGORY_TEXT = {
  him: { label: "men's perfume", gender: "male" },
  her: { label: "women's perfume", gender: "female" },
  unisex: { label: "unisex perfume", gender: "unisex" },
  bundle: { label: "perfume gift set" },
};

const COLLECTION_SEO = {
  all: { title: "Shop All Perfumes", what: "luxury-inspired extrait perfumes for men and women" },
  "for-him": { title: "Men's Perfumes — For Him", what: "long-lasting men's perfumes" },
  "for-her": { title: "Women's Perfumes — For Her", what: "long-lasting women's perfumes" },
  unisex: { title: "Unisex Perfumes", what: "unisex perfumes to share" },
  bundles: { title: "Perfume Bundles & Gift Sets", what: "perfume bundles and gift sets" },
};

/* ---------- helpers ---------- */
export const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/* /products/7-oud-nights-set — the number keeps old /products/7 links working */
export const productPath = (p) => {
  const slug = slugify(p?.name?.en);
  return `/products/${p.id}${slug ? `-${slug}` : ""}`;
};
export const idFromParam = (param) => String(param ?? "").match(/^\d+/)?.[0] ?? String(param ?? "");

export const absUrl = (u) => {
  if (!u || /^data:/.test(u)) return "";
  if (/^https?:\/\//.test(u)) return u;
  return SITE_URL + (u.startsWith("/") ? u : `/${u}`);
};

const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
/* multi-line text ("Top: …\nHeart: …") → "Top: …; Heart: …" */
export const lines = (s) =>
  String(s || "")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join("; ");
export const clip = (s, n = 158) => {
  const t = clean(s);
  if (t.length <= n) return t;
  const cut = t.slice(0, n - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 20))}…`;
};
const firstSentences = (s, n = 2) => (clean(s).match(/[^.!?]+[.!?]+/g) || [clean(s)]).slice(0, n).join(" ").trim();
const money = (n) => `LE ${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const en = (v) => (v && (v.en || v.ar)) || "";

export const minPrice = (products) => products.reduce((m, p) => (p.price > 0 && p.price < m ? p.price : m), Infinity);

/* ---------- structured data pieces ---------- */
const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;

function returnPolicy() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: BRAND.country,
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: 14,
    returnMethod: "https://schema.org/ReturnByMail",
    url: absUrl("/pages/refund"),
  };
}

function shippingDetails() {
  return {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: BRAND.country },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 5, unitCode: "DAY" },
    },
  };
}

function organization(content) {
  const sameAs = Object.values(content?.social || {}).filter((u) => /^https?:\/\//.test(u || ""));
  return {
    "@type": "OnlineStore",
    "@id": ORG_ID,
    name: BRAND.name,
    alternateName: BRAND.alternateName,
    url: `${SITE_URL}/`,
    logo: { "@type": "ImageObject", url: absUrl(BRAND.logo), width: 520, height: 396 },
    image: absUrl(BRAND.ogImage),
    slogan: BRAND.slogan,
    description: BRAND.description,
    areaServed: { "@type": "Country", name: "Egypt" },
    currenciesAccepted: BRAND.currency,
    paymentAccepted: "Cash on delivery, Credit card",
    sameAs,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      availableLanguage: ["English", "Arabic"],
      areaServed: BRAND.country,
      url: absUrl("/pages/contact"),
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "12:00",
        closes: "23:59",
      },
    },
    hasMerchantReturnPolicy: returnPolicy(),
  };
}

function website() {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: `${SITE_URL}/`,
    name: BRAND.name,
    alternateName: BRAND.alternateName,
    description: BRAND.description,
    inLanguage: ["en", "ar"],
    publisher: { "@id": ORG_ID },
  };
}

function breadcrumb(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absUrl(path) })),
  };
}

/* "LONG LASTING & HIGHLY CONCENTRATED" → "Long lasting & highly concentrated" */
const calm = (s) => (s && s === s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.charAt(0) + s.slice(1).toLowerCase() : s);

/* Drop all-caps heading lines ("LONG LASTING & HIGHLY CONCENTRATED") from body text */
const prose = (s) =>
  String(s || "")
    .split(/\n+/)
    .filter((l) => !(l.trim() && l === l.toUpperCase() && /[A-Z]{3}/.test(l)))
    .join("\n");

export function productDescription(p) {
  const parts = [prose(en(p.description)) && firstSentences(prose(en(p.description))), calm(en(p.inspired)), calm(en(p.tagline)) && `${calm(en(p.tagline)).replace(/[.!]+$/, "")}.`].filter(Boolean);
  if (parts.length) return clean(parts.join(" "));
  const kind = CATEGORY_TEXT[p.category]?.label || "perfume";
  return `${en(p.name)} by Tonver — a long-lasting, luxury-inspired ${kind}${p.size && p.category !== "bundle" ? ` in a ${p.size} bottle` : ""}.`;
}

function productLd(p, reviews = []) {
  const url = absUrl(productPath(p));
  const images = [p.image, p.image2].map(absUrl).filter(Boolean);
  const cat = CATEGORY_TEXT[p.category];
  const offer = {
    "@type": "Offer",
    url,
    priceCurrency: BRAND.currency,
    price: Number(p.price).toFixed(2),
    availability: p.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: { "@id": ORG_ID },
    shippingDetails: shippingDetails(),
    hasMerchantReturnPolicy: returnPolicy(),
  };
  if (p.comparePrice && p.comparePrice > p.price) {
    offer.priceSpecification = [
      { "@type": "UnitPriceSpecification", price: Number(p.price).toFixed(2), priceCurrency: BRAND.currency },
      {
        "@type": "UnitPriceSpecification",
        priceType: "https://schema.org/StrikethroughPrice",
        price: Number(p.comparePrice).toFixed(2),
        priceCurrency: BRAND.currency,
      },
    ];
  }
  const ld = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: en(p.name),
    ...(p.name?.ar ? { alternateName: p.name.ar } : {}),
    description: productDescription(p),
    url,
    image: images,
    sku: `TONVER-${p.id}`,
    brand: { "@type": "Brand", name: BRAND.name },
    category: "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne",
    ...(p.size ? { size: p.size } : {}),
    ...(cat?.gender ? { audience: { "@type": "PeopleAudience", suggestedGender: cat.gender } } : {}),
    offers: offer,
  };
  const notes = lines(en(p.notes));
  if (notes) ld.additionalProperty = [{ "@type": "PropertyValue", name: p.category === "bundle" ? "What's inside" : "Fragrance notes", value: notes }];
  if (reviews.length) {
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    ld.aggregateRating = { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length, bestRating: 5, worstRating: 1 };
    ld.review = reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.name },
      datePublished: String(r.date).slice(0, 10),
      ...(r.title ? { name: r.title } : {}),
      reviewBody: r.body,
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    }));
  }
  return ld;
}

function itemList(products) {
  return {
    "@type": "ItemList",
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(productPath(p)), name: en(p.name) })),
  };
}

/* "Which perfume should I choose?" — answered from the live catalogue */
export function catalogueFaq(products) {
  const names = (cat, lang) => products.filter((p) => p.category === cat).map((p) => p.name?.[lang] || en(p.name));
  const build = (lang, labels, sep, setsLabel, fromLabel) => {
    const parts = ["him", "her", "unisex"]
      .map((cat, i) => [labels[i], names(cat, lang)])
      .filter(([, n]) => n.length)
      .map(([l, n]) => `${l}: ${n.join(sep)}`);
    if (!parts.length) return "";
    const sets = names("bundle", lang);
    const low = minPrice(products);
    return (
      parts.join(lang === "ar" ? "؛ " : "; ") +
      "." +
      (sets.length ? ` ${setsLabel}: ${sets.join(sep)}.` : "") +
      (Number.isFinite(low) ? ` ${fromLabel} ${lang === "ar" ? `${Number(low).toLocaleString("en-US")} ج.م` : money(low)}.` : "")
    );
  };
  const enA = build("en", ["For him", "For her", "Unisex"], ", ", "Gift sets", "Prices start from");
  if (!enA) return null;
  return {
    q: { en: "Which Tonver perfumes are available?", ar: "إيه عطور تونفر المتاحة؟" },
    a: { en: enA, ar: build("ar", ["للرجال", "للنساء", "للجنسين"], "، ", "الباكدجات", "الأسعار بتبدأ من") },
  };
}

export const faqItems = (content, products) => {
  const list = (content?.faq || []).filter((f) => en(f.q) && en(f.a));
  const extra = catalogueFaq(products);
  return extra ? [...list, extra] : list;
};

function faqLd(items) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: en(f.q), acceptedAnswer: { "@type": "Answer", text: en(f.a) } })),
  };
}

/* ---------- per-URL SEO ---------- */
const SUFFIX = ` | ${BRAND.name}`;

export function buildSeo(pathname, { products = [], content, reviews = [] } = {}) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const low = minPrice(products);
  const from = Number.isFinite(low) ? ` from ${money(low)}` : "";
  const base = {
    title: `${BRAND.name} | Luxury-Inspired Extrait Perfumes in Egypt`,
    description: clip(
      `Luxury-inspired extrait perfumes made in Egypt: long-lasting 100 ml scents for him, her & unisex${from}. Free delivery on 3+ items, cash on delivery.`
    ),
    canonical: absUrl(path === "/" ? "/" : path),
    image: absUrl(BRAND.ogImage),
    imageAlt: BRAND.ogImageAlt,
    imageWidth: 1200,
    imageHeight: 630,
    type: "website",
    noindex: false,
    status: 200,
    jsonLd: [organization(content), website()],
  };

  if (path === "/") {
    const faq = faqItems(content, products);
    base.jsonLd.push(
      { "@type": "WebPage", "@id": `${SITE_URL}/#webpage`, url: `${SITE_URL}/`, name: base.title, description: base.description, isPartOf: { "@id": SITE_ID }, about: { "@id": ORG_ID }, primaryImageOfPage: absUrl(BRAND.ogImage) },
      { ...itemList(products.slice(0, 14)), name: "Tonver perfumes" }
    );
    if (faq.length) base.jsonLd.push(faqLd(faq));
    return base;
  }

  let m = path.match(/^\/collections\/([^/]+)$/);
  if (m && COLLECTIONS[m[1]]) {
    const handle = m[1];
    const c = COLLECTIONS[handle];
    const s = COLLECTION_SEO[handle] || { title: c.en, what: "perfumes" };
    const list = c.category ? products.filter((p) => p.category === c.category) : products;
    const lowC = minPrice(list);
    const names = list.slice(0, 4).map((p) => en(p.name)).join(", ");
    return {
      ...base,
      title: `${s.title}${SUFFIX} Egypt`,
      description: clip(
        `Shop Tonver ${s.what} in Egypt${Number.isFinite(lowC) ? ` from ${money(lowC)}` : ""}${names ? `: ${names}` : ""}. Free delivery on 3+ items, cash on delivery.`
      ),
      canonical: absUrl(`/collections/${handle}`),
      jsonLd: [
        ...base.jsonLd,
        {
          "@type": "CollectionPage",
          "@id": `${absUrl(`/collections/${handle}`)}#webpage`,
          url: absUrl(`/collections/${handle}`),
          name: s.title,
          isPartOf: { "@id": SITE_ID },
          mainEntity: itemList(list),
        },
        breadcrumb([["Home", "/"], [s.title, `/collections/${handle}`]]),
      ],
    };
  }

  m = path.match(/^\/products\/([^/]+)$/);
  if (m) {
    const id = idFromParam(m[1]);
    const p = products.find((x) => String(x.id) === id);
    if (!p) return { ...base, title: `Product not found${SUFFIX}`, noindex: true, status: 404 };
    const kind = p.category === "bundle" ? "Perfume Gift Set" : `${CATEGORY_TEXT[p.category]?.gender === "male" ? "Men's " : CATEGORY_TEXT[p.category]?.gender === "female" ? "Women's " : ""}Perfume${p.size ? ` ${p.size}` : ""}`;
    const coll = Object.entries(COLLECTIONS).find(([, c]) => c.category && c.category === p.category);
    const first = firstSentences(prose(en(p.description)), 1) || productDescription(p);
    const price = `${money(p.price)}${p.comparePrice > p.price ? ` (was ${money(p.comparePrice)})` : ""}`;
    const tail = ` ${price}${p.category !== "bundle" && p.size ? ` · ${p.size}` : ""}. ${p.soldOut ? "Currently sold out." : "Free delivery on 3+ items, cash on delivery in Egypt."}`;
    return {
      ...base,
      title: `${en(p.name)} — ${kind}${SUFFIX}`,
      description: `${clip(`${en(p.name)} by Tonver: ${first}`, 158 - tail.length)}${tail}`,
      canonical: absUrl(productPath(p)),
      image: absUrl(p.image) || base.image,
      imageAlt: `${en(p.name)} by Tonver`,
      imageWidth: null,
      imageHeight: null,
      type: "product",
      product: p,
      jsonLd: [
        ...base.jsonLd,
        productLd(p, reviews.filter((r) => String(r.productId) === String(p.id))),
        breadcrumb([
          ["Home", "/"],
          ...(coll ? [[COLLECTION_SEO[coll[0]]?.title || coll[1].en, `/collections/${coll[0]}`]] : []),
          [en(p.name), productPath(p)],
        ]),
      ],
    };
  }

  m = path.match(/^\/pages\/([^/]+)$/);
  if (m && content?.pages?.[m[1]]) {
    const page = content.pages[m[1]];
    const type = { about: "AboutPage", contact: "ContactPage" }[m[1]] || "WebPage";
    const title = en(page.title);
    return {
      ...base,
      title: `${title}${SUFFIX}`,
      description: clip(en(page.body)),
      canonical: absUrl(path),
      jsonLd: [
        ...base.jsonLd,
        { "@type": type, "@id": `${absUrl(path)}#webpage`, url: absUrl(path), name: title, description: clip(en(page.body), 300), isPartOf: { "@id": SITE_ID }, about: { "@id": ORG_ID } },
        breadcrumb([["Home", "/"], [title, path]]),
      ],
    };
  }

  if (path.startsWith("/admin")) return { ...base, title: "Admin", noindex: true };
  return { ...base, title: `Page not found${SUFFIX}`, noindex: true, status: 404 };
}

/* ---------- serialise for static HTML ---------- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const jsonLdString = (items) =>
  JSON.stringify({ "@context": "https://schema.org", "@graph": items }).replace(/</g, "\\u003c");

export function headTags(seo) {
  const t = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<meta name="robots" content="${seo.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"}" />`,
    seo.noindex ? "" : `<link rel="canonical" href="${esc(seo.canonical)}" />`,
    `<meta property="og:type" content="${seo.type === "product" ? "product" : "website"}" />`,
    `<meta property="og:site_name" content="${esc(BRAND.name)}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:locale:alternate" content="ar_EG" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:url" content="${esc(seo.canonical)}" />`,
    `<meta property="og:image" content="${esc(seo.image)}" />`,
    `<meta property="og:image:secure_url" content="${esc(seo.image)}" />`,
    `<meta property="og:image:alt" content="${esc(seo.imageAlt)}" />`,
    seo.imageWidth ? `<meta property="og:image:width" content="${seo.imageWidth}" />` : "",
    seo.imageHeight ? `<meta property="og:image:height" content="${seo.imageHeight}" />` : "",
    `<meta property="og:image:type" content="${/\.webp($|\?)/.test(seo.image) ? "image/webp" : /\.png($|\?)/.test(seo.image) ? "image/png" : "image/jpeg"}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(seo.image)}" />`,
    `<meta name="twitter:image:alt" content="${esc(seo.imageAlt)}" />`,
  ];
  if (seo.product) {
    const p = seo.product;
    t.push(
      `<meta property="product:brand" content="${esc(BRAND.name)}" />`,
      `<meta property="product:price:amount" content="${Number(p.price).toFixed(2)}" />`,
      `<meta property="product:price:currency" content="${BRAND.currency}" />`,
      `<meta property="product:availability" content="${p.soldOut ? "out of stock" : "in stock"}" />`,
      `<meta property="product:condition" content="new" />`,
      `<meta property="product:retailer_item_id" content="TONVER-${p.id}" />`
    );
  }
  t.push(`<script type="application/ld+json" id="ld-json">${jsonLdString(seo.jsonLd)}</script>`);
  return t.filter(Boolean).join("\n    ");
}
