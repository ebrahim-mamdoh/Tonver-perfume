/* Bundled product photos have smaller copies next to them
   (name-360/-480/-800.webp), so phones download ~25–50 KB
   instead of ~130 KB. Uploaded images (Supabase) are used as-is. */
const BUNDLED = /^\/assets\/products\/[\w/-]+\.webp$/;
const isVariant = (src) => /-(360|480|800)\.webp$/.test(src);

export function cardSrcSet(src) {
  if (!src || !BUNDLED.test(src) || isVariant(src)) return undefined;
  return `${src.replace(/\.webp$/, "-360.webp")} 360w, ${src.replace(/\.webp$/, "-480.webp")} 480w, ${src.replace(/\.webp$/, "-800.webp")} 800w, ${src} 1200w`;
}

/* Card width: 2 columns on phones and on the home/collection grid, 4 in "You may also like" */
export const CARD_SIZES = "(min-width: 1200px) 600px, 50vw";
export const CARD_SIZES_4 = "(min-width: 990px) 300px, (min-width: 750px) 33vw, 50vw";
/* Main product photo: full width on phones, 55% of the page on desktop */
export const PRODUCT_SIZES = "(min-width: 1200px) 660px, (min-width: 750px) 55vw, 100vw";
