/* =========================================================
   SITE CONFIG
   Supabase keys come from ".env.local" (see .env.example):
     VITE_SUPABASE_URL=...
     VITE_SUPABASE_ANON_KEY=...
   Empty  -> LOCAL mode (products saved in this browser only)
   Filled -> SUPABASE mode (store + admin use your database)
   NEVER put the service_role key in the frontend.
   ========================================================= */
export const SUPABASE = {
  url: import.meta.env.VITE_SUPABASE_URL || "",
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
  table: "products",
  bucket: "product-images",
};

export const STORE = {
  name: "Your Brand",
  currency: { en: "LE {p} EGP", ar: "{p} ج.م" },
  perPage: 16,
  social: { instagram: "#", tiktok: "#" },
};

/* Collections: URL handle <-> product.category */
export const COLLECTIONS = {
  all: { category: "", en: "SHOP ALL", ar: "كل المنتجات" },
  "for-him": { category: "him", en: "FOR HIM", ar: "للرجال" },
  "for-her": { category: "her", en: "FOR HER", ar: "للنساء" },
  unisex: { category: "unisex", en: "UNISEX", ar: "للجنسين" },
  bundles: { category: "bundle", en: "BUNDLES", ar: "الباكدجات" },
};

export const CATEGORY_LABELS_AR = { him: "للرجال", her: "للنساء", unisex: "للجنسين", bundle: "باكدج" };
