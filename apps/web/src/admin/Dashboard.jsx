import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DB } from "../lib/data";
import { CATEGORY_LABELS_AR } from "../config";
import { useOutsideClick } from "../lib/hooks";
import { friendlyError, Icon, money, useToast } from "./utils";
import ProductForm from "./ProductForm";
import ContentEditor from "./ContentEditor";
import ReviewsAdmin from "./ReviewsAdmin";
import PasswordDialog from "./PasswordDialog";

const isSale = (p) => p.comparePrice != null && p.comparePrice > p.price;

/* ---------------- Row ---------------- */
function Row({ p, index, isFirst, isLast, drag, onAction }) {
  const sale = isSale(p);
  const dropCls = drag.overId === p.id ? (drag.where === "after" ? " drop-after" : " drop-before") : "";
  return (
    <li
      className={`row${p.published ? "" : " is-hidden"}${drag.dragId === p.id ? " is-dragging" : ""}${dropCls}`}
      style={{ animationDelay: `${Math.min(index, 12) * 25}ms` }}
      draggable={drag.enabledId === p.id}
      onDragStart={(e) => drag.start(e, p.id)}
      onDragOver={(e) => drag.over(e, p.id)}
      onDrop={(e) => drag.drop(e, p.id)}
      onDragEnd={drag.end}
    >
      <div className="row__product">
        <span className="drag-handle" title="اسحب للترتيب" onMouseDown={() => drag.enable(p.id)} onMouseUp={drag.end}>⠿</span>
        <button type="button" className="row__open" onClick={() => onAction("edit", p)}>
          {p.image ? <img className="row__thumb" src={p.image} alt="" /> : <div className="row__thumb" />}
          <div className="row__names">
            <div className="row__name">{p.name.en}</div>
            <div className="row__name-ar">{p.name.ar || "—"}</div>
          </div>
        </button>
      </div>
      <div className="row__price">
        {money(p.price)}
        {sale && <s>{money(p.comparePrice)}</s>}
      </div>
      <div className="row__cat">
        {p.category ? <span className="tag">{CATEGORY_LABELS_AR[p.category] || p.category}</span> : "—"}
        {sale && <span className="tag tag--sale">تخفيض</span>}
      </div>
      <label className="switch row__switch" data-label="منشور" title="منشور">
        <input type="checkbox" checked={p.published} onChange={(e) => onAction("toggle", p, { published: e.target.checked })} />
        <span className="switch__track" />
      </label>
      <label className="switch row__switch" data-label="متوفر" title="متوفر">
        <input type="checkbox" checked={!p.soldOut} onChange={(e) => onAction("toggle", p, { soldOut: !e.target.checked })} />
        <span className="switch__track" />
      </label>
      <div className="row__actions">
        <button className="icon-btn" title="لفوق" aria-label="لفوق" disabled={isFirst} onClick={() => onAction("move", p, -1)}><Icon.up /></button>
        <button className="icon-btn" title="لتحت" aria-label="لتحت" disabled={isLast} onClick={() => onAction("move", p, 1)}><Icon.down /></button>
        <button className="icon-btn" title="تعديل" aria-label="تعديل" onClick={() => onAction("edit", p)}><Icon.edit /></button>
        <button className="icon-btn" title="نسخ" aria-label="نسخ" onClick={() => onAction("duplicate", p)}><Icon.copy /></button>
        <button className="icon-btn icon-btn--danger" title="حذف" aria-label="حذف" onClick={() => onAction("delete", p)}><Icon.trash /></button>
      </div>
    </li>
  );
}

/* ---------------- Dashboard ---------------- */
export default function Dashboard({ onLogout }) {
  const live = DB.mode === "supabase";
  const [toastEl, toast] = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, product = edit
  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState("products");
  const [pwOpen, setPwOpen] = useState(false);
  const menuRef = useOutsideClick(() => setMenuOpen(false), menuOpen);
  const importRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const list = await DB.listProducts({ includeHidden: true });
      setProducts(list.map((p, i) => ({ ...p, position: i })));
    } catch (err) {
      toast(friendlyError(err), true);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.en.toLowerCase().includes(q) && !(p.name.ar || "").includes(q)) return false;
      if (catFilter !== "all" && p.category !== catFilter) return false;
      if (statusFilter === "published" && !p.published) return false;
      if (statusFilter === "hidden" && p.published) return false;
      if (statusFilter === "sold" && !p.soldOut) return false;
      if (statusFilter === "sale" && !isSale(p)) return false;
      return true;
    });
  }, [products, search, statusFilter, catFilter]);

  const stats = {
    total: products.length,
    published: products.filter((p) => p.published).length,
    sold: products.filter((p) => p.soldOut).length,
    hidden: products.filter((p) => !p.published).length,
  };

  /* ---------- reorder ---------- */
  const saveOrder = async (next) => {
    const ordered = next.map((p, i) => ({ ...p, position: i }));
    setProducts(ordered);
    try {
      await DB.reorder(ordered.map((p) => p.id));
      toast("تم حفظ الترتيب");
    } catch (err) {
      toast(friendlyError(err), true);
      load();
    }
  };

  const moveRelative = (id, targetId, where) => {
    if (id === targetId) return;
    const item = products.find((p) => p.id === id);
    const rest = products.filter((p) => p.id !== id);
    let idx = rest.findIndex((p) => p.id === targetId);
    if (where === "after") idx += 1;
    rest.splice(idx, 0, item);
    saveOrder(rest);
  };

  const moveBy = (p, dir) => {
    const vi = visible.findIndex((x) => x.id === p.id);
    const neighbor = visible[vi + dir];
    if (neighbor) moveRelative(p.id, neighbor.id, dir > 0 ? "after" : "before");
  };

  /* ---------- drag & drop (handle only) ---------- */
  const [dragState, setDragState] = useState({ enabledId: null, dragId: null, overId: null, where: null });
  const drag = {
    ...dragState,
    enable: (id) => setDragState((s) => ({ ...s, enabledId: id })),
    start: (e, id) => {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(id));
      setDragState((s) => ({ ...s, dragId: id }));
    },
    over: (e, id) => {
      if (dragState.dragId == null) return;
      e.preventDefault();
      const r = e.currentTarget.getBoundingClientRect();
      const where = e.clientY > r.top + r.height / 2 ? "after" : "before";
      if (dragState.overId !== id || dragState.where !== where) {
        setDragState((s) => ({ ...s, overId: id === s.dragId ? null : id, where }));
      }
    },
    drop: (e, id) => {
      if (dragState.dragId == null) return;
      e.preventDefault();
      const { dragId, where } = dragState;
      setDragState({ enabledId: null, dragId: null, overId: null, where: null });
      moveRelative(dragId, id, where);
    },
    end: () => setDragState({ enabledId: null, dragId: null, overId: null, where: null }),
  };

  /* ---------- row actions ---------- */
  const onAction = async (action, p, arg) => {
    if (action === "edit") return setEditing(p);
    if (action === "move") return moveBy(p, arg);

    if (action === "toggle") {
      const updated = { ...p, ...arg };
      setProducts((list) => list.map((x) => (x.id === p.id ? updated : x)));
      try {
        await DB.saveProduct(updated);
        toast("تم الحفظ");
      } catch (err) {
        setProducts((list) => list.map((x) => (x.id === p.id ? p : x)));
        toast(friendlyError(err), true);
      }
      return;
    }

    if (action === "duplicate") {
      const copy = {
        ...structuredClone(p),
        id: null,
        published: false,
        position: products.length,
        name: { en: `${p.name.en} (copy)`, ar: p.name.ar ? `${p.name.ar} (نسخة)` : "" },
      };
      try {
        await DB.saveProduct(copy);
        toast("تم إنشاء نسخة (مخفية)");
        load();
      } catch (err) {
        toast(friendlyError(err), true);
      }
      return;
    }

    if (action === "delete") return deleteProduct(p);
  };

  const deleteProduct = async (p) => {
    if (!window.confirm(`حذف "${p.name.en}"؟\nمش هينفع ترجع فيه.`)) return false;
    try {
      await DB.deleteProduct(p.id);
      toast("تم الحذف");
      load();
      return true;
    } catch (err) {
      toast(friendlyError(err), true);
      return false;
    }
  };

  /* ---------- import / export ---------- */
  const exportJSON = () => {
    const data = products.map(({ id, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `products-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`تم تصدير ${data.length} منتج`);
  };

  const importJSON = async (file) => {
    let items;
    try {
      items = JSON.parse(await file.text());
      if (!Array.isArray(items) || !items.every((p) => p && p.name && p.name.en != null)) throw new Error();
    } catch {
      return toast("الملف مش بصيغة المنتجات الصحيحة", true);
    }
    if (!window.confirm(`استيراد ${items.length} منتج؟`)) return;
    const replace = window.confirm("تمسح المنتجات الحالية الأول؟\n\nOK = امسح واستبدل\nCancel = ضيفهم على الموجود");
    toast("جارِ الاستيراد…");
    try {
      await DB.importProducts(items, { replace });
      toast(`تم استيراد ${items.length} منتج`);
      load();
    } catch (err) {
      toast(friendlyError(err), true);
    }
  };

  const onMenu = (action) => {
    setMenuOpen(false);
    if (action === "export") exportJSON();
    if (action === "import") importRef.current.click();
    if (action === "reset" && window.confirm("هيتم مسح كل المنتجات المحلية ورجوع المنتجات التجريبية. متأكد؟")) {
      DB.resetDemo();
      load();
      toast("تم استرجاع المنتجات التجريبية");
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__brand">
          <img src="/assets/logo.webp" alt="" className="topbar__logo" />
          <span>لوحة التحكم</span>
        </div>
        <span className={`mode-badge${live ? " is-live" : ""}`}>{live ? "متصل بـ Supabase" : "وضع محلي"}</span>
        <div className="topbar__actions">
          <a href="/" target="_blank" rel="noreferrer" className="btn btn--ghost">عرض المتجر ↗</a>
          {live && <button className="btn btn--ghost" onClick={() => setPwOpen(true)}>كلمة المرور</button>}
          {live && <button className="btn btn--ghost" onClick={onLogout}>تسجيل خروج</button>}
        </div>
      </header>

      {!live && (
        <div className="notice">
          <strong>وضع محلي:</strong> التعديلات محفوظة في المتصفح ده بس. علشان تبقى على الموقع لكل الناس، اربط Supabase من ملف <code>.env.local</code> (الخطوات في README).
        </div>
      )}

      <main className="container">
        <nav className="tabs">
          <button className={tab === "products" ? "is-active" : ""} onClick={() => setTab("products")}>المنتجات</button>
          <button className={tab === "reviews" ? "is-active" : ""} onClick={() => setTab("reviews")}>التقييمات</button>
          <button className={tab === "content" ? "is-active" : ""} onClick={() => setTab("content")}>محتوى الموقع</button>
        </nav>
        {tab === "content" ? <ContentEditor toast={toast} /> : tab === "reviews" ? <ReviewsAdmin toast={toast} /> : <>
        <section className="stats">
          <div className="stat"><span className="stat__num">{stats.total}</span><span className="stat__label">كل المنتجات</span></div>
          <div className="stat"><span className="stat__num">{stats.published}</span><span className="stat__label">منشور</span></div>
          <div className="stat"><span className="stat__num">{stats.sold}</span><span className="stat__label">نفذت الكمية</span></div>
          <div className="stat"><span className="stat__num">{stats.hidden}</span><span className="stat__label">مخفي</span></div>
        </section>

        <section className="toolbar">
          <div className="toolbar__filters">
            <input type="search" className="input" placeholder="ابحث باسم المنتج…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">كل الحالات</option>
              <option value="published">منشور</option>
              <option value="hidden">مخفي</option>
              <option value="sold">نفذت الكمية</option>
              <option value="sale">عليه تخفيض</option>
            </select>
            <select className="input" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">كل الفئات</option>
              {Object.entries(CATEGORY_LABELS_AR).map(([v, label]) => (
                <option key={v} value={v}>{label}</option>
              ))}
            </select>
          </div>
          <div className="toolbar__buttons">
            <div className="menu" ref={menuRef}>
              <button className="btn btn--ghost" aria-haspopup="true" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
                المزيد ▾
              </button>
              {menuOpen && (
                <div className="menu__list">
                  <button onClick={() => onMenu("export")}>تصدير JSON</button>
                  <button onClick={() => onMenu("import")}>استيراد JSON</button>
                  {!live && <button onClick={() => onMenu("reset")}>استرجاع المنتجات التجريبية</button>}
                </div>
              )}
            </div>
            <button className="btn btn--primary" onClick={() => setEditing(null)}>+ منتج جديد</button>
          </div>
        </section>

        <section className="panel">
          <div className="list-head">
            <span>المنتج</span><span>السعر</span><span>الفئة</span><span>منشور</span><span>متوفر</span><span />
          </div>
          <ul className="product-list">
            {visible.map((p, i) => (
              <Row
                key={p.id}
                p={p}
                index={i}
                isFirst={i === 0}
                isLast={i === visible.length - 1}
                drag={drag}
                onAction={onAction}
              />
            ))}
          </ul>
          {!loading && visible.length === 0 && <p className="empty">مفيش منتجات مطابقة.</p>}
          {loading && <p className="empty">جارِ التحميل…</p>}
          <p className="hint">اسحب ⠿ أو استخدم الأسهم لترتيب المنتجات — ده الترتيب اللي بيظهر في المتجر (Featured).</p>
        </section>
        </>}
      </main>

      {editing !== undefined && (
        <ProductForm
          product={editing}
          nextPosition={products.length}
          toast={toast}
          onClose={() => setEditing(undefined)}
          onSaved={(isNew) => {
            toast(isNew ? "تمت إضافة المنتج" : "تم حفظ التعديلات");
            setEditing(undefined);
            load();
          }}
          onDelete={async (p) => {
            if (await deleteProduct(p)) setEditing(undefined);
          }}
        />
      )}

      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          if (e.target.files[0]) importJSON(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {pwOpen && <PasswordDialog toast={toast} onClose={() => setPwOpen(false)} />}
      {toastEl}
    </div>
  );
}
