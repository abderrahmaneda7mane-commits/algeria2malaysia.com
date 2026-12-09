import { supabase } from "@/lib/supabase";
import { getReferralCode } from "@/lib/referral";

/**
 * Sends a website form to the team CRM (Supabase RPC `submit_website_lead`).
 * Never throws and never blocks the form: if the CRM is down the visitor still
 * gets the normal email / WhatsApp flow.
 */
export function sendLeadToCrm(lead: {
  source: "website_consultation" | "website_apply";
  full_name?: string;
  phone?: string;
  email?: string;
  program?: string;
  university?: string;
  details?: Record<string, string>;
}): void {
  if (!supabase) return;
  supabase
    .rpc("submit_website_lead", { payload: { ...lead, ref: getReferralCode() } })
    .then(({ error }) => {
      if (error) console.warn("CRM lead not saved:", error.message);
    }, (err: unknown) => console.warn("CRM lead not saved:", err));
}
