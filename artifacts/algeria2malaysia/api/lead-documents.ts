import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import { normalizePhone } from "./_lib/leadMerge.js";
import { DOC_BUCKET, parseDocName } from "./_lib/docs.js";

/**
 * GET /api/lead-documents?phone=213555123456   (Authorization: Bearer <CRM session token>)
 *   → { docs: [{ kind, name, size, at, url }] }  links valid 1 hour.
 *
 * Team only: the token must belong to a signed-in user listed in crm_members.
 */

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return res.status(405).json({ ok: false });

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(500).json({ ok: false });
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const jwt = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return res.status(401).json({ ok: false });
  const { data: userData } = await db.auth.getUser(jwt);
  const email = userData?.user?.email;
  if (!email) return res.status(401).json({ ok: false });
  const { data: member } = await db.from("crm_members").select("email").ilike("email", email).maybeSingle();
  if (!member) return res.status(403).json({ ok: false });

  const phone = normalizePhone(String(req.query.phone ?? ""));
  if (phone.length < 8) return res.status(400).json({ ok: false });

  const { data: files, error } = await db.storage.from(DOC_BUCKET).list(phone, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error) {
    // Bucket not created yet = nobody uploaded anything yet
    if (/not found/i.test(error.message)) return res.status(200).json({ ok: true, docs: [] });
    console.error("lead-documents: list failed", error);
    return res.status(500).json({ ok: false });
  }

  const real = (files ?? []).filter((f) => f.id && f.name !== ".emptyFolderPlaceholder");
  if (!real.length) return res.status(200).json({ ok: true, docs: [] });

  const paths = real.map((f) => `${phone}/${f.name}`);
  const { data: signed } = await db.storage.from(DOC_BUCKET).createSignedUrls(paths, 3600);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  const docs = real.map((f) => {
    const p = parseDocName(f.name);
    return {
      kind: p.kind,
      name: p.name,
      at: p.at ?? (f.created_at ? Date.parse(f.created_at) : null),
      size: (f.metadata as { size?: number } | null)?.size ?? null,
      url: urlOf.get(`${phone}/${f.name}`) ?? null,
    };
  });
  return res.status(200).json({ ok: true, docs });
}
