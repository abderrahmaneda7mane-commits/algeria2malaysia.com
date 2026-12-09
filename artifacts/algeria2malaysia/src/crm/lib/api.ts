import type { PortalData } from "../components/PartnerAnalytics";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type {
  Activity, ActivityKind, Commission, CommissionRule, Lead, LeadInput, Partner, PartnerInput,
} from "./types";
import { normalizePhone } from "./phone";

function db() {
  if (!supabase) throw new Error("Supabase غير مضبوط (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).");
  return supabase;
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

/* ── Auth ─────────────────────────────────────────────── */

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, loading };
}

export function useIsMember(enabled: boolean) {
  return useQuery({
    queryKey: ["crm-member"],
    enabled,
    queryFn: async () => {
      const { data, error } = await db().rpc("is_crm_member");
      fail(error);
      return data === true;
    },
  });
}

export async function signIn(email: string, password: string) {
  const { error } = await db().auth.signInWithPassword({ email, password });
  fail(error);
}

export async function signOut() {
  await db().auth.signOut();
}

/* ── Leads ────────────────────────────────────────────── */

export function useLeads() {
  return useQuery({
    queryKey: ["leads"],
    queryFn: async () => {
      const { data, error } = await db()
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000);
      fail(error);
      return (data ?? []) as Lead[];
    },
  });
}

export function useLead(id: string) {
  return useQuery({
    queryKey: ["lead", id],
    queryFn: async () => {
      const { data, error } = await db().from("leads").select("*").eq("id", id).maybeSingle();
      fail(error);
      return data as Lead | null;
    },
  });
}

function clean(input: LeadInput): LeadInput {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    out[k] = typeof v === "string" ? (v.trim() === "" ? null : v.trim()) : v;
  }
  if ("phone" in out) out.phone = out.phone ? normalizePhone(out.phone as string) || null : null;
  return out as LeadInput;
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LeadInput) => {
      const { data, error } = await db().from("leads").insert(clean(input)).select("*").single();
      fail(error);
      return data as Lead;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["commissions"] });
    },
  });
}

export function useUpdateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: LeadInput }) => {
      const { data, error } = await db().from("leads").update(clean(patch)).eq("id", id).select("*").single();
      fail(error);
      return data as Lead;
    },
    onMutate: async ({ id, patch }) => {
      // Optimistic update so the pipeline feels instant
      await qc.cancelQueries({ queryKey: ["leads"] });
      const prev = qc.getQueryData<Lead[]>(["leads"]);
      if (prev) qc.setQueryData<Lead[]>(["leads"], prev.map((l) => (l.id === id ? { ...l, ...patch } as Lead : l)));
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx?.prev) qc.setQueryData(["leads"], ctx.prev); },
    onSettled: (_d, _e, { id }) => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["commissions"] });
      qc.invalidateQueries({ queryKey: ["lead", id] });
      qc.invalidateQueries({ queryKey: ["activities", id] });
    },
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db().from("leads").delete().eq("id", id);
      fail(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });
}

/** Find an existing lead with the same phone, to warn before creating a duplicate. */
export async function findLeadByPhone(phone: string): Promise<Lead | null> {
  const d = normalizePhone(phone);
  if (d.length < 8) return null;
  const { data, error } = await db().from("leads").select("*").eq("phone", d).limit(1).maybeSingle();
  fail(error);
  return data as Lead | null;
}

/* ── Activities ───────────────────────────────────────── */

export function useActivities(leadId: string) {
  return useQuery({
    queryKey: ["activities", leadId],
    queryFn: async () => {
      const { data, error } = await db()
        .from("lead_activities")
        .select("*")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false });
      fail(error);
      return (data ?? []) as Activity[];
    },
  });
}

export function useAddActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ leadId, kind, body }: { leadId: string; kind: ActivityKind; body: string }) => {
      const { error } = await db().from("lead_activities").insert({ lead_id: leadId, kind, body });
      fail(error);
    },
    onSuccess: (_d, { leadId }) => qc.invalidateQueries({ queryKey: ["activities", leadId] }),
  });
}

/* ── Partners ─────────────────────────────────────────── */

export function usePartners() {
  return useQuery({
    queryKey: ["partners"],
    queryFn: async () => {
      const { data, error } = await db().from("partners").select("*").order("created_at", { ascending: false });
      fail(error);
      return (data ?? []) as Partner[];
    },
  });
}

function cleanPartner(input: PartnerInput): PartnerInput {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    out[k] = typeof v === "string" ? (v.trim() === "" ? null : v.trim()) : v;
  }
  if (typeof out.code === "string") out.code = normalizeCode(out.code);
  if ("phone" in out) out.phone = out.phone ? normalizePhone(out.phone as string) || null : null;
  return out as PartnerInput;
}

export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
}

export function useSavePartner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: PartnerInput }) => {
      const body = cleanPartner(input);
      const q = id
        ? db().from("partners").update(body).eq("id", id).select("*").single()
        : db().from("partners").insert(body).select("*").single();
      const { data, error } = await q;
      if (error?.code === "23505") throw new Error("هذا الكود مستعمل من قبل، اختار كود آخر.");
      if (error?.code === "23514") throw new Error("الكود لازم يكون من 2 إلى 24 حرف لاتيني أو رقم (بدون فراغات).");
      fail(error);
      return data as Partner;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partners"] }),
  });
}

export function useRegeneratePortalToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      const { error } = await db().from("partners").update({ portal_token: token }).eq("id", id);
      fail(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partners"] }),
  });
}

/* ── Commissions ──────────────────────────────────────── */

export interface ClickStats { partner_id: string; clicks: number; people: number; last7: number }

/** Link clicks per partner (WhatsApp link opens) */
export function usePartnerClickStats() {
  return useQuery({
    queryKey: ["partner_click_stats"],
    queryFn: async () => {
      const { data, error } = await db().rpc("partner_click_stats");
      fail(error);
      return new Map(((data ?? []) as ClickStats[]).map((r) => [r.partner_id, r]));
    },
    refetchInterval: 60_000,
  });
}

/** Same data the partner sees on their own page */
export function usePartnerPortalData(token: string | undefined) {
  return useQuery({
    queryKey: ["partner_portal", token],
    enabled: !!token,
    queryFn: async () => {
      const { data, error } = await db().rpc("partner_portal", { p_token: token });
      fail(error);
      return data as PortalData | null;
    },
    refetchInterval: 60_000,
  });
}

export function useCommissions() {
  return useQuery({
    queryKey: ["commissions"],
    queryFn: async () => {
      const { data, error } = await db().from("commissions").select("*").order("created_at", { ascending: false });
      fail(error);
      return (data ?? []) as Commission[];
    },
  });
}

export function useUpdateCommission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Commission> }) => {
      const { error } = await db().from("commissions").update(patch).eq("id", id);
      fail(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["commissions"] }),
  });
}

export function useCommissionRules() {
  return useQuery({
    queryKey: ["commission-rules"],
    queryFn: async () => {
      const { data, error } = await db()
        .from("commission_rules")
        .select("*")
        .order("program_type", { ascending: false })
        .order("min_months", { ascending: true });
      fail(error);
      return (data ?? []) as CommissionRule[];
    },
  });
}

export function useUpdateRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, amount_eur }: { id: string; amount_eur: number }) => {
      const { error } = await db().from("commission_rules").update({ amount_eur }).eq("id", id);
      fail(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["commission-rules"] }),
  });
}

/* ── Realtime: refresh when any lead changes (e.g. a new website form) ── */

export function useLeadsRealtime(enabled: boolean, onInsert?: (lead: Lead) => void) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled || !supabase) return;
    const client = supabase;
    const channel = client
      .channel("crm-leads")
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, (payload) => {
        qc.invalidateQueries({ queryKey: ["leads"] });
        if (payload.eventType === "INSERT" && onInsert) onInsert(payload.new as Lead);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "commissions" }, () => {
        qc.invalidateQueries({ queryKey: ["commissions"] });
      })
      .subscribe();
    return () => { client.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, qc]);
}
