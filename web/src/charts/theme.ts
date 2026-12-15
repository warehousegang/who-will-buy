import { useEffect, useRef, useState } from "react";

export const C = {
  cyan: "var(--cyan, #3ee0d0)",
  violet: "var(--violet, #8b7cf6)",
  pink: "var(--pink, #ff5fa2)",
  grey: "var(--grey, #8a93a6)",
  line: "var(--line, #243049)",
  muted: "var(--muted, #8a93a6)",
  subtle: "var(--subtle, #4a5570)",
  text: "var(--text, #e6e9f2)",
};

/** Series colors, used in this order when a series has no color of its own. */
export const CYCLE = [C.cyan, C.violet, C.pink, C.grey];

export const MONO = "var(--mono, 'JetBrains Mono', ui-monospace, monospace)";

/**
 * True once the element has scrolled into view. Without IntersectionObserver, or when the
 * reader prefers reduced motion, it is true at once, so the final state shows with no animation.
 */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const reduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = typeof IntersectionObserver !== "undefined";
  const animate = canObserve && !reduced;
  const [shown, setShown] = useState(!animate);
  useEffect(() => {
    const el = ref.current;
    if (shown || !el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setShown(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  return { ref, shown, animate };
}
