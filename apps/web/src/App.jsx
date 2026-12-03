import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import StoreLayout from "./store/StoreLayout.jsx";
import CollectionPage from "./store/Collection.jsx";

/* Admin is loaded only when visiting /admin (not shipped to shoppers) */
const Admin = lazy(() => import("./admin/Admin.jsx"));

export default function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<CollectionPage />} />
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
