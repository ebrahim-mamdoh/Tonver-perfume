import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DB } from "../lib/data";
import { mergeContent } from "../lib/siteContent";

const StoreContext = createContext(null);

const readCart = () => {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
};

export function StoreProvider({ children }) {
  /* Products */
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  useEffect(() => {
    let alive = true;
    DB.listProducts()
      .then((list) => {
        if (!alive) return;
        setProducts(list);
        setStatus("ready");
      })
      .catch((err) => {
        console.error(err);
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, []);

  /* Site content (banners, announcement, social links, pages) */
  const [content, setContent] = useState(() => mergeContent(null));
  useEffect(() => {
    let alive = true;
    DB.getContent()
      .then((c) => alive && setContent(c))
      .catch((err) => console.error(err));
    return () => {
      alive = false;
    };
  }, []);

  /* Cart */
  const [cart, setCart] = useState(readCart);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = useCallback((id, qty = 1) => {
    setCart((c) =>
      c.some((l) => String(l.id) === String(id))
        ? c.map((l) => (String(l.id) === String(id) ? { ...l, qty: l.qty + qty } : l))
        : [...c, { id, qty }]
    );
  }, []);

  const setQty = useCallback((id, qty) => {
    setCart((c) =>
      qty <= 0 ? c.filter((l) => String(l.id) !== String(id)) : c.map((l) => (String(l.id) === String(id) ? { ...l, qty } : l))
    );
  }, []);

  /* Cart lines joined with product data (drops products that no longer exist) */
  const lines = useMemo(() => {
    if (status !== "ready") return [];
    return cart
      .map((l) => ({ ...l, product: products.find((p) => String(p.id) === String(l.id)) }))
      .filter((l) => l.product);
  }, [cart, products, status]);

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.product.price, 0);

  const value = {
    products,
    status,
    content,
    lines,
    count,
    total,
    addToCart,
    setQty,
    cartOpen,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
