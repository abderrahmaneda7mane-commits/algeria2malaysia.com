import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalizePhone } from "./_lib/leadMerge.js";
import { DOC_BUCKET, DOC_MIME, MAX_DOC_BYTES, docPath, isDocKind } from "./_lib/docs.js";

/**
 * POST /api/student-upload  { phone, kind, name, type, size }
 *   → { path, token }  a one-time signed upload slot in the private bucket.
 *
 * The browser then sends the file straight to Supabase Storage with that token
 * (files never pass through Vercel, whose request limit is 4.5 MB).
 * Only PDF / JPG / PNG / WEBP / HEIC up to 10 MB; the path is always inside the phone's folder.
 */

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  const body = (typeof req.body === "string" ? safeJson(req.body) : req.body) as Record<string, unknown> | null;
  if (!body) return res.status(400).json({ ok: false });

  const phone = normalizePhone(String(body.phone ?? ""));
  const kind = body.kind;
  const type = String(body.type ?? "").toLowerCase();
  const size = Number(body.size ?? 0);
  const name = String(body.name ?? "file").slice(0, 120);

  if (phone.length < 9 || phone.length > 15) return res.status(400).json({ ok: false, error: "phone" });
  if (!isDocKind(kind)) return res.status(400).json({ ok: false, error: "kind" });
  const ext = DOC_MIME[type];
  if (!ext) return res.status(400).json({ ok: false, error: "type" });
  if (!(size > 0 && size <= MAX_DOC_BYTES)) return res.status(400).json({ ok: false, error: "size" });

  const db = admin();
  if (!db) return res.status(500).json({ ok: false });

  try {
    await ensureBucket(db);
    const path = docPath(phone, kind, name, ext);
    const { data, error } = await db.storage.from(DOC_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("no upload url");
    return res.status(200).json({ ok: true, path: data.path, token: data.token });
  } catch (err) {
    console.error("student-upload: failed", err);
    return res.status(500).json({ ok: false });
  }
}

let bucketReady = false;
async function ensureBucket(db: SupabaseClient) {
  if (bucketReady) return;
  const { data } = await db.storage.getBucket(DOC_BUCKET);
  if (!data) {
    const { error } = await db.storage.createBucket(DOC_BUCKET, {
      public: false,
      fileSizeLimit: MAX_DOC_BYTES,
      allowedMimeTypes: Object.keys(DOC_MIME),
    });
    if (error && !/already exists/i.test(error.message)) throw error;
  }
  bucketReady = true;
}

function admin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}
