import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { navigate, PAGE_TO_URL, type Page } from "@/hooks/useNavigate";

/** Green header of the registration page, same look as the other inner pages. */
export default function PageHero({ title, lead, back = "home", backLabel = "الصفحة الرئيسية" }: {
  title: ReactNode; lead?: ReactNode; back?: Page; backLabel?: string;
}) {
  return (
    <header className="page-hero" dir="rtl">
      <div className="wrap relative">
        <a href={PAGE_TO_URL[back]} onClick={(e) => { e.preventDefault(); navigate(back); }} className="back-link">
          <ArrowRight size={16} />{backLabel}
        </a>
        <h1 className="hero-title">{title}</h1>
        {lead && <p className="hero-lead">{lead}</p>}
      </div>
    </header>
  );
}
