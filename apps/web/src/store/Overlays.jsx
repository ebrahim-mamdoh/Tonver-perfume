import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useBodyLock, useEscape } from "../lib/hooks";
import { NAV } from "./nav";
import { IconClose, IconInstagram, IconSearch, IconTikTok, IconTrash } from "./Icons";
import { productPath } from "../lib/seo";

/* ================= SEARCH ================= */
export function SearchModal({ onClose }) {
  const { t, fmt, pname } = useLang();
  const { products } = useStore();
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  useBodyLock(true);
  useEscape(onClose);
  useEffect(() => inputRef.current?.focus(), []);

  const query = q.trim().toLowerCase();
  const results = useMemo(
    () =>
      query
        ? products
            .filter((p) => p.name.en.toLowerCase().includes(query) || (p.name.ar || "").includes(query))
            .slice(0, 6)
        : [],
    [products, query]
  );

  return (
    <div className="search-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="search-modal__content page-width">
        <form className="search-modal__form" onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <input
              ref={inputRef}
              className="field__input"
              id="searchInput"
              type="search"
              placeholder=" "
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <label className="field__label" htmlFor="searchInput">{t("search")}</label>
            <button type="button" className="field__button" aria-label={t("search")}>
              <IconSearch />
            </button>
          </div>
          {query && (
            <div className="predictive-search">
              {results.length ? (
                <>
                  <h2 className="predictive-search__heading">{t("searchProducts")}</h2>
                  {results.map((p) => (
                    <Link key={p.id} to={productPath(p)} className="predictive-search__item" onClick={onClose}>
                      <img src={p.image} alt="" />
                      <div>
                        <div className="predictive-search__item-name">{pname(p)}</div>
                        <div className="predictive-search__item-price">{fmt(p.price)}</div>
                      </div>
                    </Link>
                  ))}
                </>
              ) : (
                <p className="predictive-search__empty">{t("searchNone", { q })}</p>
              )}
            </div>
          )}
        </form>
        <button className="search-modal__close" aria-label="Close" onClick={onClose}>
          <IconClose />
        </button>
      </div>
    </div>
  );
}

/* ================= MOBILE MENU ================= */
export function MenuDrawer({ onClose }) {
  const { t, setLang } = useLang();
  const { content } = useStore();
  useBodyLock(true);
  useEscape(onClose);

  const link = (item) =>
    item.to ? (
      <Link to={item.to} onClick={onClose}>{t(item.key)}</Link>
    ) : (
      <a href={item.href} onClick={onClose}>{t(item.key)}</a>
    );

  const chooseLang = (l) => (e) => {
    e.preventDefault();
    setLang(l);
    onClose();
  };

  return (
    <div className="menu-drawer" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="menu-drawer__inner">
        <button className="menu-drawer__close" aria-label="Close" onClick={onClose}>
          <IconClose />
        </button>
        <ul className="menu-drawer__menu">
          {NAV.map((item) =>
            item.children ? (
              <li key={item.key}>
                <details>
                  <summary>{t(item.key)}</summary>
                  <ul>
                    {item.children.map((c) => (
                      <li key={c.key}>{link(c)}</li>
                    ))}
                  </ul>
                </details>
              </li>
            ) : (
              <li key={item.key}>{link(item)}</li>
            )
          )}
        </ul>
        <div className="menu-drawer__utility">
          <a href="#" className="menu-drawer__account">{t("login")}</a>
          <div className="menu-drawer__lang">
            <a href="#" onClick={chooseLang("en")}>English</a> · <a href="#" onClick={chooseLang("ar")}>العربية</a>
          </div>
          <ul className="list-social">
            {content.social.instagram && (
              <li><a href={content.social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><IconInstagram /></a></li>
            )}
            {content.social.tiktok && (
              <li><a href={content.social.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><IconTikTok /></a></li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ================= CART DRAWER ================= */
export function CartDrawer() {
  const { t, fmt, pname } = useLang();
  const { lines, total, setQty, closeCart } = useStore();
  useBodyLock(true);
  useEscape(closeCart);

  return (
    <div className="drawer">
      <div className="drawer__overlay" onClick={closeCart} />
      <div className="drawer__inner" role="dialog" aria-modal="true" aria-label={t("yourCart")}>
        <div className="drawer__header">
          <h2 className="drawer__heading">{t("yourCart")}</h2>
          <button className="drawer__close" aria-label="Close" onClick={closeCart}>
            <IconClose />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="drawer__empty">
            <h2 className="cart__empty-text">{t("cartEmpty")}</h2>
            <button className="button" onClick={closeCart}>{t("continue")}</button>
          </div>
        ) : (
          <>
            <div className="drawer__contents">
              <div className="cart-items__head">
                <span>{t("product")}</span>
                <span>{t("total")}</span>
              </div>
              <ul className="cart-items">
                {lines.map(({ id, qty, product: p }) => (
                  <li className="cart-item" key={id}>
                    <div className="cart-item__media">
                      <Link to={productPath(p)} onClick={closeCart}><img src={p.image} alt={pname(p)} /></Link>
                    </div>
                    <div className="cart-item__details">
                      <Link to={productPath(p)} className="cart-item__name" onClick={closeCart}>{pname(p)}</Link>
                      <span className="cart-item__unit">{fmt(p.price)}</span>
                    </div>
                    <div className="cart-item__total">{fmt(p.price * qty)}</div>
                    <div className="cart-item__actions">
                      <div className="quantity">
                        <button className="quantity__button" aria-label="-" onClick={() => setQty(id, qty - 1)}>−</button>
                        <input
                          className="quantity__input"
                          type="number"
                          min="0"
                          value={qty}
                          aria-label="Quantity"
                          onChange={(e) => setQty(id, Math.max(0, parseInt(e.target.value, 10) || 0))}
                        />
                        <button className="quantity__button" aria-label="+" onClick={() => setQty(id, qty + 1)}>+</button>
                      </div>
                      <button className="cart-remove" aria-label="Remove" onClick={() => setQty(id, 0)}>
                        <IconTrash />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="drawer__footer">
              <div className="totals">
                <h2 className="totals__total">{t("estTotal")}</h2>
                <p className="totals__total-value">{fmt(total)}</p>
              </div>
              <small className="tax-note">{t("taxNote")}</small>
              <button className="button button--primary cart__checkout-button">{t("checkout")}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
