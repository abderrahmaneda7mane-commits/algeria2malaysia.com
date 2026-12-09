import { useMemo, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useLeads, useUpdateLead } from "../lib/api";
import type { AdVideo, Grade, Lead, Stage } from "../lib/types";
import { STAGES, STAGE_LABEL, VIDEO_LABEL } from "../lib/types";
import { ErrorBox, SelectInput, Spinner, optionsOf } from "../components/ui";
import LeadCard from "../components/LeadCard";

const GRADE_ORDER: Record<string, number> = { A: 0, B: 1, C: 2 };

export default function PipelinePage() {
  const { data: leads, isLoading, error } = useLeads();
  const update = useUpdateLead();
  const [grade, setGrade] = useState<Grade | "all">("all");
  const [video, setVideo] = useState<AdVideo | null>(null);
  const [showLost, setShowLost] = useState(false);
  const [over, setOver] = useState<Stage | null>(null);

  const columns = useMemo(() => {
    const list = (leads ?? []).filter(
      (l) => (grade === "all" || l.grade === grade) && (!video || l.ad_video === video),
    );
    const by = new Map<Stage, Lead[]>(STAGES.map((s) => [s.id, []]));
    for (const l of list) by.get(l.stage)?.push(l);
    // Inside each column: A first, then B, C, unclassified; newest first
    for (const arr of by.values()) {
      arr.sort((a, b) =>
        (GRADE_ORDER[a.grade ?? ""] ?? 3) - (GRADE_ORDER[b.grade ?? ""] ?? 3) ||
        (a.created_at < b.created_at ? 1 : -1));
    }
    return by;
  }, [leads, grade, video]);

  function move(id: string, stage: Stage) {
    const lead = leads?.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    update.mutate(
      { id, patch: { stage } },
      {
        onSuccess: () => toast.success(`نُقل إلى «${STAGE_LABEL[stage]}»`),
        onError: (e) => toast.error(e instanceof Error ? e.message : "فشل النقل"),
      },
    );
  }

  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;

  const stages = STAGES.filter((s) => showLost || s.id !== "lost");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-xl font-extrabold">Pipeline</h1>
        <div className="inline-flex rounded-lg bg-white p-1 ring-1 ring-neutral-200" role="group" aria-label="التصنيف">
          {(["all", "A", "B", "C"] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGrade(g)}
              aria-pressed={grade === g}
              className={cn("rounded-md px-3 py-1.5 text-xs font-bold", grade === g ? "bg-brand-700 text-white" : "text-neutral-600 hover:bg-neutral-100")}
            >
              {g === "all" ? "الكل" : g}
            </button>
          ))}
        </div>
        <SelectInput value={video} onChange={setVideo} options={optionsOf(VIDEO_LABEL)} placeholder="كل الفيديوهات" className="w-auto" />
        <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600">
          <input type="checkbox" checked={showLost} onChange={(e) => setShowLost(e.target.checked)} className="accent-brand-700" />
          أظهر «خسرناه»
        </label>
      </div>

      <p className="text-xs text-neutral-500">اسحب البطاقة لعمود آخر باش تبدّل المرحلة، أو بدّلها من صفحة العميل.</p>

      <div className="-mx-4 overflow-x-auto px-4 pb-4">
        <div className="flex gap-3" style={{ minWidth: `${stages.length * 260}px` }}>
          {stages.map((s) => {
            const items = columns.get(s.id) ?? [];
            return (
              <section
                key={s.id}
                aria-label={s.label}
                onDragOver={(e) => { e.preventDefault(); setOver(s.id); }}
                onDragLeave={() => setOver((o) => (o === s.id ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const id = e.dataTransfer.getData("text/lead-id");
                  if (id) move(id, s.id);
                }}
                className={cn(
                  "flex w-64 shrink-0 flex-col rounded-xl bg-neutral-100/70 p-2 transition-colors",
                  over === s.id && "bg-brand-50 ring-2 ring-brand-300",
                )}
              >
                <header className="flex items-center justify-between px-1.5 py-1.5">
                  <h2 className="text-sm font-bold text-neutral-800">{s.label}</h2>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-neutral-600">{items.length}</span>
                </header>
                <div className="flex max-h-[calc(100vh-260px)] min-h-24 flex-col gap-2 overflow-y-auto p-0.5">
                  {items.map((l) => <LeadCard key={l.id} lead={l} draggable />)}
                  {items.length === 0 && <div className="rounded-lg border border-dashed border-neutral-300 py-6 text-center text-xs text-neutral-400">فارغ</div>}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
