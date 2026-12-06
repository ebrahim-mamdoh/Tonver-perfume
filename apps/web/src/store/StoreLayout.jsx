import { useState } from "react";
import { Outlet } from "react-router-dom";
import { LangProvider, useLang } from "./LangContext";
import { StoreProvider, useStore } from "./StoreContext";
import Header, { AnnouncementBar } from "./Header";
import Footer from "./Footer";
import Seo from "./Seo";
import { CartDrawer, MenuDrawer, SearchModal } from "./Overlays";
/* Self-hosted fonts (no render-blocking request to Google Fonts) */
import "@fontsource/assistant/latin-400.css";
import "@fontsource/assistant/latin-700.css";
import "@fontsource/cairo/arabic-400.css";
import "@fontsource/cairo/arabic-700.css";
import "../styles/store.css";

function Shell() {
  const { t } = useLang();
  const { cartOpen } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="store-root">
      <Seo />
      <a className="skip-to-content" href="#MainContent">{t("skip")}</a>
      <AnnouncementBar />
      <Header onSearch={() => setSearchOpen(true)} onMenu={() => setMenuOpen(true)} />
      <main id="MainContent" className="content-for-layout">
        <Outlet />
      </main>
      <Footer />
      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}
      {menuOpen && <MenuDrawer onClose={() => setMenuOpen(false)} />}
      {cartOpen && <CartDrawer />}
    </div>
  );
}

export default function StoreLayout() {
  return (
    <LangProvider>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </LangProvider>
  );
}
