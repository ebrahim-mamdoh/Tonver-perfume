import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useDebounced, useOutsideClick, useReveal } from "../lib/hooks";
import { COLLECTIONS, STORE } from "../config";
import ProductCard from "./ProductCard";
import { Caret, IconCloseSmall } from "./Icons";

const SORTS = ["manual", "relevance", "best", "az", "za", "plh", "phl", "dold", "dnew"];
const SORT_LABEL_KEYS = { manual: "featured", relevance: "relevant", best: "best", az: "az", za: "za", plh: "plh", phl: "phl", dold: "dold", dnew: "dnew" };

/* Route wrapper: remount (reset filters) when the collection changes */
export default function CollectionPage() {
  const { handle = "all" } = useParams();
  if (!COLLECTIONS[handle]) return <Navigate to="/" replace />;
  return <Collection key={handle} handle={handle} />;
}

/* ---------------- Filter dropdown ---------------- */
function Disclosure({ label, open, onToggle, children }) {
  return (
    <div className={`facets__disclosure${open ? " is-open" : ""}`}>
      <button type="button" className="facets__summary" aria-expanded={open} onClick={onToggle}>
        <span>{label}</span>
        <Caret />
      </button>
      {open && <div className="facets__display">{children}</div>}
    </div>
  );
}

function Collection({ handle }) {
  const { t, fmt, pname, lang } = useLang();
  const { products, status } = useStore();
  const collection = COLLECTIONS[handle];

  const [sort, setSort] = useState("manual");
  const [avail, setAvail] = useState([]); // ["in"] | ["out"] | both
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  const priceMin = useDebounced(minInput);
  const priceMax = useDebounced(maxInput);
  const [page, setPage] = useState(1);
  const [openFacet, setOpenFacet] = useState(null);
  const facetsRef = useOutsideClick(() => setOpenFacet(null), Boolean(openFacet));
  const revealFacets = useReveal();

  useEffect(() => {
    document.title = `${collection[lang]} – ${STORE.name}`;
  }, [collection, lang]);

  useEffect(() => setPage(1), [sort, avail, priceMin, priceMax]);

  /* products in this collection */
  const scoped = useMemo(
    () => (collection.category ? products.filter((p) => p.category === collection.category) : products),
    [products, collection]
  );
  const maxPrice = useMemo(() => products.reduce((m, p) => Math.max(m, p.price), 0), [products]);

  const filtered = useMemo(() => {
    const min = priceMin === "" ? null : Number(priceMin);
    const max = priceMax === "" ? null : Number(priceMax);
    let list = scoped.filter((p) => {
      if (avail.length === 1 && avail[0] === "in" && p.soldOut) return false;
      if (avail.length === 1 && avail[0] === "out" && !p.soldOut) return false;
      if (min != null && p.price < min) return false;
      if (max != null && p.price > max) return false;
      return true;
    });
    const sorters = {
      best: (a, b) => a.best - b.best,
      az: (a, b) => pname(a).localeCompare(pname(b)),
      za: (a, b) => pname(b).localeCompare(pname(a)),
      plh: (a, b) => a.price - b.price,
      phl: (a, b) => b.price - a.price,
      dold: (a, b) => String(a.date).localeCompare(String(b.date)),
      dnew: (a, b) => String(b.date).localeCompare(String(a.date)),
    };
    if (sorters[sort]) list = [...list].sort(sorters[sort]);
    return list;
  }, [scoped, avail, priceMin, priceMax, sort, pname]);

  const pages = Math.max(1, Math.ceil(filtered.length / STORE.perPage));
  const current = Math.min(page, pages);
  const pageItems = filtered.slice((current - 1) * STORE.perPage, current * STORE.perPage);

  const inCount = scoped.filter((p) => !p.soldOut).length;
  const priceActive = priceMin !== "" || priceMax !== "";

  const toggleAvail = (v) => setAvail((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]));
  const resetPrice = () => {
    setMinInput("");
    setMaxInput("");
  };
  const clearAll = () => {
    setAvail([]);
    resetPrice();
  };
  const goTo = (n) => {
    setPage(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="page-width collection">
      {/* ---------- Filters & sort ---------- */}
      <div className="facets reveal" ref={revealFacets}>
        <div className="facets__left" ref={facetsRef}>
          <span className="facets__heading">{t("filter")}</span>

          <Disclosure
            label={t("availability")}
            open={openFacet === "avail"}
            onToggle={() => setOpenFacet((f) => (f === "avail" ? null : "avail"))}
          >
            <div className="facets__header">
              <span className="facets__selected">{t("selected", { n: avail.length })}</span>
              <button className="facets__reset link" onClick={() => setAvail([])}>{t("reset")}</button>
            </div>
            <ul className="facets__list">
              {[
                ["in", t("inStock"), inCount],
                ["out", t("outStock"), scoped.length - inCount],
              ].map(([v, label, n]) => (
                <li key={v}>
                  <label className="facet-checkbox">
                    <input type="checkbox" checked={avail.includes(v)} onChange={() => toggleAvail(v)} />
                    <span className="checkbox-box" />
                    <span>{label} ({n})</span>
                  </label>
                </li>
              ))}
            </ul>
          </Disclosure>

          <Disclosure
            label={t("price")}
            open={openFacet === "price"}
            onToggle={() => setOpenFacet((f) => (f === "price" ? null : "price"))}
          >
            <div className="facets__header">
              <span className="facets__selected">{t("highest", { p: fmt(maxPrice) })}</span>
              <button className="facets__reset link" onClick={resetPrice}>{t("reset")}</button>
            </div>
            <div className="facets__price">
              <div className="field field--price">
                <span className="field__currency">LE</span>
                <input className="field__input" type="number" id="priceMin" placeholder="0" min="0" value={minInput} onChange={(e) => setMinInput(e.target.value)} />
                <label className="field__label" htmlFor="priceMin">{t("from")}</label>
              </div>
              <div className="field field--price">
                <span className="field__currency">LE</span>
                <input className="field__input" type="number" id="priceMax" placeholder={String(maxPrice)} min="0" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} />
                <label className="field__label" htmlFor="priceMax">{t("to")}</label>
              </div>
            </div>
          </Disclosure>
        </div>

        <div className="facets__right">
          <div className="sorting">
            <label htmlFor="sortBy" className="facets__heading">{t("sortBy")}</label>
            <div className="select">
              <select id="sortBy" className="facet-filters__sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s} value={s}>{t(SORT_LABEL_KEYS[s])}</option>
                ))}
              </select>
              <Caret />
            </div>
          </div>
          <p className="product-count">
            {status === "ready" && (filtered.length === 1 ? t("product1") : t("products", { n: filtered.length }))}
          </p>
        </div>
      </div>

      {/* ---------- Active filter pills ---------- */}
      {(avail.length > 0 || priceActive) && (
        <div className="active-facets">
          {avail.map((v) => (
            <button key={v} className="active-facets__pill" onClick={() => toggleAvail(v)}>
              {t("availability")}: {v === "in" ? t("inStock") : t("outStock")} <IconCloseSmall />
            </button>
          ))}
          {priceActive && (
            <button className="active-facets__pill" onClick={resetPrice}>
              {fmt(priceMin || 0)} - {fmt(priceMax || maxPrice)} <IconCloseSmall />
            </button>
          )}
          <button className="active-facets__clear" onClick={clearAll}>{t("removeAll")}</button>
        </div>
      )}

      {/* ---------- Grid ---------- */}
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
        {status === "ready" && pageItems.length === 0 && (
          <li className="product-grid__empty">
            {t("noProducts")}
            <br />
            <a href="#" onClick={(e) => { e.preventDefault(); clearAll(); }}>{t("useFewer")}</a>
          </li>
        )}
        {status === "ready" && pageItems.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </ul>

      {/* ---------- Pagination ---------- */}
      {pages > 1 && (
        <nav className="pagination" aria-label="Pagination">
          <ul className="pagination__list">
            {current > 1 && (
              <li>
                <button className="pagination__item pagination__item-arrow pagination__item--prev" aria-label={t("prevPage")} onClick={() => goTo(current - 1)}>
                  <Caret />
                </button>
              </li>
            )}
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                {n === current ? (
                  <span className="pagination__item pagination__item--current" aria-current="page">{n}</span>
                ) : (
                  <button className="pagination__item" onClick={() => goTo(n)}>{n}</button>
                )}
              </li>
            ))}
            {current < pages && (
              <li>
                <button className="pagination__item pagination__item-arrow" aria-label={t("nextPage")} onClick={() => goTo(current + 1)}>
                  <Caret />
                </button>
              </li>
            )}
          </ul>
        </nav>
      )}
    </div>
  );
}
