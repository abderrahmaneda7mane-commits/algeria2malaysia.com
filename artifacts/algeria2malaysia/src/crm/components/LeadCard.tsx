import { Link } from "wouter";
import { CalendarClock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { waLink } from "../lib/phone";
import type { Lead } from "../lib/types";
import { VIDEO_LABEL } from "../lib/types";
import { Chip, GradeBadge, displayName, timeAgo, todayISO } from "./ui";

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("fill-current", className)} aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41z" />
    </svg>
  );
}

export function FollowUp({ date }: { date: string | null }) {
  if (!date) return null;
  const today = todayISO();
  const tone = date < today ? "text-red-700 bg-red-50" : date === today ? "text-gold-800 bg-gold-50" : "text-neutral-600 bg-neutral-100";
  const label = date < today ? "متأخر" : date === today ? "اليوم" : date;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold", tone)}>
      <CalendarClock className="size-3" /> {label}
    </span>
  );
}

export default function LeadCard({ lead, draggable }: { lead: Lead; draggable?: boolean }) {
  const wa = waLink(lead.phone);
  return (
    <div
      draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData("text/lead-id", lead.id); e.dataTransfer.effectAllowed = "move"; }}
      className="group rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start gap-2">
        <Link href={`/leads/${lead.id}`} className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-neutral-900">{displayName(lead)}</div>
          <div className="mt-0.5 truncate text-xs text-neutral-500">{lead.program || "تخصص غير محدد"}</div>
        </Link>
        <GradeBadge grade={lead.grade} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {lead.ad_video && <Chip>{VIDEO_LABEL[lead.ad_video]}</Chip>}
        {lead.wilaya && <Chip><MapPin className="me-0.5 size-3" />{lead.wilaya}</Chip>}
        <FollowUp date={lead.next_follow_up} />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[11px] text-neutral-400">{timeAgo(lead.created_at)}</span>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-md p-1 text-[#1ebe5a] hover:bg-green-50" aria-label="واتساب">
            <WhatsAppIcon className="size-4" />
          </a>
        )}
      </div>
    </div>
  );
}
