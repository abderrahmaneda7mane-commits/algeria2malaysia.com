import { useReveal } from "@/hooks/useReveal";

/** Heading whose words rise one after the other when it enters the screen (words, not letters: Arabic must stay joined). */
export default function TextReveal({ text, as: Tag = "h2", className = "", id }: {
  text: string; as?: "h1" | "h2" | "p"; className?: string; id?: string;
}) {
  const reveal = useReveal(0.3);
  return (
    <Tag ref={reveal as React.Ref<never>} id={id} className={`text-reveal ${className}`}>
      {text.split(" ").map((w, i) => (
        <span key={i}><span className="tr-word"><span style={{ transitionDelay: `${i * 55}ms` }}>{w}</span></span>{" "}</span>
      ))}
    </Tag>
  );
}
