import { useEffect, useRef, useState } from "react";
import { DB } from "../lib/data";
import { CATEGORY_LABELS_AR } from "../config";
import { useBodyLock, useEscape } from "../lib/hooks";
import { friendlyError, Icon, money } from "./utils";

/* ---------------- Image dropzone ---------------- */
export function Dropzone({ label, value, onChange, toast }) {
  const fileRef = useRef(null);
  const [over, setOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const isData = value && value.startsWith("data:");

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return toast("اختار ملف صورة", true);
    if (file.size > 10 * 1024 * 1024) return toast("الصورة أكبر من 10MB", true);
    setLoading(true);
    try {
      onChange(await DB.uploadImage(file));
    } catch (err) {
      toast(friendlyError(err), true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="a-field">
      <span>{label}</span>
      <div
        className={`dropzone${value ? " has-image" : ""}${over ? " is-over" : ""}${loading ? " is-loading" : ""}`}
        onClick={() => fileRef.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        {value && <img src={value} alt="" key={value} />}
        <div className="dropzone__text">
          اسحب صورة هنا أو <u>اختار ملف</u>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            handleFile(e.target.files[0]);
            e.target.value = "";
          }}
        />
        {value && (
          <button
            type="button"
            className="dropzone__remove"
            aria-label="حذف الصورة"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
          >
            <Icon.close />
          </button>
        )}
      </div>
      <UrlInput value={isData ? "" : value} placeholder={isData ? "صورة مرفوعة ✓" : "أو حط رابط صورة"} onCommit={onChange} />
    </div>
  );
}

/* URL text field that commits on blur / Enter */
function UrlInput({ value, placeholder, onCommit }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input
      type="url"
      className="input input--sm"
      dir="ltr"
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text.trim() !== value && onCommit(text.trim())}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onCommit(text.trim());
        }
      }}
    />
  );
}

/* ---------------- Card preview ---------------- */
function Preview({ form }) {
  const price = parseFloat(form.price) || 0;
  const compare = parseFloat(form.comparePrice);
  const sale = !form.soldOut && compare > price;
  return (
    <div className="preview">
      <span className="preview__label">معاينة الكارت</span>
      <div className="preview__card">
        <div className="preview__img">
          {form.image && <img src={form.image} alt="" />}
          {form.soldOut ? (
            <span className="preview__badge">Sold out</span>
          ) : sale ? (
            <span className="preview__badge preview__badge--sale">Sale</span>
          ) : null}
        </div>
        <div className="preview__name">{form.nameEn.trim() || "Product name"}</div>
        <div className="preview__price">
          {sale && <s>{money(compare)}</s>}
          {money(price)} EGP
        </div>
      </div>
    </div>
  );
}

/* ---------------- Form drawer ---------------- */
/* Product-page texts: [key, label, multiline, placeholder] */
const TEXTS = [
  ["tagline", "سطر صغير فوق الاسم", false, "LONG LASTING & HIGHLY CONCENTRATED"],
  ["inspired", "Inspired by", false, "Inspired by …"],
  ["description", "الوصف", true, ""],
  ["notes", "النوتات", true, "Top: …\nHeart: …\nBase: …"],
  ["performance", "الأداء (الثبات والفوحان)", true, ""],
];

function BiText({ label, multiline, placeholder, value, onChange }) {
  const Tag = multiline ? "textarea" : "input";
  const extra = multiline ? { rows: 4 } : { type: "text" };
  return (
    <div className="grid-2">
      <label className="a-field">
        <span>{label} (إنجليزي)</span>
        <Tag {...extra} dir="ltr" placeholder={placeholder} value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} />
      </label>
      <label className="a-field">
        <span>{label} (عربي)</span>
        <Tag {...extra} value={value.ar} onChange={(e) => onChange({ ...value, ar: e.target.value })} />
      </label>
    </div>
  );
}

const toForm = (p) => ({
  nameEn: p?.name.en ?? "",
  nameAr: p?.name.ar ?? "",
  price: p?.price ?? "",
  comparePrice: p?.comparePrice ?? "",
  category: p?.category ?? "",
  best: p?.best ?? "",
  image: p?.image ?? "",
  image2: p?.image2 ?? "",
  published: p ? p.published : true,
  soldOut: p ? p.soldOut : false,
  size: p?.size ?? "100ml",
  ...Object.fromEntries(TEXTS.map(([k]) => [k, { en: p?.[k]?.en ?? "", ar: p?.[k]?.ar ?? "" }])),
});

export default function ProductForm({ product, nextPosition, toast, onClose, onSaved, onDelete }) {
  const [form, setForm] = useState(() => toForm(product));
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const firstRef = useRef(null);
  useBodyLock(true);
  useEscape(onClose);
  useEffect(() => firstRef.current?.focus(), []);

  const set = (key) => (e) => {
    const v = e && e.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
    setForm((f) => ({ ...f, [key]: v }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const price = parseFloat(form.price);
    const compare = String(form.comparePrice).trim() === "" ? null : parseFloat(form.comparePrice);
    const problems = [];
    if (!form.nameEn.trim()) problems.push("اكتب اسم المنتج بالإنجليزي.");
    if (isNaN(price) || price < 0) problems.push("اكتب سعر صحيح.");
    if (compare != null && !(compare > price)) problems.push("السعر قبل الخصم لازم يكون أكبر من السعر الحالي (أو سيبه فاضي).");
    if (!form.image) problems.push("ضيف الصورة الأساسية.");
    setErrors(problems);
    if (problems.length) return;

    setSaving(true);
    try {
      await DB.saveProduct({
        ...(product || {}),
        id: product ? product.id : null,
        name: { en: form.nameEn.trim(), ar: form.nameAr.trim() },
        price,
        comparePrice: compare,
        category: form.category,
        best: parseInt(form.best, 10) || 0,
        published: form.published,
        soldOut: form.soldOut,
        image: form.image,
        image2: form.image2,
        position: product ? product.position : nextPosition,
        size: form.size.trim(),
        ...Object.fromEntries(TEXTS.map(([k]) => [k, { en: form[k].en.trim(), ar: form[k].ar.trim() }])),
      });
      onSaved(!product);
    } catch (err) {
      setErrors([friendlyError(err)]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="a-drawer">
      <div className="a-drawer__overlay" onClick={onClose} />
      <form className="a-drawer__panel" onSubmit={submit} noValidate>
        <header className="a-drawer__header">
          <h2>{product ? "تعديل المنتج" : "منتج جديد"}</h2>
          <button type="button" className="icon-btn" aria-label="إغلاق" onClick={onClose}><Icon.close /></button>
        </header>

        <div className="a-drawer__body">
          <div className="grid-2">
            <label className="a-field">
              <span>الاسم (إنجليزي) *</span>
              <input ref={firstRef} type="text" dir="ltr" value={form.nameEn} onChange={set("nameEn")} />
            </label>
            <label className="a-field">
              <span>الاسم (عربي)</span>
              <input type="text" value={form.nameAr} onChange={set("nameAr")} />
            </label>
          </div>

          <div className="grid-2">
            <label className="a-field">
              <span>السعر (ج.م) *</span>
              <input type="number" min="0" step="0.01" dir="ltr" value={form.price} onChange={set("price")} />
            </label>
            <label className="a-field">
              <span>السعر قبل الخصم <small>(اختياري)</small></span>
              <input type="number" min="0" step="0.01" dir="ltr" placeholder="لو فيه تخفيض" value={form.comparePrice} onChange={set("comparePrice")} />
            </label>
          </div>

          <div className="grid-2">
            <label className="a-field">
              <span>الفئة</span>
              <select value={form.category} onChange={set("category")}>
                <option value="">بدون</option>
                {Object.entries(CATEGORY_LABELS_AR).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </label>
            <label className="a-field">
              <span>ترتيب الأكثر مبيعًا <small>(1 = الأول)</small></span>
              <input type="number" min="0" step="1" dir="ltr" value={form.best} onChange={set("best")} />
            </label>
          </div>

          <div className="grid-2">
            <Dropzone label="الصورة الأساسية *" value={form.image} onChange={set("image")} toast={toast} />
            <Dropzone label={<>صورة الهوفر <small>(اختياري)</small></>} value={form.image2} onChange={set("image2")} toast={toast} />
          </div>

          <label className="a-field">
            <span>الحجم</span>
            <input type="text" dir="ltr" placeholder="100ml" value={form.size} onChange={set("size")} />
          </label>

          <h3 className="a-section-title">صفحة المنتج</h3>
          {TEXTS.map(([k, label, multiline, ph]) => (
            <BiText key={k} label={label} multiline={multiline} placeholder={ph} value={form[k]} onChange={set(k)} />
          ))}

          <div className="toggles">
            <label className="switch">
              <input type="checkbox" checked={form.published} onChange={set("published")} />
              <span className="switch__track" />
              <span>منشور في المتجر</span>
            </label>
            <label className="switch">
              <input type="checkbox" checked={form.soldOut} onChange={set("soldOut")} />
              <span className="switch__track" />
              <span>نفذت الكمية</span>
            </label>
          </div>

          <Preview form={form} />

          {errors.length > 0 && (
            <p className="form-error">
              {errors.map((er, i) => (
                <span key={i}>{er}<br /></span>
              ))}
            </p>
          )}
        </div>

        <footer className="a-drawer__footer">
          {product && (
            <button type="button" className="btn btn--danger-ghost" onClick={() => onDelete(product)}>حذف المنتج</button>
          )}
          <span className="spacer" />
          <button type="button" className="btn btn--ghost" onClick={onClose}>إلغاء</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? "جارِ الحفظ…" : "حفظ"}</button>
        </footer>
      </form>
    </div>
  );
}
