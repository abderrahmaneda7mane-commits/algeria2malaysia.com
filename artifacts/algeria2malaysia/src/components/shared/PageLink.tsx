import type { ReactNode } from "react";
import { navigate, PAGE_TO_URL, type Page, type PageState } from "@/hooks/useNavigate";

/** Real link (can be opened in a new tab, seen by Google) that navigates without reloading. */
export default function PageLink({ to, state, className, children, onClick, ...rest }: {
  to: Page; state?: PageState; className?: string; children: ReactNode; onClick?: () => void; "aria-label"?: string;
}) {
  return (
    <a href={PAGE_TO_URL[to]} className={className} {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onClick?.();
        navigate(to, state);
      }}>
      {children}
    </a>
  );
}
