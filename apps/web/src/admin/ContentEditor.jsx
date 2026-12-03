import { useEffect, useState } from "react";
import { DB } from "../lib/data";
import { BANNER_KEYS, mergeContent } from "../lib/siteContent";
import { friendlyError } from "./utils";
import { Dropzone } from "./ProductForm";

const BANNER_LABELS = { hero: "البانر الرئيسي", men: "بانر الرجالي", drop: "بانر أحدث الإصدارات", women: "بانر الحريمي" };
const PAGE_LABELS = { about: "من نحن", contact: "تواصل معنا", shipping: "سياسة الشحن", refund: "سياسة الاسترجاع" };
const LAYOUTS = { "bottom-center": "تحت في النص", "bottom-left": "تحت على الجنب", center: "في النص" };

/* Immutable set by path: setIn(obj, ["a","b"], v) */
const setIn = (obj, [k, ...rest], v) => ({ ...obj, [k]: rest.length ? setIn(obj[k] || {}, rest, v) : v });

function Bi({ label, value, onChange, multiline, rows = 3 }) {
  const Tag = multiline ? "textarea" : "input";
  const extra = multiline ? { rows } : { type: "text" };
  return (
    <div className="grid-2">
      <label className="a-field">
        <span>{label} (إنجليزي)</span>
        <Tag {...extra} dir="ltr" value={value?.en || ""} onChange={(e) => onChange({ ...value, en: e.target.value })} />
      </label>
      <label className="a-field">
        <span>{label} (عربي)</span>
        <Tag {...extra} value={value?.ar || ""} onChange={(e) => onChange({ ...value, ar: e.target.value })} />
      </label>
    </div>
  );
}

export default function ContentEditor({ toast }) {
  const [content, setContent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    DB.getContent()
      .then(setContent)
      .catch((err) => {
        toast(friendlyError(err), true);
        setContent(mergeContent(null));
      });
  }, [toast]);

  if (!content) return <p className="empty">جارِ التحميل…</p>;

  const set = (path) => (v) => {
    setContent((c) => setIn(c, path, v && v.target ? v.target.value : v));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await DB.saveContent(content);
      setDirty(false);
      toast("تم حفظ محتوى الموقع");
    } catch (err) {
      toast(friendlyError(err), true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="content-editor">
      <section className="panel c-section">
        <h3 className="a-section-title">شريط الإعلان (أعلى الموقع)</h3>
        <Bi label="النص" value={content.announcement} onChange={set(["announcement"])} />
      </section>

      <section className="panel c-section">
        <h3 className="a-section-title">لينكات التواصل</h3>
        <div className="grid-2">
          <label className="a-field">
            <span>Instagram</span>
            <input type="url" dir="ltr" value={content.social.instagram} onChange={set(["social", "instagram"])} />
          </label>
          <label className="a-field">
            <span>TikTok</span>
            <input type="url" dir="ltr" value={content.social.tiktok} onChange={set(["social", "tiktok"])} />
          </label>
        </div>
      </section>

      {BANNER_KEYS.map((key) => {
        const b = content.banners[key];
        const p = ["banners", key];
        return (
          <section className="panel c-section" key={key}>
            <div className="c-section__head">
              <h3 className="a-section-title">{BANNER_LABELS[key]}</h3>
              <label className="switch">
                <input type="checkbox" checked={b.enabled !== false} onChange={(e) => set([...p, "enabled"])(e.target.checked)} />
                <span className="switch__track" />
                <span>ظاهر</span>
              </label>
            </div>
            <div className="c-banner">
              <Dropzone label="الصورة" value={b.image} onChange={set([...p, "image"])} toast={toast} />
              <div>
                <Bi label="العنوان" value={b.title} onChange={set([...p, "title"])} />
                <Bi label="الوصف" value={b.subtitle} onChange={set([...p, "subtitle"])} />
                <Bi label="نص الزرار" value={b.button} onChange={set([...p, "button"])} />
                <div className="grid-2">
                  <label className="a-field">
                    <span>لينك الزرار</span>
                    <input type="text" dir="ltr" value={b.link} onChange={set([...p, "link"])} placeholder="/collections/all" />
                  </label>
                  <label className="a-field">
                    <span>مكان الكلام</span>
                    <select value={b.layout} onChange={set([...p, "layout"])}>
                      {Object.entries(LAYOUTS).map(([v, l]) => (
                        <option key={v} value={v}>{l}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <section className="panel c-section">
        <h3 className="a-section-title">قسم المنتجات في الرئيسية</h3>
        <Bi label="العنوان" value={content.featured.title} onChange={set(["featured", "title"])} />
        <label className="a-field" style={{ maxWidth: 200 }}>
          <span>عدد المنتجات</span>
          <input type="number" min="1" dir="ltr" value={content.featured.count} onChange={set(["featured", "count"])} />
        </label>
      </section>

      {Object.keys(PAGE_LABELS).map((key) => (
        <section className="panel c-section" key={key}>
          <h3 className="a-section-title">صفحة: {PAGE_LABELS[key]} <small dir="ltr">/pages/{key}</small></h3>
          <Bi label="العنوان" value={content.pages[key].title} onChange={set(["pages", key, "title"])} />
          <Bi label="المحتوى" value={content.pages[key].body} onChange={set(["pages", key, "body"])} multiline rows={7} />
        </section>
      ))}

      <div className="c-savebar">
        <span>{dirty ? "فيه تعديلات مش محفوظة" : "كل التعديلات محفوظة"}</span>
        <button className="btn btn--primary" disabled={saving || !dirty} onClick={save}>
          {saving ? "جارِ الحفظ…" : "حفظ محتوى الموقع"}
        </button>
      </div>
    </div>
  );
}
