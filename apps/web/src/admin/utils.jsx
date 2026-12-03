import { useCallback, useRef, useState } from "react";

export const money = (n) =>
  "LE " + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function friendlyError(err) {
  const m = (err && err.message) || String(err);
  if (/row-level security|permission denied/i.test(m)) return "مفيش صلاحية — اتأكد إن إيميلك متضاف في جدول admins في Supabase.";
  if (/Invalid login credentials/i.test(m)) return "البريد أو كلمة المرور غلط.";
  if (/Failed to fetch|NetworkError|Could not load/i.test(m)) return "مشكلة في الاتصال — اتأكد من النت ومن مفاتيح Supabase في .env.local";
  if (/Bucket not found/i.test(m)) return "الـ bucket بتاع الصور مش موجود — شغّل supabase/schema.sql.";
  if (/storage is full/i.test(m)) return "مساحة المتصفح خلصت — استخدم صور أصغر أو اربط Supabase.";
  return m;
}

/* Toast hook: const [toastEl, toast] = useToast(); toast("msg") / toast("err", true) */
export function useToast() {
  const [state, setState] = useState({ msg: "", error: false, visible: false });
  const timer = useRef();
  const toast = useCallback((msg, error = false) => {
    clearTimeout(timer.current);
    setState({ msg, error, visible: true });
    timer.current = setTimeout(() => setState((s) => ({ ...s, visible: false })), error ? 4500 : 2200);
  }, []);
  const el = (
    <div className={`a-toast${state.visible ? " is-visible" : ""}${state.error ? " is-error" : ""}`} role="status" aria-live="polite">
      {state.msg}
    </div>
  );
  return [el, toast];
}

const svg = (children) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const Icon = {
  up: () => svg(<path d="M12 19V5M5 12l7-7 7 7" />),
  down: () => svg(<path d="M12 5v14M19 12l-7 7-7-7" />),
  edit: () => svg(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>),
  copy: () => svg(<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>),
  trash: () => svg(<><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M10 11v6M14 11v6" /></>),
  close: () => svg(<path d="M18 6 6 18M6 6l12 12" />),
};
