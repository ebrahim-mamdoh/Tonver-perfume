import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { I18N } from "../lib/i18n";
import { STORE } from "../config";

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => (typeof window === "undefined" ? "en" : localStorage.getItem("lang") || "en"));

  const setLang = useCallback((l) => {
    localStorage.setItem("lang", l);
    setLangState(l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const value = useMemo(() => {
    const dict = I18N[lang] || I18N.en;
    const t = (key, vars = {}) =>
      String(dict[key] ?? I18N.en[key] ?? key).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
    const fmt = (n) =>
      STORE.currency[lang].replace(
        "{p}",
        Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      );
    const pname = (p) => p.name[lang] || p.name.en;
    return { lang, setLang, t, fmt, pname };
  }, [lang, setLang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
