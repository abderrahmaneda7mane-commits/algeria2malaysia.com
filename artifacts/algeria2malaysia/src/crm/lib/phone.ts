/** Normalise a phone number to international digits (no +). Algerian local 0XXXXXXXXX → 213XXXXXXXXX. */
export function normalizePhone(raw: string | null | undefined): string {
  let d = (raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (/^0[5-7]\d{8}$/.test(d)) d = "213" + d.slice(1);
  return d.slice(0, 20);
}

export function waLink(phone: string | null | undefined, text?: string): string | null {
  const d = normalizePhone(phone);
  if (d.length < 8) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function formatPhone(phone: string | null | undefined): string {
  const d = normalizePhone(phone);
  if (!d) return "—";
  if (d.startsWith("213") && d.length === 12) {
    return `+213 ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  }
  return `+${d}`;
}
