import { useCallback, useEffect, useRef, useState } from "react";

/* Lock page scroll while an overlay is open (supports stacked overlays) */
let locks = 0;
export function useBodyLock(active) {
  useEffect(() => {
    if (!active) return;
    locks += 1;
    document.body.classList.add("overflow-hidden");
    return () => {
      locks = Math.max(0, locks - 1);
      if (locks === 0) document.body.classList.remove("overflow-hidden");
    };
  }, [active]);
}

/* Run handler on Escape key */
export function useEscape(handler, active = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    const onKey = (e) => e.key === "Escape" && ref.current(e);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active]);
}

/* Run handler when clicking outside the element */
export function useOutsideClick(handler, active = true) {
  const elRef = useRef(null);
  const fn = useRef(handler);
  fn.current = handler;
  useEffect(() => {
    if (!active) return;
    const onClick = (e) => {
      if (elRef.current && !elRef.current.contains(e.target)) fn.current(e);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [active]);
  return elRef;
}

/* Scroll-reveal: returns a ref callback that adds .is-visible when in view */
let observer = null;
function getObserver() {
  if (observer || typeof IntersectionObserver === "undefined") return observer;
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          observer.unobserve(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
  );
  return observer;
}
export function useReveal() {
  return useCallback((el) => {
    if (!el) return;
    const o = getObserver();
    if (o) o.observe(el);
    else el.classList.add("is-visible");
  }, []);
}

/* Debounced value */
export function useDebounced(value, delay = 500) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
