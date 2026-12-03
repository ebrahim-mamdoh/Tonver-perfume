import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import StoreLayout from "./store/StoreLayout.jsx";
import CollectionPage from "./store/Collection.jsx";
import Home from "./store/Home.jsx";
import ProductPage from "./store/ProductPage.jsx";
import InfoPage from "./store/InfoPage.jsx";

/* Admin is loaded only when visiting /admin (not shipped to shoppers) */
const Admin = lazy(() => import("./admin/Admin.jsx"));

export default function App() {
  return (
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
  );
}
