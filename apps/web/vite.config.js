import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* Public address used in canonical links, sitemap and social previews.
   Set SITE_URL for a custom domain; on Vercel it defaults to the production domain. */
const siteUrl =
  process.env.SITE_URL ||
  process.env.VITE_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://tonver-perfume.vercel.app");

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(siteUrl) },
  /* fonts are CSS imports — let Vite handle them when rendering pages at build time */
  ssr: { noExternal: [/^@fontsource\//] },
});
