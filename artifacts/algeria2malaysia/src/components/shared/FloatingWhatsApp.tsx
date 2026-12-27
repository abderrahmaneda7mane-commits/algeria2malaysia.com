import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { navigate, PAGE_TO_URL, type Page } from "@/hooks/useNavigate";
import { enquiryLink, pageEnquiry } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./WhatsApp";

/** Always-reachable WhatsApp: bottom bar on phones, round button on larger screens. */
export default function FloatingWhatsApp({ page }: { page: Page }) {
  const [shown, setShown] = useState(false);

  // On the home page the hero already has the button: wait for the first scroll.
  useEffect(() => {
    if (page !== "home") { setShown(true); return; }
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [page]);

  const enquiry = pageEnquiry(page);
  const subject = enquiry.university?.split(" — ")[0] ?? (enquiry.package ? "Cambright" : null);
  const href = enquiryLink(enquiry);

  return (
    <div className="wa-dock" data-shown={shown} dir="rtl">
      <a href={href} target="_blank" rel="noopener noreferrer" className="wa-dock-main" tabIndex={shown ? 0 : -1}
        aria-label={subject ? `اسأل عن ${subject} عبر واتساب` : "تواصل معنا عبر واتساب"}>
        <WhatsAppIcon size={24} />
        <span>{subject ? <>اسأل عن <bdi>{subject}</bdi></> : "اسألنا على واتساب"}</span>
      </a>
      {page !== "search" && (
        <a href={PAGE_TO_URL.search} className="wa-dock-side" tabIndex={shown ? 0 : -1}
          onClick={(e) => { e.preventDefault(); navigate("search"); }}>
          <Search size={18} /><span>التخصصات</span>
        </a>
      )}
    </div>
  );
}
