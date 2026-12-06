import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";

const container = document.getElementById("root");
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

/* Pages are prerendered in English (scripts/prerender.mjs). Reuse that HTML
   when it matches this visit; otherwise (Arabic visitor, admin, a page added
   after the last build) render normally on top of it. */
const norm = (p) => p.replace(/\/+$/, "") || "/";
const data = window.__TONVER__;
let lang = null;
try {
  lang = localStorage.getItem("lang");
} catch {
  /* storage blocked */
}
const canHydrate =
  data && container.firstElementChild && norm(data.path) === norm(location.pathname) && (!lang || lang === "en");

if (canHydrate) {
  window.__TONVER_HYDRATING__ = true;
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
