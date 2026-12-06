import { Link } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useReveal } from "../lib/hooks";
import { BANNER_KEYS } from "../lib/siteContent";
import { faqItems } from "../lib/seo";
import { Caret } from "./Icons";
import ProductCard from "./ProductCard";

/* Our bundled banners: real pixel sizes, plus a phone version cropped by hand
   (public/assets/home/<name>-sm.webp) so every bottle stays in the frame.
   Banners are shown at the image's own shape, so nothing gets cut off.
   "-sm-740.webp" is a lighter copy for ordinary phones; sharper screens get "-sm.webp".
   "wide" is a landscape version for computers when the original is portrait
   (drop-wide.webp = drop.webp rotated, it's a flat lay), so every banner spans the full width.
   Images uploaded from the dashboard use 16:9 (desktop) / 4:5 (phone). */
const BUNDLED = {
  "/assets/home/hero.webp": { w: 1920, h: 1080, sm: [864, 1080], sm740: true },
  "/assets/home/men.webp": { w: 1920, h: 1080, sm: [1080, 1080], sm740: true },
  "/assets/home/women.webp": { w: 1680, h: 944, sm: [755, 944] },
  "/assets/home/drop.webp": { w: 1920, h: 1080, wide: "/assets/home/drop-wide.webp", sm: [900, 1204], sm740: true },
};
const phoneSrcSet = (src, known) => {
  const sm = src.replace(/\.webp$/, "-sm.webp");
  return known.sm740 ? `${sm.replace(/\.webp$/, "-740.webp")} 740w, ${sm} ${known.sm[0]}w` : sm;
};

function ImageBanner({ banner, name, priority }) {
  const { lang } = useLang();
  const reveal = useReveal();
  const pick = (v) => (v && (v[lang] || v.en)) || "";
  const title = pick(banner.title);
  const subtitle = pick(banner.subtitle);
  const button = pick(banner.button);
  const known = BUNDLED[banner.image];
  const style = known ? { "--ar": `${known.w} / ${known.h}`, "--ar-sm": `${known.sm[0]} / ${known.sm[1]}` } : undefined;

  return (
    <section className={`banner banner--${name} banner--${banner.layout || "center"}`} style={style}>
      {banner.image && (
        <picture className="banner__media">
          {known && (
            <source
              media="(max-width: 749px)"
              srcSet={phoneSrcSet(banner.image, known)}
              sizes="100vw"
              width={known.sm[0]}
              height={known.sm[1]}
            />
          )}
          <img
            src={known?.wide || banner.image}
            alt=""
            width={known?.w}
            height={known?.h}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
          />
        </picture>
      )}
      {(title || subtitle || button) && (
        <div className="banner__content page-width">
          <div className={`banner__box${priority ? "" : " reveal"}`} ref={priority ? undefined : reveal}>
            {title && (priority ? <h1 className="banner__heading">{title}</h1> : <h2 className="banner__heading">{title}</h2>)}
            {subtitle && <p className="banner__text">{subtitle}</p>}
            {button && banner.link && (
              <Link to={banner.link} className="banner__button">
                {button}
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function FeaturedCollection() {
  const { t, lang } = useLang();
  const { products, status, content } = useStore();
  const reveal = useReveal();
  const { title, count } = content.featured;
  const items = products.slice(0, Math.max(1, Number(count) || 14));

  return (
    <section className="featured page-width">
      <h2 className="featured__title reveal" ref={reveal}>{title[lang] || title.en}</h2>
      <ul className="product-grid" role="list">
        {status === "loading" &&
          Array.from({ length: 4 }, (_, i) => (
            <li className="grid__item skeleton" key={i}>
              <div className="card__inner skeleton__box" />
              <div className="skeleton__line" style={{ width: "55%" }} />
              <div className="skeleton__line" style={{ width: "35%" }} />
            </li>
          ))}
        {status === "error" && <li className="product-grid__empty">{t("loadError")}</li>}
        {status === "ready" && items.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </ul>
      <div className="featured__more">
        <Link to="/collections/all" className="button featured__view-all">{t("viewAll")}</Link>
      </div>
    </section>
  );
}

/* Questions & answers — visible on the page and mirrored in FAQPage structured data */
function Faq() {
  const { lang } = useLang();
  const { content, products } = useStore();
  const reveal = useReveal();
  const items = faqItems(content, products);
  if (!items.length) return null;
  const pick = (v) => (v && (v[lang] || v.en)) || "";

  return (
    <section className="faq page-width" aria-labelledby="faq-title">
      <h2 id="faq-title" className="faq__title reveal" ref={reveal}>
        {lang === "ar" ? "أسئلة شائعة" : "Frequently asked questions"}
      </h2>
      <div className="faq__list">
        {items.map((f, i) => (
          <details className="faq__item" key={i}>
            <summary>
              <h3 className="faq__q">{pick(f.q)}</h3>
              <Caret />
            </summary>
            <p className="faq__a">{pick(f.a)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { content } = useStore();

  return (
    <div className="home">
      {BANNER_KEYS.map((key, i) =>
        content.banners[key] && content.banners[key].enabled !== false ? (
          <ImageBanner key={key} name={key} banner={content.banners[key]} priority={i === 0} />
        ) : null
      )}
      <FeaturedCollection />
      <Faq />
    </div>
  );
}
