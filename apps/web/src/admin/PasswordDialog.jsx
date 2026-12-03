import { useState } from "react";
import { DB } from "../lib/data";
import { useEscape } from "../lib/hooks";
import { friendlyError, Icon } from "./utils";

/* Lets the signed-in admin set their own password (so they can log in without an email link) */
export default function PasswordDialog({ onClose, toast }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEscape(onClose);

  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setError("كلمة المرور لازم تكون 8 حروف على الأقل.");
    if (pw !== pw2) return setError("كلمتين المرور مش زي بعض.");
    setSaving(true);
    setError("");
    try {
      await DB.setPassword(pw);
      toast("تم حفظ كلمة المرور — تقدر تدخل بيها بعد كده");
      onClose();
    } catch (err) {
      setError(friendlyError(err));
      setSaving(false);
    }
  };

  return (
    <div className="a-modal" role="dialog" aria-modal="true" aria-labelledby="pw-title">
      <div className="a-modal__overlay" onClick={onClose} />
      <form className="a-modal__panel" onSubmit={submit} noValidate>
        <header className="a-modal__header">
          <h2 id="pw-title">كلمة المرور</h2>
          <button type="button" className="icon-btn" aria-label="إغلاق" onClick={onClose}><Icon.close /></button>
        </header>
        <p className="a-modal__text">اختار كلمة مرور تدخل بيها بالإيميل بدل رابط الدخول.</p>
        <label className="a-field">
          <span>كلمة المرور الجديدة</span>
          <input type="password" dir="ltr" autoComplete="new-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <label className="a-field">
          <span>اكتبها تاني</span>
          <input type="password" dir="ltr" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn--primary btn--block" disabled={saving}>{saving ? "جارِ الحفظ…" : "حفظ كلمة المرور"}</button>
      </form>
    </div>
  );
}
