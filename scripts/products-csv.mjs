#!/usr/bin/env node
/* =========================================================
   PRODUCTS CSV — template for the client + one-step import
   ---------------------------------------------------------
   1) Make the template to send to the client:
        node scripts/products-csv.mjs template
      → client-data/tonver-products.csv

   2) When the client sends it back (this CSV, or the Google Form responses
      sheet downloaded as CSV — photos uploaded in the form are fetched from Drive):
        node scripts/products-csv.mjs import client-data/tonver-products.csv --images client-data/photos
      → checks every row, copies photos to apps/web/public/assets/products/tonver/
      → writes supabase/import-products.sql
        (paste it in Supabase → SQL Editor → Run, once)

   Rows are matched to existing products by English name:
   existing → updated (empty cells keep the old value), new → added.
   No dependencies: plain Node 18+.
   ========================================================= */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMG_DIR = path.join(ROOT, "apps/web/public/assets/products/tonver");
const IMG_URL = "/assets/products/tonver";

/* Columns: [key, header shown to the client, hint shown in the hint row] */
const COLUMNS = [
  ["category", "الفئة *", "# للرجال / للنساء / للجنسين / باكدج"],
  ["name_en", "الاسم بالإنجليزي *", "Tobacco Vanilla"],
  ["name_ar", "الاسم بالعربي", "توباكو فانيلا"],
  ["price", "السعر (ج.م) *", "رقم بس: 650"],
  ["compare_price", "السعر قبل الخصم", "لو فيه خصم: 800 — لو مفيش سيبه فاضي"],
  ["size", "الحجم", "100ml أو 5 × 10ml"],
  ["tagline_en", "سطر صغير فوق الاسم (إنجليزي)", "WARM · SMOKY · ORIENTAL"],
  ["tagline_ar", "سطر صغير فوق الاسم (عربي)", "دافي · مدخّن · شرقي"],
  ["inspired_en", "مستوحى من (إنجليزي)", "للعطور بس: Inspired by …"],
  ["inspired_ar", "مستوحى من (عربي)", "مستوحى من …"],
  ["description_en", "الوصف (إنجليزي)", "فقرة عن العطر"],
  ["description_ar", "الوصف (عربي)", "فقرة عن العطر"],
  ["notes_en", "النوتات / محتويات الباكدج (إنجليزي)", "عطر: Top / Heart / Base — باكدج: العطور اللي جواه، كل واحد في سطر (Alt+Enter)"],
  ["notes_ar", "النوتات / محتويات الباكدج (عربي)", "نفس اللي فوق بالعربي"],
  ["performance_en", "الثبات والفوحان (إنجليزي)", "Longevity: 8–10 hours …"],
  ["performance_ar", "الثبات والفوحان (عربي)", "الثبات: 8–10 ساعات …"],
  ["image", "اسم ملف الصورة الأساسية *", "اسم الصورة في فولدر الصور: tobacco-vanilla.jpg"],
  ["image2", "اسم ملف الصورة التانية", "اختياري — بتظهر لما الماوس يقف على المنتج"],
  ["best_rank", "ترتيب الأكثر مبيعًا", "اختياري: 1 = الأول"],
  ["sold_out", "نفذت الكمية؟", "نعم / لا"],
];
const KEYS = COLUMNS.map((c) => c[0]);
const TEXT_KEYS = ["name_ar", "size", "tagline_en", "tagline_ar", "inspired_en", "inspired_ar", "description_en", "description_ar", "notes_en", "notes_ar", "performance_en", "performance_ar"];

/* ---------- prefilled rows (from supabase/seed-bundles.sql) ---------- */
const BUNDLE_PERF_EN = "5 travel sprays × 10ml (≈ 150 sprays each)\nExtrait de Parfum concentration\nGift-ready Tonver box";
const BUNDLE_PERF_AR = "5 بخاخات سفر × 10 مل (حوالي 150 بخة لكل واحدة)\nتركيز Extrait de Parfum\nعلبة تونفر جاهزة للهدية";
const bundle = (name_en, name_ar, tagline_en, tagline_ar, description_en, description_ar, notes_en, notes_ar) => ({
  category: "باكدج", name_en, name_ar, price: "650", compare_price: "800", size: "5 × 10ml",
  tagline_en, tagline_ar, description_en, description_ar, notes_en, notes_ar,
  performance_en: BUNDLE_PERF_EN, performance_ar: BUNDLE_PERF_AR,
  image: `${IMG_URL}/bundle-open.webp`, image2: `${IMG_URL}/bundle-closed.webp`, sold_out: "لا",
});
const PREFILL = [
  ...[
    ["Tobacco Vanilla", "توباكو فانيلا"],
    ["Cognac Spice", "كونياك سبايس"],
    ["Pistachio Gelato", "جيلاتو الفستق"],
    ["Fruity Musk", "فروتي مسك"],
    ["Tropical Coconut", "تروبيكال كوكونت"],
    ["Berry Blossom", "بيري بلوسوم"],
  ].map(([name_en, name_ar]) => ({ name_en, name_ar, size: "100ml", sold_out: "لا" })),
  bundle("Oud Nights Set", "باكدج ليالي العود", "WARM · SMOKY · ORIENTAL", "دافي · مدخّن · شرقي",
    "Five rich, warm scents for evenings and cold nights, inspired by Arabian majlis gatherings, glowing lanterns and burning oud.",
    "خمس عطور دافية وغنية للسهرات والليالي الباردة، مستوحاة من جلسات المجلس العربي ونور الفوانيس وريحة العود.",
    "• Tobacco Vanilla — 10ml\n• Cognac Spice — 10ml\n• Pistachio Gelato — 10ml\n• Fruity Musk — 10ml\n• Tropical Coconut — 10ml",
    "• توباكو فانيلا — 10 مل\n• كونياك سبايس — 10 مل\n• جيلاتو الفستق — 10 مل\n• فروتي مسك — 10 مل\n• تروبيكال كوكونت — 10 مل"),
  bundle("Summer Escape Set", "باكدج هروب الصيف", "FRESH · FRUITY · SUNNY", "منعش · فواكه · مشمس",
    "Your holiday in a box. Bright, juicy and beachy scents made for hot days, the pool and the coast.",
    "إجازتك في علبة. ريحات منعشة وفواكه وريحة بحر، معمولة للأيام الحر والبيسين والساحل.",
    "• Tropical Coconut — 2 × 10ml\n• Fruity Musk — 10ml\n• Berry Blossom — 10ml\n• Pistachio Gelato — 10ml",
    "• تروبيكال كوكونت — 2 × 10 مل\n• فروتي مسك — 10 مل\n• بيري بلوسوم — 10 مل\n• جيلاتو الفستق — 10 مل"),
  bundle("Sweet Treats Set", "باكدج سويت تريتس", "GOURMAND · CREAMY · COZY", "حلو · كريمي · دافي",
    "For the sweet tooth. Creamy, edible gourmand scents that smell like your favourite dessert shop.",
    "لمحبين الحاجات الحلوة. ريحات كريمية زي محل الحلويات المفضل عندك.",
    "• Pistachio Gelato — 2 × 10ml\n• Tobacco Vanilla — 10ml\n• Tropical Coconut — 10ml\n• Berry Blossom — 10ml",
    "• جيلاتو الفستق — 2 × 10 مل\n• توباكو فانيلا — 10 مل\n• تروبيكال كوكونت — 10 مل\n• بيري بلوسوم — 10 مل"),
  bundle("In Bloom Set", "باكدج إن بلوم", "FLORAL · FEMININE · ROMANTIC", "ورد · أنثوي · رومانسي",
    "A soft bouquet for her. Romantic florals and berries — the perfect gift for birthdays and special days.",
    "باقة ناعمة ليها. ورد وتوت رومانسي — أحلى هدية لأعياد الميلاد والمناسبات.",
    "• Berry Blossom — 2 × 10ml\n• Fruity Musk — 10ml\n• Pistachio Gelato — 10ml\n• Tropical Coconut — 10ml",
    "• بيري بلوسوم — 2 × 10 مل\n• فروتي مسك — 10 مل\n• جيلاتو الفستق — 10 مل\n• تروبيكال كوكونت — 10 مل"),
  bundle("The Gentleman Set", "باكدج الجنتلمان", "BOLD · WOODY · CLASSIC", "جريء · خشبي · كلاسيكي",
    "A signature wardrobe for him — deep, woody and confident scents for the office, dinners and nights out.",
    "دولاب عطور ليه — ريحات خشبية وعميقة وواثقة للشغل والعزومات والخروجات.",
    "• Tobacco Vanilla — 2 × 10ml\n• Cognac Spice — 2 × 10ml\n• Fruity Musk — 10ml",
    "• توباكو فانيلا — 2 × 10 مل\n• كونياك سبايس — 2 × 10 مل\n• فروتي مسك — 10 مل"),
];

/* ---------- CSV ---------- */
const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows) => "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";

function parseCsv(text, delim) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/* Excel may save as UTF-8 or as the Arabic Windows code page */
function decode(buf) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1256").decode(buf);
  }
}

/* ---------- value cleaning ---------- */
const arabicDigits = (s) => s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const clean = (s) => (s ?? "").replace(/\r\n?/g, "\n").trim();
function num(s) {
  // allows "1,200 ج.م", "١٢٠٠ جنيه", "EGP 1200"; anything else → NaN (reported as an error)
  const t = arabicDigits(clean(s)).replace(/[٫]/g, ".").replace(/ج\s*\.?\s*م\.?|جنيه|egp|le|£/gi, "").replace(/[,،٬\s]/g, "");
  return t === "" ? null : /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
const CATEGORY = {
  him: ["him", "men", "man", "male", "للرجال", "رجالي", "رجال", "رجالى"],
  her: ["her", "women", "woman", "female", "للنساء", "حريمي", "نسائي", "حريمى", "نساء", "للستات"],
  unisex: ["unisex", "للجنسين", "يونيسكس", "مشترك", "الجنسين"],
  bundle: ["bundle", "set", "باكدج", "باكيدج", "بوكس", "مجموعة", "بكدج"],
};
function category(s) {
  const v = clean(s).toLowerCase();
  if (!v) return undefined;
  for (const [k, words] of Object.entries(CATEGORY)) if (words.includes(v)) return k;
  return null;
}
function yesNo(s) {
  const v = clean(s).toLowerCase();
  if (!v) return undefined;
  if (["نعم", "اه", "آه", "ايوه", "أيوه", "yes", "y", "true", "1", "نفذ", "نفذت"].includes(v)) return true;
  if (["لا", "لأ", "no", "n", "false", "0", "متوفر", "موجود"].includes(v)) return false;
  return null;
}
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "") || "product";

/* ---------- SQL ---------- */
const sql = (v) => (v == null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

function rowSql(p) {
  const match = `lower(trim(name_en)) = lower(${sql(p.name_en)})`;
  const sets = [
    ...TEXT_KEYS.map((k) => [k, p[k]]),
    ["price", p.price], ["compare_price", p.compare_price], ["category", p.category],
    ["image", p.image], ["image2", p.image2], ["best_rank", p.best_rank], ["sold_out", p.sold_out],
  ];
  const update = `update public.products set\n  ${sets.map(([k, v]) => `${k} = coalesce(${sql(v)}, ${k})`).join(",\n  ")}\nwhere ${match};`;
  const cols = ["name_en", "price", "compare_price", "category", "image", "image2", "best_rank", "sold_out", "published", "position", ...TEXT_KEYS];
  const vals = [
    sql(p.name_en), sql(p.price), sql(p.compare_price), sql(p.category), sql(p.image), sql(p.image2),
    sql(p.best_rank ?? 0), sql(p.sold_out ?? false), "true",
    "(select coalesce(max(position), -1) + 1 from public.products)",
    ...TEXT_KEYS.map((k) => (k === "size" ? `coalesce(${sql(p.size)}, '100ml')` : sql(p[k]))),
  ];
  const insert = `insert into public.products (${cols.join(", ")})\nselect ${vals.join(", ")}\nwhere not exists (select 1 from public.products where ${match});`;
  return `-- ${p.name_en}\n${update}\n${insert}`;
}

/* ---------- commands ---------- */
function template() {
  const out = path.join(ROOT, "client-data/tonver-products.csv");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const rows = [COLUMNS.map((c) => c[1]), COLUMNS.map((c) => c[2]), ...PREFILL.map((p) => KEYS.map((k) => p[k] ?? ""))];
  fs.writeFileSync(out, toCsv(rows));
  console.log(`✓ ${path.relative(ROOT, out)} — ${PREFILL.length} rows`);
}

/* Other titles a column may have (the Google Form's photo upload questions) */
const ALIASES = { image: ["الصورة الأساسية"], image2: ["الصورة التانية", "الصورة الثانية"] };
const DRIVE_ID = /drive\.google\.com\/(?:open\?id=|file\/d\/|uc\?(?:.*&)?id=)([\w-]{10,})/;
const IMAGE_EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

async function importCsv(file, imagesDir) {
  const text = decode(fs.readFileSync(file));
  const first = text.split(/\r?\n/)[0];
  const delim = [",", ";", "\t"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const [header, ...body] = parseCsv(text, delim);

  // map columns by header text (client may reorder or delete columns; Google Form titles have no *)
  const norm = (s) => clean(s).replace(/\*/g, "").replace(/\s+/g, " ").trim();
  const index = {};
  header.forEach((h, i) => {
    const col = COLUMNS.find((c) => norm(c[1]) === norm(h) || c[0] === norm(h) || (ALIASES[c[0]] || []).includes(norm(h)));
    if (col) index[col[0]] = i;
  });
  for (const k of ["name_en", "price"]) if (index[k] == null) die(`Column missing: ${norm(COLUMNS.find((c) => c[0] === k)[1])}`);

  // the same product sent more than once (Google Form re-submit) → the last row wins
  const nameAt = (cells) => clean(cells[index.name_en]).toLowerCase();
  const lastRow = new Map(body.map((cells, r) => [nameAt(cells), r]));

  const errors = [], warnings = [], products = [];
  let copied = 0;
  body.forEach((cells, r) => {
    const line = r + 2;
    const get = (k) => (index[k] == null ? "" : clean(cells[index[k]]));
    if (get("category").startsWith("#") || get("name_en").startsWith("#")) return; // hint row
    const name = get("name_en");
    const err = (m) => errors.push(`Row ${line} (${name || "no name"}): ${m}`);
    if (!name) return err("English name is empty");
    if (lastRow.get(name.toLowerCase()) !== r) {
      warnings.push(`Row ${line} (${name}): sent again later — using row ${lastRow.get(name.toLowerCase()) + 2}`);
      return;
    }

    const p = { name_en: name };
    for (const k of TEXT_KEYS) p[k] = get(k) || null;
    p.price = num(get("price"));
    if (p.price == null || isNaN(p.price)) err(`price "${get("price")}" is not a number`);
    p.compare_price = num(get("compare_price"));
    if (Number.isNaN(p.compare_price)) {
      err(`compare price "${get("compare_price")}" is not a number`);
      p.compare_price = null;
    }
    if (p.compare_price != null && p.price != null && !Number.isNaN(p.price) && !(p.compare_price > p.price)) {
      warnings.push(`Row ${line} (${name}): compare price ${p.compare_price} is not above price ${p.price} — ignored`);
      p.compare_price = null;
    }
    p.category = category(get("category"));
    if (p.category === null) err(`unknown category "${get("category")}"`);
    if (p.category === undefined) warnings.push(`Row ${line} (${name}): no category — shows only in "Shop all"`);
    p.best_rank = num(get("best_rank"));
    if (Number.isNaN(p.best_rank)) err(`best-seller rank "${get("best_rank")}" is not a number`);
    p.sold_out = yesNo(get("sold_out"));
    if (p.sold_out === null) err(`sold out must be نعم / لا, got "${get("sold_out")}"`);

    for (const [k, suffix] of [["image", ""], ["image2", "-2"]]) {
      const v = get(k);
      if (!v) { p[k] = null; continue; }
      const drive = v.match(DRIVE_ID);
      if (drive) { p[`_${k}`] = { driveId: drive[1], base: `${slug(name)}${suffix}` }; continue; }
      if (/^https?:\/\//i.test(v) || v.startsWith("/assets/")) { p[k] = v; continue; }
      if (!imagesDir) { err(`photo "${v}" given but no --images folder`); continue; }
      const src = findFile(imagesDir, v);
      if (!src) { err(`photo "${v}" not found in ${imagesDir}`); continue; }
      p[`_${k}`] = { src, base: `${slug(name)}${suffix}` };
    }
    products.push(p);
  });

  // photos uploaded through the Google Form: download them from Drive (folder must be shared by link)
  for (const p of products) {
    for (const k of ["image", "image2"]) {
      const job = p[`_${k}`];
      if (!job?.driveId) continue;
      try {
        job.data = await driveDownload(job.driveId);
      } catch (e) {
        errors.push(`${p.name_en}: photo could not be downloaded from Drive (${e.message})`);
      }
    }
  }
  if (errors.some((e) => e.includes("from Drive")))
    warnings.push('Drive photos: open the form\'s "File responses" folder in Drive → Share → "Anyone with the link" (Viewer), then run again.');

  warnings.forEach((w) => console.log(`! ${w}`));
  if (errors.length) {
    errors.forEach((e) => console.log(`✗ ${e}`));
    die(`${errors.length} problem(s) — nothing written. Fix the data and run again.`);
  }

  const sharp = await import("sharp").then((m) => m.default).catch(() => null);
  if (!sharp && products.some((p) => p._image || p._image2))
    console.log("! sharp is not installed: photos are copied at full size (npm i -D sharp to resize them to 1200px webp)");
  fs.mkdirSync(IMG_DIR, { recursive: true });
  for (const p of products) {
    for (const k of ["image", "image2"]) {
      const job = p[`_${k}`];
      if (!job) continue;
      const input = job.data ? job.data.buf : fs.readFileSync(job.src);
      let ext = job.data ? job.data.ext : path.extname(job.src).toLowerCase();
      let out = input;
      if (sharp) {
        out = await sharp(input).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
        ext = ".webp";
      }
      fs.writeFileSync(path.join(IMG_DIR, job.base + ext), out);
      p[k] = `${IMG_URL}/${job.base}${ext}`;
      copied++;
    }
  }

  const out = path.join(ROOT, "supabase/import-products.sql");
  fs.writeFileSync(out, [
    `-- Generated from ${path.basename(file)} by scripts/products-csv.mjs on ${new Date().toISOString().slice(0, 10)}`,
    "-- Paste in Supabase → SQL Editor → Run. Safe to run more than once:",
    "-- products are matched by English name; empty cells keep the old value.",
    "begin;",
    ...products.map(rowSql),
    "commit;",
    `select id, name_en, category, price, compare_price, sold_out from public.products where lower(trim(name_en)) in (${products.map((p) => sql(p.name_en.toLowerCase())).join(", ")}) order by position;`,
    "",
  ].join("\n\n"));
  console.log(`✓ ${products.length} products → ${path.relative(ROOT, out)}`);
  if (copied) console.log(`✓ ${copied} photos copied → ${path.relative(ROOT, IMG_DIR)} (commit + deploy them before running the SQL)`);
  const noImage = products.filter((p) => !p.image).map((p) => p.name_en);
  if (noImage.length) console.log(`! No main photo in the sheet (fine if it already has one on the site): ${noImage.join(", ")}`);
}

async function driveDownload(id) {
  const res = await fetch(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`, { redirect: "follow" });
  const type = (res.headers.get("content-type") || "").split(";")[0].trim();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!type.startsWith("image/")) throw new Error("not shared, or not an image");
  if (!IMAGE_EXT[type]) throw new Error(`${type} is not supported by browsers — ask for JPG or PNG`);
  return { buf: Buffer.from(await res.arrayBuffer()), ext: IMAGE_EXT[type] };
}

function findFile(dir, name) {
  const direct = path.join(dir, name);
  if (fs.existsSync(direct)) return direct;
  const want = name.toLowerCase();
  const base = path.parse(want).name;
  const hit = fs.readdirSync(dir).find((f) => f.toLowerCase() === want || (!path.extname(want) && path.parse(f.toLowerCase()).name === base));
  return hit ? path.join(dir, hit) : null;
}

function die(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

const [cmd, file, ...rest] = process.argv.slice(2);
const imgFlag = rest.indexOf("--images");
if (cmd === "template") template();
else if (cmd === "import" && file) await importCsv(path.resolve(file), imgFlag >= 0 ? path.resolve(rest[imgFlag + 1]) : null);
else die("Usage:\n  node scripts/products-csv.mjs template\n  node scripts/products-csv.mjs import <file.csv> [--images <photos folder>]");
