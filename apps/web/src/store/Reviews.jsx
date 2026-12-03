import { useEffect, useMemo, useState } from "react";
import { DB } from "../lib/data";
import { useLang } from "./LangContext";

/* =========================================================
   PRODUCT REVIEWS — Judge.me-style widget
   Badge under the title + full section under the product.
   ========================================================= */

const STAR_PATH = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

function Star({ fill = 1, size = 16 }) {
  const id = `s${Math.round(fill * 100)}`;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="star">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="currentColor" />
          <stop offset={`${fill * 100}%`} stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={STAR_PATH} fill={`url(#${id})`} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function Stars({ value, size }) {
  const { t } = useLang();
  return (
    <span className="stars" role="img" aria-label={t("starsLabel", { n: value.toFixed(1) })}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} size={size} fill={Math.max(0, Math.min(1, value - i))} />
      ))}
    </span>
  );
}

/* Load published reviews once per product (shared by badge + section) */
export function useReviews(productId) {
  const [state, setState] = useState({ list: [], loading: true });
  useEffect(() => {
    let live = true;
    setState({ list: [], loading: true });
    DB.listReviews(productId)
      .then((list) => live && setState({ list, loading: false }))
      .catch(() => live && setState({ list: [], loading: false }));
    return () => {
      live = false;
    };
  }, [productId]);
  const stats = useMemo(() => {
    const n = state.list.length;
    const avg = n ? state.list.reduce((s, r) => s + r.rating, 0) / n : 0;
    const dist = [5, 4, 3, 2, 1].map((s) => ({ s, c: state.list.filter((r) => r.rating === s).length }));
    return { n, avg, dist };
  }, [state.list]);
  return { ...state, ...stats };
}

/* Small "★★★★★ 12 reviews" line under the product title */
export function ReviewsBadge({ reviews }) {
  const { t } = useLang();
  if (reviews.loading || !reviews.n) return null;
  return (
    <a
      href="#reviews"
      className="reviews-badge"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
      }}
    >
      <Stars value={reviews.avg} size={15} />
      <span>{reviews.n === 1 ? t("reviewOne") : t("reviewCount", { n: reviews.n })}</span>
    </a>
  );
}

function ReviewForm({ productId, onDone }) {
  const { t } = useLang();
  const [f, setF] = useState({ rating: 0, title: "", body: "", name: "", email: "" });
  const [hover, setHover] = useState(0);
  const [state, setState] = useState({ sending: false, error: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!f.rating || !f.name.trim() || !f.body.trim()) return setState({ sending: false, error: t("reviewError") });
    setState({ sending: true, error: "" });
    try {
      await DB.submitReview({ ...f, productId });
      onDone();
    } catch (err) {
      setState({ sending: false, error: err.message });
    }
  };

  return (
    <form className="review-form" onSubmit={submit} noValidate>
      <fieldset className="review-form__rating">
        <legend>{t("rating")}</legend>
        <div className="review-form__stars" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              aria-label={t("starsLabel", { n })}
              aria-pressed={f.rating === n}
              onMouseEnter={() => setHover(n)}
              onClick={() => setF((x) => ({ ...x, rating: n }))}
            >
              <Star size={26} fill={(hover || f.rating) >= n ? 1 : 0} />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="review-form__field">
        <span>{t("reviewTitle")}</span>
        <input type="text" maxLength={120} placeholder={t("reviewTitlePh")} value={f.title} onChange={set("title")} />
      </label>
      <label className="review-form__field">
        <span>{t("reviewBody")}</span>
        <textarea rows={5} maxLength={2000} placeholder={t("reviewBodyPh")} value={f.body} onChange={set("body")} />
      </label>
      <div className="review-form__row">
        <label className="review-form__field">
          <span>{t("yourName")}</span>
          <input type="text" maxLength={60} autoComplete="name" placeholder={t("yourNamePh")} value={f.name} onChange={set("name")} />
        </label>
        <label className="review-form__field">
          <span>{t("yourEmail")}</span>
          <input type="email" maxLength={120} autoComplete="email" placeholder={t("yourEmailPh")} value={f.email} onChange={set("email")} />
        </label>
      </div>
      {state.error && <p className="review-form__error" role="alert">{state.error}</p>}
      <button type="submit" className="button review-form__submit" disabled={state.sending}>{t("submitReview")}</button>
    </form>
  );
}

function ReviewItem({ r }) {
  const { t, lang } = useLang();
  const date = new Date(r.date).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <li className="review">
      <div className="review__head">
        <Stars value={r.rating} size={15} />
        <span className="review__date">{date}</span>
      </div>
      <div className="review__author">
        <span className="review__avatar" aria-hidden="true">{r.name.trim().charAt(0).toUpperCase()}</span>
        <span className="review__name">{r.name}</span>
        {r.verified && <span className="review__verified">{t("verified")}</span>}
      </div>
      {r.title && <p className="review__title" dir="auto">{r.title}</p>}
      <p className="review__body" dir="auto">{r.body}</p>
    </li>
  );
}

const PAGE = 5;

export function ReviewsSection({ productId, reviews }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [shown, setShown] = useState(PAGE);
  useEffect(() => {
    setOpen(false);
    setThanks(false);
    setShown(PAGE);
  }, [productId]);

  const { n, avg, dist, list } = reviews;

  return (
    <section className="reviews page-width" id="reviews">
      <h2 className="reviews__heading">{t("reviews")}</h2>
      <div className="reviews__summary">
        <div className="reviews__average">
          {n ? (
            <>
              <Stars value={avg} size={20} />
              <span>{n === 1 ? t("basedOnOne") : t("basedOn", { n })}</span>
            </>
          ) : (
            <>
              <Stars value={0} size={20} />
              <span>{t("noReviews")}</span>
            </>
          )}
        </div>
        {n > 0 && (
          <ul className="reviews__histogram">
            {dist.map(({ s, c }) => (
              <li key={s}>
                <Stars value={s} size={13} />
                <span className="reviews__bar"><span style={{ width: `${(c / n) * 100}%` }} /></span>
                <span className="reviews__count">{c}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="reviews__actions">
          <button
            type="button"
            className="button reviews__write"
            onClick={() => {
              setOpen((o) => !o);
              setThanks(false);
            }}
          >
            {open ? t("cancelReview") : t("writeReview")}
          </button>
        </div>
      </div>

      {thanks && <p className="reviews__thanks" role="status">{t("reviewThanks")}</p>}
      {open && (
        <ReviewForm
          productId={productId}
          onDone={() => {
            setOpen(false);
            setThanks(true);
          }}
        />
      )}

      {n > 0 && (
        <>
          <ul className="reviews__list">
            {list.slice(0, shown).map((r) => (
              <ReviewItem key={r.id} r={r} />
            ))}
          </ul>
          {shown < n && (
            <div className="reviews__more">
              <button type="button" className="button button--secondary" onClick={() => setShown((s) => s + PAGE)}>
                {t("loadMore")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
