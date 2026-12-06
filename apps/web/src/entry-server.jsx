/* Build-time renderer used by scripts/prerender.mjs (never shipped to browsers) */
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App.jsx";

export { buildSeo, headTags, productPath, productDescription, faqItems, absUrl, lines, SITE_URL, BRAND } from "./lib/seo";
export { DB, demoProducts } from "./lib/data";
export { mergeContent } from "./lib/siteContent";
export { COLLECTIONS, STORE, CATEGORY_LABELS_AR, SUPABASE } from "./config";

export function render(url, data) {
  globalThis.__TONVER_SSR__ = data;
  try {
    return renderToString(
      <StrictMode>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </StrictMode>
    );
  } finally {
    globalThis.__TONVER_SSR__ = null;
  }
}
