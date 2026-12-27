import type { Page } from "@/hooks/useNavigate";
import { rm, universityByPage } from "@/data/universities";

/** The agency's WhatsApp number: every link on the public site uses this one. */
export const WHATSAPP_NUMBER = "601112200603";

export const waLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export interface Enquiry {
  university?: string;
  course?: string;
  package?: string;
  /** in RM, exactly as shown on the page */
  price?: number | null;
  priceNote?: string;
}

/** Ready-to-send message with what the student picked. They only press "send". */
export function enquiryMessage(e: Enquiry = {}): string {
  const lines = [
    e.package && `📘 الباقة: ${e.package}`,
    e.university && `🎓 الجامعة: ${e.university}`,
    e.course && `📚 التخصص: ${e.course}`,
    e.price ? `💰 السعر في الموقع: ${rm(e.price)}${e.priceNote ? ` (${e.priceNote})` : ""}` : null,
  ].filter(Boolean);
  if (!lines.length) return "السلام عليكم، أريد الاستفسار عن الدراسة في ماليزيا 2027.";
  const ask = e.price ? "أريد معرفة شروط القبول وخطوات التسجيل." : "أريد معرفة السعر وشروط القبول وخطوات التسجيل.";
  return ["السلام عليكم، مهتم بـ:", ...lines, "", ask].join("\n");
}

export const enquiryLink = (e: Enquiry = {}) => waLink(enquiryMessage(e));

/** What the floating button sends, depending on the page the visitor is reading. */
export function pageEnquiry(page: Page): Enquiry {
  const uni = universityByPage(page);
  if (uni) return { university: uni.nameFull === uni.name ? uni.name : `${uni.name} — ${uni.nameFull}` };
  if (page === "cambright-institute" || page === "institutes") return { package: "كورس إنجليزية في Cambright" };
  return {};
}
