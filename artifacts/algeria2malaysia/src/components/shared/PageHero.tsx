import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { navigate, PAGE_TO_URL, type Page } from "@/hooks/useNavigate";

/** Header of the inner pages: night sky, route line, title. */
export default function PageHero({ title, lead, back = "home", backLabel = "الرئيسية", media, children, tone = "green" }: {
  title: ReactNode; lead?: ReactNode; back?: Page; backLabel?: string; media?: ReactNode; children?: ReactNode; tone?: "green" | "navy";
}) {
  return (
    <header className={`page-hero page-hero-${tone}`} dir="rtl">
      <svg className="page-hero-route" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-20 300 C 260 40, 820 10, 1220 210" pathLength={1} />
      </svg>
      <div className="wrap relative">
        <a href={PAGE_TO_URL[back]} onClick={(e) => { e.preventDefault(); navigate(back); }} className="back-link">
          <ArrowRight size={16} />{backLabel}
        </a>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
          {media}
          <div className="min-w-0">
            <h1 className="hero-title">{title}</h1>
            {lead && <p className="hero-lead">{lead}</p>}
          </div>
        </div>
        {children && <div className="mt-7">{children}</div>}
      </div>
    </header>
  );
}
