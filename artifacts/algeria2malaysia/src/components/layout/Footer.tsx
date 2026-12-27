import type { Page } from "@/hooks/useNavigate";
import { UNIVERSITIES } from "@/data/universities";
import { WhatsAppButton } from "@/components/shared/WhatsApp";
import PageLink from "@/components/shared/PageLink";

const JOURNEY: { label: string; page: Page }[] = [
  { label: "كل الجامعات", page: "universities" },
  { label: "ابحث عن تخصص", page: "search" },
  { label: "قارن الجامعات", page: "compare" },
  { label: "ابدأ التسجيل", page: "apply" },
];
const MORE: { label: string; page: Page }[] = [
  { label: "كورس الإنجليزية في Cambright", page: "cambright-institute" },
  { label: "معهد الإنجليزية", page: "institutes" },
  { label: "استشارة مجانية", page: "consultation" },
  { label: "مقالات ونصائح", page: "blog" },
];

const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/algeria2malaysia?igsh=MXE2emw2aTc0eWZnbw%3D%3D&utm_source=qr",
    d: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" },
  { label: "TikTok", href: "https://www.tiktok.com/@algeria2malaysiaa?_r=1&_t=ZS-957y69kPwJD",
    d: "M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.27 8.27 0 004.84 1.55V6.79a4.85 4.85 0 01-1.07-.1z" },
  { label: "Facebook", href: "https://www.facebook.com/algeria2malaysia",
    d: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" },
];

const linkCls = "inline-block py-1.5 text-[#b9cdbf] hover:text-white";

export default function Footer() {
  return (
    <footer className="site-footer on-night" dir="rtl">
      <div className="wrap pt-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1.6fr_1fr_1.2fr] pb-12">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <img src="/logo-192.webp" alt="" width={48} height={48} loading="lazy" className="w-12 h-12 rounded-full object-cover" />
              <span dir="ltr" className="font-heading font-bold text-lg">Algeria2Malaysia</span>
            </div>
            <p className="text-[#b9cdbf] leading-relaxed max-w-xs mb-5">نرافق الطالب الجزائري من اختيار الجامعة حتى الوصول إلى ماليزيا.</p>
            <WhatsAppButton size="sm">تواصل عبر واتساب</WhatsAppButton>
            <div className="flex gap-2 mt-5">
              {SOCIAL.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                  className="w-11 h-11 rounded-full border border-white/20 grid place-items-center hover:bg-white hover:text-[var(--night)]">
                  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true"><path d={s.d} /></svg>
                </a>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-3">الدراسة في</h3>
            <ul className="grid grid-cols-2 gap-x-4">
              {UNIVERSITIES.map((u) => <li key={u.id}><PageLink to={u.coursePage} className={linkCls}><bdi>{u.name}</bdi></PageLink></li>)}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold mb-3">رحلتك</h3>
            <ul>{JOURNEY.map((l) => <li key={l.page}><PageLink to={l.page} className={linkCls}>{l.label}</PageLink></li>)}</ul>
          </div>
          <div>
            <h3 className="font-semibold mb-3">روابط مفيدة</h3>
            <ul>{MORE.map((l) => <li key={l.page}><PageLink to={l.page} className={linkCls}>{l.label}</PageLink></li>)}</ul>
          </div>
        </div>
        <div className="border-t border-white/12 py-6 text-sm text-[#9db5a5] flex flex-col sm:flex-row justify-between gap-2">
          <p>© {new Date().getFullYear()} Algeria2Malaysia. جميع الحقوق محفوظة.</p>
          <p dir="ltr" className="text-right sm:text-left">Website created and developed by Abderrahmane Kebaili.</p>
        </div>
      </div>
    </footer>
  );
}
