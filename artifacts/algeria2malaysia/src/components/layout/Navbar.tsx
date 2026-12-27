import { useState, useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";
import { subscribeNavForceScrolled, getNavForceScrolled, type Page } from "@/hooks/useNavigate";
import { pageEnquiry } from "@/lib/whatsapp";
import { WhatsAppButton } from "@/components/shared/WhatsApp";
import PageLink from "@/components/shared/PageLink";
import { useCompareList } from "@/lib/compareList";
import { universityByPage } from "@/data/universities";

const NAV_ITEMS: { label: string; page: Page }[] = [
  { label: "الجامعات", page: "universities" },
  { label: "التخصصات", page: "search" },
  { label: "المقارنة", page: "compare" },
  { label: "معهد الإنجليزية", page: "institutes" },
  { label: "المقالات", page: "blog" },
];

function isCurrent(item: Page, page: Page) {
  if (item === page) return true;
  if (item === "universities") return !!universityByPage(page);
  return item === "institutes" && page === "cambright-institute";
}

export default function Navbar({ page }: { page: Page }) {
  const [scrolled, setScrolled] = useState(false);
  const [forceScrolled, setForceScrolled] = useState(getNavForceScrolled);
  const [visible, setVisible] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const picked = useCompareList();
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setVisible(y < lastY.current || y < 80);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => subscribeNavForceScrolled(() => setForceScrolled(getNavForceScrolled())), []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [mobileOpen]);

  const solid = forceScrolled || scrolled;
  const badge = picked.length > 0 && (
    <span className="num inline-grid place-items-center min-w-5 h-5 rounded-full bg-[var(--lime)] text-[#0c2a12] text-xs font-bold">{picked.length}</span>
  );

  return (
    <>
      <nav dir="rtl" aria-label="القائمة الرئيسية"
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${visible || mobileOpen ? "translate-y-0" : "-translate-y-full"} ${
          solid ? "bg-white/95 backdrop-blur-lg shadow-[0_1px_0_#dde7dd]" : "bg-transparent"}`}>
        <div className="wrap flex items-center justify-between h-[4.25rem]">
          <PageLink to="home" className="flex items-center gap-2.5 flex-shrink-0" aria-label="Algeria2Malaysia — الصفحة الرئيسية">
            <img src="/logo-192.webp" alt="" width={42} height={42} className={`w-10 h-10 rounded-full object-cover ring-2 ${solid ? "ring-[#dde7dd]" : "ring-white/50"}`} />
            <span dir="ltr" className={`font-heading font-bold text-base transition-colors ${solid ? "text-[var(--ink)]" : "text-white"}`}>Algeria2Malaysia</span>
          </PageLink>

          <div className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const current = isCurrent(item.page, page);
              return (
                <PageLink key={item.page} to={item.page}
                  className={`relative flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-[.95rem] font-semibold ${
                    solid
                      ? current ? "text-[var(--leaf)] bg-[#eaf4e6]" : "text-[var(--ink)] hover:text-[var(--leaf)]"
                      : current ? "text-white bg-white/15" : "text-white/85 hover:text-white"}`}>
                  {item.label}{item.page === "compare" && badge}
                </PageLink>
              );
            })}
          </div>

          <div className="hidden lg:block">
            <WhatsAppButton size="sm" variant={solid ? "solid" : "ghost"} enquiry={pageEnquiry(page)}>واتساب</WhatsAppButton>
          </div>

          <button onClick={() => setMobileOpen((o) => !o)} aria-expanded={mobileOpen} aria-label={mobileOpen ? "إغلاق القائمة" : "فتح القائمة"}
            className={`lg:hidden w-11 h-11 -ml-2 rounded-full grid place-items-center ${solid ? "text-[var(--ink)]" : "text-white"}`}>
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Phone menu: full screen, big targets */}
      <div dir="rtl" inert={!mobileOpen}
        className={`fixed inset-0 z-[60] lg:hidden bg-[var(--night)] text-white flex flex-col transition-all duration-300 ${mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none -translate-y-3"}`}>
        <div className="wrap w-full flex items-center justify-between h-[4.25rem] flex-shrink-0">
          <span dir="ltr" className="font-heading font-bold">Algeria2Malaysia</span>
          <button onClick={() => setMobileOpen(false)} aria-label="إغلاق القائمة" className="w-11 h-11 -ml-2 rounded-full grid place-items-center"><X size={24} /></button>
        </div>
        <div className="wrap w-full flex-1 overflow-y-auto flex flex-col justify-center gap-1">
          {[{ label: "الرئيسية", page: "home" as Page }, ...NAV_ITEMS].map((item) => (
            <PageLink key={item.page} to={item.page} onClick={() => setMobileOpen(false)}
              className={`font-heading text-2xl font-semibold py-3 flex items-center gap-3 ${isCurrent(item.page, page) ? "text-[var(--lime)]" : "text-white"}`}>
              {item.label}{item.page === "compare" && badge}
            </PageLink>
          ))}
        </div>
        <div className="wrap w-full py-5 grid grid-cols-2 gap-3 flex-shrink-0">
          <PageLink to="apply" className="btn btn-md btn-lime" onClick={() => setMobileOpen(false)}>ابدأ التسجيل</PageLink>
          <WhatsAppButton variant="ghost" enquiry={pageEnquiry(page)}>واتساب</WhatsAppButton>
        </div>
      </div>
    </>
  );
}
