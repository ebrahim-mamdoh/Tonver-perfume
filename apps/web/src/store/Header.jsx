import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLang } from "./LangContext";
import { useStore } from "./StoreContext";
import { useOutsideClick } from "../lib/hooks";
import { NAV } from "./nav";
import { STORE } from "../config";
import { Caret, IconAccount, IconCart, IconMenu, IconSearch } from "./Icons";

export function AnnouncementBar() {
  const { lang } = useLang();
  const { content } = useStore();
  const text = content.announcement[lang] || content.announcement.en;
  if (!text) return null;
  return (
    <div className="utility-bar">
      <div className="page-width">
        <p className="announcement-bar__message" key={text}>
          {text}
        </p>
      </div>
    </div>
  );
}

function MenuLink({ item, className, onClick }) {
  const { t } = useLang();
  const { pathname } = useLocation();
  const active = item.to && pathname === item.to;
  const cls = `${className}${active ? " is-active" : ""}`;
  return item.to ? (
    <Link to={item.to} className={cls} onClick={onClick}>
      {t(item.key)}
    </Link>
  ) : (
    <a href={item.href} className={cls} onClick={onClick}>
      {t(item.key)}
    </a>
  );
}

function Dropdown({ item }) {
  const { t } = useLang();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick(() => setOpen(false), open);
  const active = item.children.some((c) => c.to === pathname);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <li ref={ref} className={`has-dropdown${open ? " is-open" : ""}`}>
      <button
        className={`header__menu-item${active ? " is-active" : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{t(item.key)}</span>
        <Caret />
      </button>
      <ul className="header__submenu">
        {item.children.map((c) => (
          <li key={c.key}>
            <MenuLink item={c} className="header__menu-item" />
          </li>
        ))}
      </ul>
    </li>
  );
}

function LangSwitch() {
  const { t, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick(() => setOpen(false), open);
  const choose = (l) => (e) => {
    e.preventDefault();
    setLang(l);
    setOpen(false);
  };
  return (
    <div ref={ref} className={`lang-switch${open ? " is-open" : ""}`}>
      <button className="lang-switch__btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{t("langName")}</span>
        <Caret />
      </button>
      <ul className="lang-switch__list">
        <li><a href="#" onClick={choose("en")}>English</a></li>
        <li><a href="#" onClick={choose("ar")}>العربية</a></li>
      </ul>
    </div>
  );
}

export default function Header({ onSearch, onMenu }) {
  const { t } = useLang();
  const { count, openCart } = useStore();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={`header-wrapper${scrolled ? " is-scrolled" : ""}`}>
      <header className="header page-width">
        <button className="header__icon header__icon--menu" aria-label="Menu" onClick={onMenu}>
          <IconMenu />
        </button>

        <Link to="/" className="header__heading-link" aria-label="Home">
          <img src="/assets/logo-240.webp" alt={STORE.name} className="header__heading-logo" width="240" height="183" fetchPriority="high" />
        </Link>

        <nav className="header__inline-menu" aria-label="Main">
          <ul className="list-menu">
            {NAV.map((item) =>
              item.children ? (
                <Dropdown key={item.key} item={item} />
              ) : (
                <li key={item.key}>
                  <MenuLink item={item} className="header__menu-item" />
                </li>
              )
            )}
          </ul>
        </nav>

        <div className="header__icons">
          <LangSwitch />
          <button className="header__icon" aria-label={t("search")} onClick={onSearch}>
            <IconSearch />
          </button>
          <a href="#" className="header__icon header__icon--account" aria-label={t("login")}>
            <IconAccount />
          </a>
          <button className="header__icon header__icon--cart" aria-label="Cart" onClick={openCart}>
            <IconCart />
            {count > 0 && (
              <span className="cart-count-bubble pop" key={count}>
                {count < 100 ? count : "99+"}
              </span>
            )}
          </button>
        </div>
      </header>
    </div>
  );
}
