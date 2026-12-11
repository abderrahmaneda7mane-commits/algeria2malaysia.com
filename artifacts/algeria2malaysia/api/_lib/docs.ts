/**
 * Customer documents (passport, photo, certificates…) uploaded from /form.
 *
 * Stored in a PRIVATE Supabase Storage bucket, one folder per phone number:
 *   lead-documents/<phone>/<kind>__<timestamp>__<original-name>
 * The folder name is the same phone key the CRM uses, so the documents follow the lead
 * without any extra table. Nobody can read the bucket directly: the CRM asks
 * api/lead-documents.ts, which checks the team login and returns short-lived links.
 */

export const DOC_BUCKET = "lead-documents";
export const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const MAX_DOCS_PER_FORM = 12;

export const DOC_KINDS = ["passport", "photo", "certificates", "transcripts", "ielts", "other"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export const DOC_LABEL: Record<DocKind, string> = {
  passport: "جواز السفر",
  photo: "صورة بخلفية بيضاء",
  certificates: "الشهادات",
  transcripts: "كشف النقاط",
  ielts: "شهادة IELTS",
  other: "وثيقة أخرى",
};

export const DOC_MIME: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

export function isDocKind(k: unknown): k is DocKind {
  return typeof k === "string" && (DOC_KINDS as readonly string[]).includes(k);
}

/** Keep letters (any script), digits, dot, dash: safe as a storage key. */
export function safeName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "").normalize("NFKC").replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/-+/g, "-");
  return base.slice(0, 40).replace(/^-|-$/g, "") || "file";
}

export function docPath(phone: string, kind: DocKind, name: string, ext: string, now = Date.now()): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${phone}/${kind}__${now}-${rand}__${safeName(name)}.${ext}`;
}

/** "passport__1765...-ab12c__scan.pdf" → { kind: "passport", at: 1765..., name: "scan.pdf" } */
export function parseDocName(file: string): { kind: DocKind; at: number | null; name: string } {
  const [k, stamp, ...rest] = file.split("__");
  const kind = isDocKind(k) ? k : "other";
  const at = stamp ? Number(stamp.split("-")[0]) || null : null;
  return { kind, at, name: rest.join("__") || file };
}
