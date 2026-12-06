import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DB } from "../lib/data";
import { mergeContent } from "../lib/siteContent";
import { deferBrowserState, getInitial } from "../lib/initialData";

const StoreContext = createContext(null);

const readCart = () => {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
};

export function StoreProvider({ children }) {
  const initial = getInitial();

  /* Products (prerendered pages start with the catalogue baked in) */
  const [products, setProducts] = useState(() => initial?.products || []);
  const [status, setStatus] = useState(() => (initial?.products ? "ready" : "loading")); // loading | ready | error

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
        if (alive && !initial?.products) setStatus("error"); // keep showing baked-in products if offline
      });
    return () => {
      alive = false;
    };
  }, []);

  /* Site content (banners, announcement, social links, pages) */
  const [content, setContent] = useState(() => mergeContent(initial?.content || null));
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
  const [cart, setCart] = useState(() => (deferBrowserState() ? [] : readCart()));
  const [cartOpen, setCartOpen] = useState(false);
  const cartLoaded = useRef(!deferBrowserState());

  useEffect(() => {
    if (!cartLoaded.current) {
      // hydrating static HTML: load the saved cart now, without overwriting it
      cartLoaded.current = true;
      setCart(readCart());
      return;
    }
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
