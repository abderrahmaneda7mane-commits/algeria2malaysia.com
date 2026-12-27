import { useEffect, useRef, useState, type RefObject } from "react";
import type { FlightHandle } from "./flightScene";

export function canRender3D(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Loads three.js after the first paint, then draws only while the section is on screen. */
export default function FlightCanvas({ section, progress }: { section: RefObject<HTMLElement | null>; progress: RefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let flight: FlightHandle | null = null;
    let dead = false;
    const sync = () => flight?.setProgress(progress.current);
    const seen = new IntersectionObserver(([e]) => flight?.setActive(e.isIntersecting));

    const start = () => {
      import("./flightScene").then(({ createFlight }) => {
        if (dead || !canvas.current || !section.current) return;
        flight = createFlight(canvas.current, () => setReady(true));
        sync();
        seen.observe(section.current);
        window.addEventListener("scroll", sync, { passive: true });
      }).catch((err) => console.warn("3D scene unavailable:", err));
    };
    const idle = "requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 200) as unknown as number;

    return () => {
      dead = true;
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle); else clearTimeout(idle);
      window.removeEventListener("scroll", sync);
      seen.disconnect();
      flight?.dispose();
    };
  }, [section, progress]);

  return <canvas ref={canvas} className="journey-canvas" data-ready={ready} aria-hidden="true" />;
}
