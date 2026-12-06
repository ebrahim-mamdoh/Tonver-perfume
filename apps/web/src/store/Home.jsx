import { Link } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useReveal } from "../lib/hooks";
import { BANNER_KEYS } from "../lib/siteContent";
import { faqItems } from "../lib/seo";
import { Caret } from "./Icons";
import ProductCard from "./ProductCard";

/* Smaller file for phones when the image is one of our bundled banners */
const mobileSrc = (src) => (/^\/assets\/home\/[\w-]+\.webp$/.test(src) ? src.replace(/\.webp$/, "-sm.webp") : null);

function ImageBanner({ banner, name, priority }) {
  const { lang } = useLang();
  const reveal = useReveal();
  const pick = (v) => (v && (v[lang] || v.en)) || "";
  const title = pick(banner.title);
  const subtitle = pick(banner.subtitle);
  const button = pick(banner.button);
  const small = mobileSrc(banner.image);

  return (
    <section className={`banner banner--${name} banner--${banner.layout || "center"}`}>
      {banner.image && (
        <picture className="banner__media">
          {small && <source media="(max-width: 749px)" srcSet={small} />}
          <img
            src={banner.image}
            alt=""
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
