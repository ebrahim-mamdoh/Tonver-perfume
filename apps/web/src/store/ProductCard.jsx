import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useReveal } from "../lib/hooks";
import { IconSpinner } from "./Icons";
import { productPath } from "../lib/seo";
import { CARD_SIZES, CARD_SIZES_4, cardSrcSet } from "../lib/images";

/* eager: first cards at the top of a collection page (the largest image on screen) */
export default function ProductCard({ product: p, index, hideQuickAdd = false, compact = false, eager = false }) {
  const { t, fmt, pname } = useLang();
  const { addToCart, openCart } = useStore();
  const reveal = useReveal();
  const [adding, setAdding] = useState(false);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const name = pname(p);
  const onSale = !p.soldOut && p.comparePrice && p.comparePrice > p.price;

  const onAdd = () => {
    setAdding(true);
    timer.current = setTimeout(() => {
      setAdding(false);
      addToCart(p.id);
      openCart();
    }, 400);
  };

  return (
    <li className={`grid__item${eager ? "" : " reveal"}`} style={{ "--i": index % 2 }} ref={eager ? undefined : reveal}>
      <div className="card-wrapper">
        <div className={`card__inner${p.image2 ? " has-hover" : ""}`}>
          {p.image && (
            <img src={p.image} srcSet={cardSrcSet(p.image)} sizes={compact ? CARD_SIZES_4 : CARD_SIZES} alt={name} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" width="800" height="800" />
          )}
          {p.image2 && (
            <img className="card__img-hover" src={p.image2} srcSet={cardSrcSet(p.image2)} sizes={compact ? CARD_SIZES_4 : CARD_SIZES} alt="" loading="lazy" decoding="async" />
          )}
          {(p.soldOut || onSale) && (
            <div className="card__badge">
              {p.soldOut ? (
                <span className="badge">{t("soldOut")}</span>
              ) : (
                <span className="badge badge--sale">{t("sale")}</span>
              )}
            </div>
          )}
        </div>

        <div className="card__information">
          <h3 className="card__heading">
            <Link to={productPath(p)}>{name}</Link>
          </h3>

          <div className={`price${p.soldOut ? " price--sold-out" : ""}${onSale ? " price--on-sale" : ""}`}>
            {onSale ? (
              <>
                <span className="visually-hidden">{t("regularPrice")}</span>
                <s className="price-item price-item--regular">{fmt(p.comparePrice)}</s>
                <span className="visually-hidden">{t("salePrice")}</span>
                <span className="price-item price-item--sale">{fmt(p.price)}</span>
              </>
            ) : (
              <>
                <span className="visually-hidden">{t("regularPrice")}</span>
                <span className="price-item">{fmt(p.price)}</span>
              </>
            )}
          </div>

          {!hideQuickAdd && <div className="quick-add">
            <button
              className={`button button--secondary quick-add__submit${adding ? " loading" : ""}`}
              disabled={p.soldOut}
              aria-busy={adding}
              onClick={() => !adding && onAdd()}
            >
              <span>{p.soldOut ? t("soldOut") : t("addToCart")}</span>
              {adding && <IconSpinner />}
            </button>
          </div>}
        </div>
      </div>
    </li>
  );
}
