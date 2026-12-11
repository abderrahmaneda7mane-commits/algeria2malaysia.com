import { useQuery } from "@tanstack/react-query";
import { FileText, Image as ImageIcon, RefreshCw, ExternalLink } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { DOC_LABEL, type DocKind } from "../../../api/_lib/docs";
import { Card, shortDateTime } from "./ui";

/**
 * Documents the customer uploaded from /form (passport, photo, certificates…).
 * They live in a private bucket; api/lead-documents.ts checks the team login and returns 1-hour links.
 */

export interface Doc { kind: DocKind; name: string; at: number | null; size: number | null; url: string | null }

export async function fetchDocs(phone: string): Promise<Doc[]> {
  if (!supabase) return [];
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("سجّل الدخول من جديد.");
  const r = await fetch(`/api/lead-documents?phone=${encodeURIComponent(phone)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) throw new Error(r.status === 403 ? "الحساب هذا ما عندوش الحق يشوف الوثائق." : "ما قدرناش نجيبو الوثائق.");
  const j = (await r.json()) as { docs: Doc[] };
  return j.docs ?? [];
}

export default function DocumentsCard({ phone }: { phone: string | null }) {
  const q = useQuery({
    queryKey: ["lead-docs", phone],
    enabled: !!phone,
    queryFn: () => fetchDocs(phone!),
    staleTime: 30 * 60_000, // links are valid 1 hour
  });

  if (!phone) return null;
  const docs = q.data ?? [];

  return (
    <Card>
      <div className="flex items-center gap-2 border-b border-neutral-100 px-4 py-3">
        <FileText className="size-4 text-brand-700" />
        <h2 className="text-sm font-bold">الوثائق</h2>
        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-bold tabular-nums">{docs.length}</span>
        <button
          onClick={() => q.refetch()}
          className="ms-auto rounded-md p-1 text-neutral-500 hover:bg-neutral-100"
          aria-label="تحديث الوثائق"
          title="تحديث"
        >
          <RefreshCw className={`size-4 ${q.isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>
      {q.error ? (
        <p className="px-4 py-6 text-center text-sm text-red-700">{(q.error as Error).message}</p>
      ) : q.isLoading ? (
        <p className="px-4 py-6 text-center text-sm text-neutral-500">جاري التحميل…</p>
      ) : docs.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-neutral-500">ما رفع حتى وثيقة من الاستمارة بعد.</p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {docs.map((d, i) => {
            const isImg = /\.(jpe?g|png|webp|heic|heif)$/i.test(d.name);
            return (
              <li key={`${d.name}-${i}`} className="flex items-center gap-3 px-4 py-2.5">
                {isImg ? <ImageIcon className="size-4 shrink-0 text-neutral-400" /> : <FileText className="size-4 shrink-0 text-neutral-400" />}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{DOC_LABEL[d.kind] ?? d.kind}</div>
                  <div className="truncate text-xs text-neutral-500" dir="auto">
                    {d.name}
                    {d.size ? ` · ${(d.size / 1024 / 1024).toFixed(1)} MB` : ""}
                    {d.at ? ` · ${shortDateTime(new Date(d.at).toISOString())}` : ""}
                  </div>
                </div>
                {d.url && (
                  <a href={d.url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-800 hover:bg-brand-100">
                    فتح <ExternalLink className="size-3" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
