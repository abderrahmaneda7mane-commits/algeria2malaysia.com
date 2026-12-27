import { useLayoutEffect, useRef } from "react";

/** Fades each page in. */
export default function PageTransition({ children, pageKey }: { children: React.ReactNode; pageKey: string }) {
  const first = useRef(true);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = ref.current;
    if (!el) return;
    el.classList.remove("page-in");
    void el.offsetWidth; // restart the animation
    el.classList.add("page-in");
  }, [pageKey]);

  return <div ref={ref} onAnimationEnd={(e) => { if (e.target === ref.current) ref.current?.classList.remove("page-in"); }}>{children}</div>;
}
