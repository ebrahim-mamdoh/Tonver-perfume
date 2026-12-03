import { useCallback, useEffect, useMemo, useState } from "react";
import { DB } from "../lib/data";
import { friendlyError, Icon } from "./utils";

const blank = (productId = "") => ({ id: null, productId, name: "", rating: 5, title: "", body: "", verified: false, published: true, date: new Date().toISOString() });
const toDateInput = (iso) => new Date(iso).toISOString().slice(0, 10);
const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

function ReviewEditor({ review, products, onCancel, onSave, saving }) {
  const [f, setF] = useState(review);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  return (
    <form
      className="r-editor"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(f);
      }}
    >
      <div className="grid-2">
        <label className="a-field">
          <span>المنتج</span>
          <select value={f.productId ?? ""} onChange={set("productId")} required>
            <option value="" disabled>اختار منتج</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name.en}</option>
            ))}
          </select>
        </label>
        <label className="a-field">
          <span>عدد النجوم</span>
          <select value={f.rating} onChange={set("rating")}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{stars(n)} ({n})</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid-2">
        <label className="a-field">
          <span>اسم العميل *</span>
          <input type="text" maxLength={60} value={f.name} onChange={set("name")} required />
        </label>
        <label className="a-field">
          <span>التاريخ</span>
          <input type="date" dir="ltr" value={toDateInput(f.date)} onChange={(e) => setF((x) => ({ ...x, date: new Date(e.target.value || Date.now()).toISOString() }))} />
        </label>
      </div>
      <label className="a-field">
        <span>عنوان التقييم</span>
        <input type="text" maxLength={120} value={f.title} onChange={set("title")} />
      </label>
      <label className="a-field">
        <span>التقييم *</span>
        <textarea rows={4} maxLength={2000} value={f.body} onChange={set("body")} required />
      </label>
      {f.email && <p className="r-editor__email">إيميل العميل: <span dir="ltr">{f.email}</span></p>}
      <div className="toggles">
        <label className="switch">
          <input type="checkbox" checked={f.published} onChange={set("published")} />
          <span className="switch__track" />
          <span>منشور في الموقع</span>
        </label>
        <label className="switch">
          <input type="checkbox" checked={f.verified} onChange={set("verified")} />
          <span className="switch__track" />
          <span>عميل موثّق (اشترى فعلًا)</span>
        </label>
      </div>
      <div className="r-editor__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>إلغاء</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? "جارِ الحفظ…" : "حفظ"}</button>
      </div>
    </form>
  );
}

export default function ReviewsAdmin({ toast }) {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [editing, setEditing] = useState(null); // review being edited (id null = new)
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([DB.adminListReviews(), DB.listProducts({ includeHidden: true })]);
      setReviews(r);
      setProducts(p);
    } catch (err) {
      toast(friendlyError(err), true);
    } finally {
      setLoading(false);
    }
  }, [toast]);
  useEffect(() => {
    load();
  }, [load]);

  const productName = (id) => products.find((p) => String(p.id) === String(id))?.name.en || "—";
  const visible = useMemo(
    () =>
      reviews.filter(
        (r) =>
          (filter === "all" || (filter === "published" ? r.published : !r.published)) &&
          (productFilter === "all" || String(r.productId) === productFilter)
      ),
    [reviews, filter, productFilter]
  );
  const pending = reviews.filter((r) => !r.published).length;

  const save = async (r) => {
    if (!r.name.trim() || !r.body.trim() || !r.productId) return toast("اختار المنتج واكتب الاسم والتقييم", true);
    setSaving(true);
    try {
      await DB.saveReview(r);
      toast("تم حفظ التقييم");
      setEditing(null);
      load();
    } catch (err) {
      toast(friendlyError(err), true);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (r) => {
    const next = { ...r, published: !r.published };
    setReviews((list) => list.map((x) => (x.id === r.id ? next : x)));
    try {
      await DB.saveReview(next);
      toast(next.published ? "التقييم ظاهر في الموقع" : "التقييم اتخفى");
    } catch (err) {
      setReviews((list) => list.map((x) => (x.id === r.id ? r : x)));
      toast(friendlyError(err), true);
    }
  };

  const remove = async (r) => {
    if (!window.confirm(`حذف تقييم "${r.name}"؟\nمش هينفع ترجع فيه.`)) return;
    try {
      await DB.deleteReview(r.id);
      toast("تم الحذف");
      load();
    } catch (err) {
      toast(friendlyError(err), true);
    }
  };

  return (
    <div className="reviews-admin">
      {pending > 0 && (
        <div className="r-notice">
          فيه <strong>{pending}</strong> تقييم مستني مراجعة (مش ظاهر في الموقع). عدّلهم وانشر اللي عايزه — التقييمات اللي العملاء بيكتبوها من الموقع بتظهر هنا الأول.
        </div>
      )}

      <section className="toolbar">
        <div className="toolbar__filters">
          <select className="input" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">كل التقييمات ({reviews.length})</option>
            <option value="pending">مستني مراجعة ({pending})</option>
            <option value="published">منشور ({reviews.length - pending})</option>
          </select>
          <select className="input" value={productFilter} onChange={(e) => setProductFilter(e.target.value)}>
            <option value="all">كل المنتجات</option>
            {products.map((p) => (
              <option key={p.id} value={String(p.id)}>{p.name.en}</option>
            ))}
          </select>
        </div>
        <div className="toolbar__buttons">
          <button className="btn btn--primary" onClick={() => setEditing(blank(productFilter === "all" ? "" : productFilter))}>+ تقييم جديد</button>
        </div>
      </section>

      {editing && !editing.id && (
        <section className="panel c-section">
          <h3 className="a-section-title">تقييم جديد</h3>
          <ReviewEditor review={editing} products={products} saving={saving} onSave={save} onCancel={() => setEditing(null)} />
        </section>
      )}

      <section className="panel">
        <ul className="r-list">
          {visible.map((r) => (
            <li key={r.id} className={`r-item${r.published ? "" : " is-pending"}`}>
              {editing && editing.id === r.id ? (
                <ReviewEditor review={editing} products={products} saving={saving} onSave={save} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <div className="r-item__main">
                    <div className="r-item__meta">
                      <span className="r-item__stars">{stars(r.rating)}</span>
                      <strong>{r.name}</strong>
                      {r.verified && <span className="tag">موثّق</span>}
                      {!r.published && <span className="tag tag--sale">مستني مراجعة</span>}
                      <span className="r-item__product">{productName(r.productId)}</span>
                      <span className="r-item__date" dir="ltr">{toDateInput(r.date)}</span>
                    </div>
                    {r.title && <div className="r-item__title">{r.title}</div>}
                    <p className="r-item__body" dir="auto">{r.body}</p>
                  </div>
                  <div className="r-item__actions">
                    <label className="switch" title="منشور">
                      <input type="checkbox" checked={r.published} onChange={() => togglePublish(r)} />
                      <span className="switch__track" />
                    </label>
                    <button className="icon-btn" title="تعديل" aria-label="تعديل" onClick={() => setEditing(r)}><Icon.edit /></button>
                    <button className="icon-btn icon-btn--danger" title="حذف" aria-label="حذف" onClick={() => remove(r)}><Icon.trash /></button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
        {!loading && visible.length === 0 && <p className="empty">مفيش تقييمات.</p>}
        {loading && <p className="empty">جارِ التحميل…</p>}
      </section>
    </div>
  );
}
