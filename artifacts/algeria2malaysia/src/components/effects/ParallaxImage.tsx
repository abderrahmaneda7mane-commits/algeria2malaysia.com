import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/** Picture that opens like a window and drifts slower than the page. */
export default function ParallaxImage({ src, alt, className = "", width, height, position = "center", drift = 9 }: {
  src: string; alt: string; className?: string; width: number; height: number; position?: string; drift?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${drift}%`, `${drift}%`]);
  const clipPath = useTransform(scrollYProgress, [0, 0.32], ["inset(18% 14% 18% 14% round 28px)", "inset(0% 0% 0% 0% round 28px)"]);
  return (
    <motion.div ref={ref} className={`overflow-hidden ${className}`} style={still ? { borderRadius: 28 } : { clipPath }}>
      <motion.img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async"
        className="w-full h-full object-cover" style={still ? { objectPosition: position } : { y, scale: 1.02 + drift / 50, objectPosition: position }} />
    </motion.div>
  );
}
