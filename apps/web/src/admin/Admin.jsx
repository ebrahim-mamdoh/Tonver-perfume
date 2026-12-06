import { useEffect, useState } from "react";
import { DB } from "../lib/data";
import { friendlyError } from "./utils";
import Dashboard from "./Dashboard";
import "../styles/admin.css";

function Login({ onDone, initialError }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError || "");
  const [busy, setBusy] = useState(false);
  const [linkSent, setLinkSent] = useState(false);

  const sendLink = async () => {
    if (!email.trim()) return setError("اكتب البريد الإلكتروني الأول.");
    setBusy(true);
    setError("");
    try {
      await DB.sendLoginLink(email.trim());
      setLinkSent(true);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await DB.signIn(email.trim(), password);
      onDone();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="login">
      <form className="login__card" onSubmit={submit}>
        <img src="/assets/logo.webp" alt="" className="login__logo" />
        <h1>تسجيل دخول الأدمن</h1>
        <label className="a-field">
          <span>البريد الإلكتروني</span>
          <input type="email" required autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="a-field">
          <span>كلمة المرور</span>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
          {busy ? "جارِ الدخول…" : "دخول"}
        </button>
        <button className="btn btn--block" type="button" disabled={busy} onClick={sendLink} style={{ marginTop: 8 }}>
          ابعتلي رابط دخول على الإيميل
        </button>
        {linkSent && <p className="form-ok">اتبعت رابط دخول على إيميلك — افتحه من نفس الجهاز.</p>}
      </form>
    </section>
  );
}

export default function Admin() {
  const [auth, setAuth] = useState(DB.mode === "local" ? "in" : "checking"); // checking | out | in
  const [authError, setAuthError] = useState("");

  /* Admin is Arabic / RTL; restore store direction when leaving */
  useEffect(() => {
    const html = document.documentElement;
    const prev = { dir: html.dir, lang: html.lang, title: document.title };
    html.dir = "rtl";
    html.lang = "ar";
    document.title = "لوحة التحكم – المنتجات";
    let meta = document.head.querySelector('meta[name="robots"]');
    const added = !meta;
    if (added) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    const prevRobots = meta.content;
    meta.content = "noindex, nofollow";
    return () => {
      html.dir = prev.dir;
      html.lang = prev.lang;
      document.title = prev.title;
      if (added) meta.remove();
      else meta.content = prevRobots;
    };
  }, []);

  useEffect(() => {
    if (DB.mode === "local") return;
    DB.getUser()
      .then((u) => setAuth(u ? "in" : "out"))
      .catch((err) => {
        setAuthError(friendlyError(err));
        setAuth("out");
      });
  }, []);

  return (
    <div className="admin-root">
      {auth === "checking" && <div className="a-loading">جارِ التحميل…</div>}
      {auth === "out" && <Login initialError={authError} onDone={() => setAuth("in")} />}
      {auth === "in" && (
        <Dashboard
          onLogout={async () => {
            await DB.signOut();
            setAuth("out");
          }}
        />
      )}
    </div>
  );
}
