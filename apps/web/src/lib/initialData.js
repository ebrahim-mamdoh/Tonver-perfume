/* =========================================================
   Data baked into prerendered pages (scripts/prerender.mjs).
   Lets the first paint show real products without waiting
   for the network; the store still refreshes from the
   database right after.
   ========================================================= */
const isServer = typeof window === "undefined";

/* { path, products, content } or null */
export const getInitial = () => (isServer ? globalThis.__TONVER_SSR__ : window.__TONVER__) || null;

/* Path the static HTML was rendered for (its <head> is already right) */
export const initialPath = () => getInitial()?.path || null;

/* While rendering on the server or hydrating static HTML, the first render must
   match the HTML exactly — so browser-only state (cart, language) waits for mount. */
export const deferBrowserState = () => isServer || Boolean(window.__TONVER_HYDRATING__);
