import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import StoreLayout from "./store/StoreLayout.jsx";
import { endFirstLoad } from "./lib/hooks";
import CollectionPage from "./store/Collection.jsx";
import Home from "./store/Home.jsx";
import ProductPage from "./store/ProductPage.jsx";
import InfoPage from "./store/InfoPage.jsx";

/* Admin is loaded only when visiting /admin (not shipped to shoppers) */
const Admin = lazy(() => import("./admin/Admin.jsx"));

/* Open every new page at the top. Back/forward (POP) keeps the browser's own
   scroll position, and a #hash link scrolls to its target instead. */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  useLayoutEffect(() => {
    if (navType === "POP") return;
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) return el.scrollIntoView();
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash, navType]);
  return null;
}

export default function App() {
  /* Runs after every child effect of the first render: static HTML is now live */
  useEffect(() => {
    window.__TONVER_HYDRATING__ = false;
    endFirstLoad();
  }, []);

  return (
    <>
    <ScrollToTop />
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="products/:id" element={<ProductPage />} />
        <Route path="pages/:handle" element={<InfoPage />} />
        <Route path="collections/:handle" element={<CollectionPage />} />
      </Route>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={null}>
            <Admin />
          </Suspense>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
