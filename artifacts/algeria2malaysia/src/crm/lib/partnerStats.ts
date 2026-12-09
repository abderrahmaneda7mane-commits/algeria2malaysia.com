import type { Commission, Lead } from "./types";

export interface PartnerStats {
  leads: number;
  a: number;
  enrolled: number;       // reached deposit or later
  pendingEur: number;
  earnedEur: number;      // owed now
  paidEur: number;
}

export function partnerStats(partnerId: string, leads: Lead[], commissions: Commission[]): PartnerStats {
  const mine = leads.filter((l) => l.partner_id === partnerId);
  const coms = commissions.filter((c) => c.partner_id === partnerId);
  const sum = (status: Commission["status"]) =>
    coms.filter((c) => c.status === status).reduce((s, c) => s + Number(c.amount_eur ?? 0), 0);
  return {
    leads: mine.length,
    a: mine.filter((l) => l.grade === "A").length,
    enrolled: mine.filter((l) => ["deposit", "visa", "arrived"].includes(l.stage)).length,
    pendingEur: sum("pending"),
    earnedEur: sum("earned"),
    paidEur: sum("paid"),
  };
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
