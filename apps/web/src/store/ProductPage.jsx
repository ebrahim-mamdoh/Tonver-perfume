import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useOutsideClick, useReveal } from "../lib/hooks";
import { idFromParam, productPath } from "../lib/seo";
import ProductCard from "./ProductCard";
import { Caret, IconSpinner } from "./Icons";
import { ReviewsBadge, ReviewsSection, useReviews } from "./Reviews";
import { PRODUCT_SIZES, cardSrcSet } from "../lib/images";

function Accordion({ title, children }) {
  return (
    <details className="product__accordion">
      <summary>
        <span>{title}</span>
        <Caret />
      </summary>
      <div className="product__accordion-content">{children}</div>
    </details>
  );
}

/* Multi-line text → paragraphs / line breaks */
function RichText({ text }) {
  return text.split(/\n{2,}/).map((para, i) => (
    <p key={i}>
      {para.split("\n").map((line, j, arr) => (
        <span key={j}>
          {line}
          {j < arr.length - 1 && <br />}
        </span>
      ))}
    </p>
  ));
}

function ShareButton({ name }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useOutsideClick(() => setOpen(false), open);
  const url = typeof window === "undefined" ? "" : window.location.href;

  const onShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: name, url });
      } catch {
        /* user cancelled */
      }
      return;
    }
    setOpen((o) => !o);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="share-button" ref={ref}>
      <button type="button" className="share-button__button" onClick={onShare}>
        <svg viewBox="0 0 13 12" width="13" height="12" aria-hidden="true" fill="none">
          <path d="M1.625 8.125V10.2917C1.625 10.579 1.73914 10.8545 1.9423 11.0577C2.14547 11.2609 2.42102 11.375 2.70833 11.375H10.2917C10.579 11.375 10.8545 11.2609 11.0577 11.0577C11.2609 10.8545 11.375 10.579 11.375 10.2917V8.125" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
          <path fillRule="evenodd" clipRule="evenodd" d="M6.14775 1.27137C6.34301 1.0761 6.65959 1.0761 6.85485 1.27137L9.56319 3.9797C9.75845 4.17496 9.75845 4.49154 9.56319 4.6868C9.36793 4.88207 9.05135 4.88207 8.85609 4.6868L6.5013 2.33203L4.14652 4.6868C3.95126 4.88207 3.63468 4.88207 3.43941 4.6868C3.24415 4.49154 3.24415 4.17496 3.43941 3.9797L6.14775 1.27137Z" fill="currentColor" />
          <path fillRule="evenodd" clipRule="evenodd" d="M6.5 1.125C6.77614 1.125 7 1.34886 7 1.625V8.125C7 8.40114 6.77614 8.625 6.5 8.625C6.22386 8.625 6 8.40114 6 8.125V1.625C6 1.34886 6.22386 1.125 6.5 1.125Z" fill="currentColor" />
        </svg>
        <span>{t("share")}</span>
      </button>
      {open && (
        <div className="share-button__fallback">
          <input className="field__input" type="text" readOnly value={url} onFocus={(e) => e.target.select()} />
          <button type="button" className="share-button__copy" onClick={copy}>{t("copyLink")}</button>
          {copied && <span className="share-button__message" role="status">{t("linkCopied")}</span>}
        </div>
      )}
    </div>
  );
}

function ProductInfo({ p, reviews }) {
  const { t, fmt, pname, lang } = useLang();
  const { addToCart, openCart, lines } = useStore();
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = (v) => (v && (v[lang] || v.en)) || "";
  const name = pname(p);
  const onSale = !p.soldOut && p.comparePrice && p.comparePrice > p.price;
  const inCart = lines.find((l) => String(l.id) === String(p.id))?.qty || 0;
  const tagline = pick(p.tagline);
  const inspired = pick(p.inspired);
  const description = pick(p.description);
  const notes = pick(p.notes);
  const performance = pick(p.performance);

  const onAdd = () => {
    if (adding || p.soldOut) return;
    setAdding(true);
    timer.current = setTimeout(() => {
      setAdding(false);
      addToCart(p.id, qty);
      openCart();
    }, 400);
  };

  return (
    <div className="product__info-wrapper">
      <div className="product__info-container">
        {tagline && <p className="product__text product__tagline">{tagline}</p>}
        <div className="product__title">
          <h1>{name}</h1>
        </div>
        <ReviewsBadge reviews={reviews} />
        {inspired && <p className="product__text product__inspired">{inspired}</p>}

        <div className={`price price--large${p.soldOut ? " price--sold-out" : ""}${onSale ? " price--on-sale" : ""}`}>
          {onSale ? (
            <>
              <span className="visually-hidden">{t("regularPrice")}</span>
              <s className="price-item price-item--regular">{fmt(p.comparePrice)}</s>
              <span className="visually-hidden">{t("salePrice")}</span>
              <span className="price-item price-item--sale">{fmt(p.price)}</span>
              <span className="badge badge--sale">{t("sale")}</span>
            </>
          ) : (
            <>
              <span className="visually-hidden">{t("regularPrice")}</span>
              <span className="price-item">{fmt(p.price)}</span>
              {p.soldOut && <span className="badge">{t("soldOut")}</span>}
            </>
          )}
        </div>
        <p className="product__tax caption">
          <Link to="/pages/shipping">{lang === "ar" ? "الشحن" : "Shipping"}</Link>{" "}
          {lang === "ar" ? "يتم حسابه عند الدفع." : "calculated at checkout."}
        </p>

        {p.size && (
          <fieldset className="product-form__input">
            <legend className="form__label">{t("size")}</legend>
            <span className="pill is-selected">{p.size}</span>
          </fieldset>
        )}

        <div className="product-form__input product-form__quantity">
          <label className="quantity__label form__label" htmlFor="Quantity">
            {t("quantity")} {inCart > 0 && <span className="quantity__rules-cart">{t("inCart", { n: inCart })}</span>}
          </label>
          <div className="quantity quantity--large">
            <button className="quantity__button" type="button" aria-label={t("decrease")} disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <input
              className="quantity__input"
              id="Quantity"
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
            />
            <button className="quantity__button" type="button" aria-label={t("increase")} onClick={() => setQty((q) => q + 1)}>+</button>
          </div>
        </div>

        <p className={`product__inventory${p.soldOut ? " is-out" : ""}`}>
          <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
            <circle cx="7.5" cy="7.5" r="7.5" fill={p.soldOut ? "rgba(200,0,0,0.3)" : "rgba(62,214,96,0.3)"} />
            <circle cx="7.5" cy="7.5" r="5" stroke="#fff" strokeWidth="1" fill={p.soldOut ? "#c80000" : "#3ED660"} />
          </svg>
          {p.soldOut ? t("outStock") : t("inStock")}
        </p>

        <div className="product-form__buttons">
          <button
            type="button"
            className={`button product-form__submit${adding ? " loading" : ""}`}
            disabled={p.soldOut}
            aria-busy={adding}
            onClick={onAdd}
          >
            <span>{p.soldOut ? t("soldOut") : t("addToCart")}</span>
            {adding && <IconSpinner />}
          </button>
        </div>

        <div className="product__accordions">
          <Accordion title={t("description")}>
            {description ? <RichText text={description} /> : <p>—</p>}
          </Accordion>
          <Accordion title={p.category === "bundle" ? t("inside") : t("notes")}>
            {notes ? <RichText text={notes} /> : <p>—</p>}
          </Accordion>
          <Accordion title={t("performance")}>
            <RichText text={performance || t("performanceEmpty")} />
          </Accordion>
        </div>

        <ShareButton name={name} />
      </div>
    </div>
  );
}

function ProductMedia({ p }) {
  const { pname } = useLang();
  const images = [p.image, p.image2].filter(Boolean);
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [p.id]);

  return (
    <div className="product__media-wrapper">
      <div className="product__media">
        {images[active] && (
          <img src={images[active]} srcSet={cardSrcSet(images[active])} sizes={PRODUCT_SIZES} alt={pname(p)} width="1200" height="1200" fetchPriority="high" />
        )}
      </div>
      {images.length > 1 && (
        <ul className="product__thumbnails">
          {images.map((src, i) => (
            <li key={src}>
              <button type="button" className={i === active ? "is-active" : ""} aria-label={`Image ${i + 1}`} onClick={() => setActive(i)}>
                <img src={src} srcSet={cardSrcSet(src)} sizes="8rem" alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Recommendations({ p }) {
  const { t } = useLang();
  const { products } = useStore();
  const reveal = useReveal();
  const items = useMemo(() => {
    const others = products.filter((x) => x.id !== p.id);
    const same = others.filter((x) => x.category && x.category === p.category);
    const rest = others.filter((x) => !same.includes(x));
    return [...same, ...rest].slice(0, 4);
  }, [products, p]);
  if (!items.length) return null;

  return (
    <section className="related-products page-width">
      <h2 className="related-products__heading reveal" ref={reveal}>{t("alsoLike")}</h2>
      <ul className="product-grid product-grid--4" role="list">
        {items.map((x, i) => (
          <ProductCard key={x.id} product={x} index={i} hideQuickAdd compact />
        ))}
      </ul>
    </section>
  );
}

export default function ProductPage() {
  const { id } = useParams();
  const { t } = useLang();
  const { products, status } = useStore();
  const p = products.find((x) => String(x.id) === idFromParam(id));
  const reviews = useReviews(p?.id ?? idFromParam(id));

  if (status === "loading") {
    return (
      <div className="page-width product product--loading">
        <div className="product__media skeleton__box" />
        <div>
          <div className="skeleton__line" style={{ width: "60%", height: "3rem" }} />
          <div className="skeleton__line" style={{ width: "30%" }} />
        </div>
      </div>
    );
  }
  if (!p) {
    return (
      <div className="page-width info-page">
        <h1 className="info-page__title">{t("notFound")}</h1>
        <Link to="/collections/all" className="button info-page__button">{t("backToShop")}</Link>
      </div>
    );
  }

  /* old links like /products/3 → /products/3-cognac-spice */
  if (`/products/${id}` !== productPath(p)) return <Navigate to={productPath(p)} replace />;

  return (
    <>
      <a className="skip-to-content" href="#ProductInfo">{t("skipProduct")}</a>
      <section className="page-width product" key={p.id}>
        <ProductMedia p={p} />
        <div id="ProductInfo">
          <ProductInfo p={p} reviews={reviews} />
        </div>
      </section>
      <ReviewsSection productId={p.id} reviews={reviews} />
      <Recommendations p={p} />
    </>
  );
}
