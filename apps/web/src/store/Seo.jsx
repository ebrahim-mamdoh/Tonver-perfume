import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useStore } from "./StoreContext";
import { buildSeo, jsonLdString } from "../lib/seo";
import { initialPath } from "../lib/initialData";

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!value) return el?.remove();
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) return el?.remove();
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

/* Keeps <title>, description, canonical, social tags and JSON-LD in sync while
   browsing. The prerendered page already has the right head, so it is left alone
   until the visitor moves to another page. */
export default function Seo() {
  const { pathname } = useLocation();
  const { products, content, status } = useStore();
  const prerendered = useRef(initialPath());

  useEffect(() => {
    if (prerendered.current) {
      if (pathname === prerendered.current) return;
      prerendered.current = null;
    }
    if (status === "loading" && pathname.startsWith("/products/")) return; // wait for the product
    const seo = buildSeo(pathname, { products, content });
    document.title = seo.title;
    setMeta("name", "description", seo.description);
    setMeta("name", "robots", seo.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
    setCanonical(seo.noindex ? "" : seo.canonical);
    setMeta("property", "og:type", seo.type === "product" ? "product" : "website");
    setMeta("property", "og:title", seo.title);
    setMeta("property", "og:description", seo.description);
    setMeta("property", "og:url", seo.canonical);
    setMeta("property", "og:image", seo.image);
    setMeta("property", "og:image:secure_url", seo.image);
    setMeta("property", "og:image:alt", seo.imageAlt);
    setMeta("property", "og:image:width", seo.imageWidth ? String(seo.imageWidth) : "");
    setMeta("property", "og:image:height", seo.imageHeight ? String(seo.imageHeight) : "");
    setMeta("name", "twitter:title", seo.title);
    setMeta("name", "twitter:description", seo.description);
    setMeta("name", "twitter:image", seo.image);
    setMeta("name", "twitter:image:alt", seo.imageAlt);
    let ld = document.getElementById("ld-json");
    if (!ld) {
      ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.id = "ld-json";
      document.head.appendChild(ld);
    }
    ld.textContent = jsonLdString(seo.jsonLd);
  }, [pathname, products, content, status]);

  return null;
}
