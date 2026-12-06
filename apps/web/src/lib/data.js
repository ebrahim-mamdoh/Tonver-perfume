/* =========================================================
   DATA LAYER — one API used by both the store and the admin.
   Local mode  : localStorage (no setup, this browser only)
   Supabase    : set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
   ---------------------------------------------------------
   Product shape used across the app:
   {
     id, name: { en, ar }, price, comparePrice, image, image2,
     soldOut, published, category, position, best, date
   }
   ========================================================= */
import { SUPABASE as cfg } from "../config";
import { DEMO_PRODUCTS } from "./demoProducts";
import { mergeContent } from "./siteContent";

const LS_KEY = "store_products_v2";
const LS_CONTENT = "store_content_v1";
const TEXT_FIELDS = ["tagline", "inspired", "description", "notes", "performance"];
const pair = (v) => ({ en: v?.en || "", ar: v?.ar || "" });
const isSupabase = Boolean(cfg.url && cfg.anonKey);
let clientPromise = null;

/* ---------- helpers ---------- */
function normalize(p, i = 0) {
  return {
    id: p.id ?? null,
    name: { en: p.name?.en || "", ar: p.name?.ar || "" },
    price: Number(p.price) || 0,
    comparePrice: p.comparePrice != null && p.comparePrice !== "" ? Number(p.comparePrice) : null,
    image: p.image || "",
    image2: p.image2 || "",
    soldOut: Boolean(p.soldOut),
    published: p.published !== false,
    category: p.category || "",
    position: p.position ?? i,
    best: Number(p.best) || 0,
    date: p.date || new Date().toISOString(),
    size: p.size || "100ml",
    ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, pair(p[f])])),
  };
}

const toRow = (p) => ({
  name_en: p.name.en,
  name_ar: p.name.ar || null,
  price: p.price,
  compare_price: p.comparePrice,
  image: p.image || null,
  image2: p.image2 || null,
  sold_out: p.soldOut,
  published: p.published,
  category: p.category || null,
  position: p.position,
  best_rank: p.best,
  size: p.size || null,
  ...Object.fromEntries(
    TEXT_FIELDS.flatMap((f) => [
      [`${f}_en`, p[f].en || null],
      [`${f}_ar`, p[f].ar || null],
    ])
  ),
});

const fromRow = (r) =>
  normalize({
    id: r.id,
    name: { en: r.name_en, ar: r.name_ar },
    price: r.price,
    comparePrice: r.compare_price,
    image: r.image,
    image2: r.image2,
    soldOut: r.sold_out,
    published: r.published,
    category: r.category,
    position: r.position,
    best: r.best_rank,
    date: r.created_at,
    size: r.size,
    ...Object.fromEntries(TEXT_FIELDS.map((f) => [f, { en: r[`${f}_en`], ar: r[`${f}_ar`] }])),
  });

/* Public, read-only requests go straight to Supabase's REST API with the anon
   key. Shoppers never download supabase-js (~220 KB); only the admin does.
   Row Level Security still applies exactly as with the client library. */
async function rest(path, init = {}) {
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${cfg.anonKey}`,
      ...(init.body ? { "Content-Type": "application/json", Prefer: "return=minimal" } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      msg = (await res.json()).message || msg;
    } catch {
      /* not JSON */
    }
    throw new Error(msg);
  }
  return res.status === 201 || res.status === 204 ? null : res.json();
}

/* Supabase client is loaded only when configured (keeps the bundle small) */
function sb() {
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient(cfg.url, cfg.anonKey)
    );
  }
  return clientPromise;
}

function check({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

/* Resize an image file to max 1200px and return a Blob (webp) */
function resizeImage(file, max = 1200, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (file.type === "image/svg+xml") return resolve(file);
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Image conversion failed"))), "image/webp", quality);
    };
    img.onerror = () => reject(new Error("Invalid image file"));
    img.src = url;
  });
}

const blobToDataURL = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });

const dataURLToBlob = async (dataUrl) => (await fetch(dataUrl)).blob();

/* ---------- LOCAL adapter ---------- */
const local = {
  read() {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw).map(normalize);
      } catch {
        /* fall through to seed */
      }
    }
    const seed = DEMO_PRODUCTS.map((p, i) => ({ ...normalize(p, i), id: i + 1 }));
    local.write(seed);
    return seed;
  },
  write(list) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list));
    } catch {
      throw new Error("Browser storage is full — use smaller images or connect Supabase.");
    }
  },
  nextId(list) {
    return list.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1;
  },
};

const fromReview = (r) => ({
  id: r.id,
  productId: r.product_id ?? r.productId ?? null,
  name: r.name || "",
  email: r.email || "",
  rating: Number(r.rating) || 5,
  title: r.title || "",
  body: r.body || "",
  verified: Boolean(r.verified),
  published: Boolean(r.published),
  date: r.created_at || r.date || new Date().toISOString(),
});

const LS_REVIEWS = "store_reviews_v1";
const localReviews = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(LS_REVIEWS) || "[]");
    } catch {
      return [];
    }
  },
  write(list) {
    localStorage.setItem(LS_REVIEWS, JSON.stringify(list));
  },
};

/* Demo catalogue as the store sees it (used when prerendering in local mode) */
export const demoProducts = () => DEMO_PRODUCTS.map((p, i) => ({ ...normalize(p, i), id: i + 1 }));

/* ---------- PUBLIC API ---------- */
export const DB = {
  mode: isSupabase ? "supabase" : "local",

  /* Products sorted by position. Store: published only. Admin: includeHidden. */
  async listProducts({ includeHidden = false } = {}) {
    let list;
    if (isSupabase && !includeHidden) {
      list = (await rest(`${cfg.table}?select=*&published=eq.true&order=position.asc,id.asc`)).map(fromRow);
    } else if (isSupabase) {
      const c = await sb();
      let q = c.from(cfg.table).select("*").order("position", { ascending: true }).order("id");
      if (!includeHidden) q = q.eq("published", true);
      list = check(await q).map(fromRow);
    } else {
      list = local.read();
      if (!includeHidden) list = list.filter((p) => p.published);
    }
    return list.sort((a, b) => a.position - b.position);
  },

  /* Create (no id) or update (with id). Returns the saved product. */
  async saveProduct(input) {
    const p = normalize(input);
    if (isSupabase) {
      const c = await sb();
      if (p.id) {
        return fromRow(check(await c.from(cfg.table).update(toRow(p)).eq("id", p.id).select().single()));
      }
      return fromRow(check(await c.from(cfg.table).insert(toRow(p)).select().single()));
    }
    const list = local.read();
    if (p.id) {
      const i = list.findIndex((x) => String(x.id) === String(p.id));
      if (i === -1) throw new Error("Product not found");
      p.date = list[i].date;
      list[i] = p;
    } else {
      p.id = local.nextId(list);
      p.date = new Date().toISOString();
      list.push(p);
    }
    local.write(list);
    return p;
  },

  async deleteProduct(id) {
    if (isSupabase) {
      const c = await sb();
      check(await c.from(cfg.table).delete().eq("id", id));
      return;
    }
    local.write(local.read().filter((p) => String(p.id) !== String(id)));
  },

  /* Save display order: ids in the new order */
  async reorder(ids) {
    if (isSupabase) {
      const c = await sb();
      const results = await Promise.all(ids.map((id, i) => c.from(cfg.table).update({ position: i }).eq("id", id)));
      results.forEach(check);
      return;
    }
    const list = local.read();
    ids.forEach((id, i) => {
      const p = list.find((x) => String(x.id) === String(id));
      if (p) p.position = i;
    });
    local.write(list);
  },

  /* Upload an image file → URL usable in <img src> */
  async uploadImage(file) {
    const blob = await resizeImage(file);
    if (isSupabase) {
      const c = await sb();
      const ext = blob.type === "image/svg+xml" ? "svg" : "webp";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      check(await c.storage.from(cfg.bucket).upload(path, blob, { contentType: blob.type, upsert: false }));
      return c.storage.from(cfg.bucket).getPublicUrl(path).data.publicUrl;
    }
    return blobToDataURL(blob); // stored inline in local mode
  },

  /* Import a list (e.g. exported JSON). replace=true deletes existing first. */
  async importProducts(items, { replace = false } = {}) {
    const list = items.map((p, i) => normalize(p, i));
    if (isSupabase) {
      const c = await sb();
      if (replace) check(await c.from(cfg.table).delete().neq("id", -1));
      for (const p of list) {
        // move inline images (from local-mode exports) to Supabase Storage
        for (const key of ["image", "image2"]) {
          if (p[key] && p[key].startsWith("data:")) {
            const blob = await dataURLToBlob(p[key]);
            p[key] = await DB.uploadImage(new File([blob], "img", { type: blob.type }));
          }
        }
        p.id = null;
        await DB.saveProduct(p);
      }
      return;
    }
    const current = replace ? [] : local.read();
    let id = local.nextId(current);
    const offset = current.length;
    list.forEach((p, i) => {
      p.id = id++;
      p.position = offset + i;
    });
    local.write(current.concat(list));
  },

  resetDemo() {
    localStorage.removeItem(LS_KEY);
    local.read();
  },

  /* ---------- site content (home banners, pages, links) ---------- */
  async getContent() {
    if (isSupabase) {
      const rows = await rest("site_content?select=data&id=eq.1");
      return mergeContent(rows[0]?.data);
    }
    try {
      return mergeContent(JSON.parse(localStorage.getItem(LS_CONTENT) || "null"));
    } catch {
      return mergeContent(null);
    }
  },
  async saveContent(content) {
    if (isSupabase) {
      const c = await sb();
      check(await c.from("site_content").upsert({ id: 1, data: content }));
      return;
    }
    localStorage.setItem(LS_CONTENT, JSON.stringify(content));
  },

  /* ---------- reviews ---------- */
  /* Published reviews for one product (store) */
  async listReviews(productId) {
    if (isSupabase) {
      const id = encodeURIComponent(productId);
      return (
        await rest(`reviews?select=id,product_id,name,rating,title,body,verified,created_at&product_id=eq.${id}&published=eq.true&order=created_at.desc`)
      ).map(fromReview);
    }
    return localReviews.read().filter((r) => r.published && String(r.productId) === String(productId));
  },
  /* All published reviews (used at build time for star ratings in search results) */
  async listPublishedReviews() {
    if (isSupabase) {
      return (await rest("reviews?select=id,product_id,name,rating,title,body,verified,created_at&published=eq.true&order=created_at.desc")).map(fromReview);
    }
    return [];
  },
  /* Customer submission — saved hidden until the admin approves it */
  async submitReview(r) {
    const row = { product_id: Number(r.productId), name: r.name.trim(), email: r.email?.trim() || null, rating: r.rating, title: r.title?.trim() || null, body: r.body.trim(), published: false, verified: false };
    if (isSupabase) {
      await rest("reviews", { method: "POST", body: JSON.stringify(row) });
      return;
    }
    const list = localReviews.read();
    list.unshift(fromReview({ ...row, id: Date.now(), created_at: new Date().toISOString() }));
    localReviews.write(list);
  },
  /* Admin: all reviews, newest first */
  async adminListReviews() {
    if (isSupabase) {
      const c = await sb();
      return check(await c.from("reviews").select("*").order("created_at", { ascending: false })).map(fromReview);
    }
    return localReviews.read();
  },
  async saveReview(r) {
    const row = {
      product_id: r.productId ? Number(r.productId) : null,
      name: r.name.trim(),
      rating: Number(r.rating),
      title: r.title?.trim() || null,
      body: r.body.trim(),
      verified: Boolean(r.verified),
      published: Boolean(r.published),
      created_at: r.date || new Date().toISOString(),
    };
    if (isSupabase) {
      const c = await sb();
      const q = r.id ? c.from("reviews").update(row).eq("id", r.id) : c.from("reviews").insert(row);
      return fromReview(check(await q.select().single()));
    }
    const list = localReviews.read();
    const saved = fromReview({ ...row, id: r.id || Date.now() });
    const i = list.findIndex((x) => x.id === r.id);
    if (i === -1) list.unshift(saved);
    else list[i] = saved;
    localReviews.write(list);
    return saved;
  },
  async deleteReview(id) {
    if (isSupabase) {
      const c = await sb();
      check(await c.from("reviews").delete().eq("id", id));
      return;
    }
    localReviews.write(localReviews.read().filter((r) => r.id !== id));
  },

  /* ---------- auth (Supabase mode only) ---------- */
  /* Set / change the signed-in admin's password */
  async setPassword(password) {
    const c = await sb();
    check(await c.auth.updateUser({ password }));
  },
  async getUser() {
    if (!isSupabase) return { email: "local" };
    const c = await sb();
    const { data } = await c.auth.getSession();
    return data.session ? data.session.user : null;
  },
  async signIn(email, password) {
    const c = await sb();
    check(await c.auth.signInWithPassword({ email, password }));
  },
  /* Email a one-time login link (only for users that already exist) */
  async sendLoginLink(email) {
    const c = await sb();
    check(
      await c.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/admin` },
      })
    );
  },
  async signOut() {
    if (!isSupabase) return;
    const c = await sb();
    await c.auth.signOut();
  },
};
