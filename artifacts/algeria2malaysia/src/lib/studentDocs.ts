import { supabase } from "@/lib/supabase";
import { DOC_BUCKET, DOC_MIME, MAX_DOC_BYTES, MAX_DOCS_PER_FORM, type DocKind } from "../../api/_lib/docs";

/** Document uploads shared by /form and /apply: checked here, stored in the CRM's private bucket. */

export const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,image/*";
export const MAX_FILES = MAX_DOCS_PER_FORM;

/** Some phones give HEIC photos an empty type: fall back on the extension. */
export function mimeOf(file: File): string {
  if (file.type) return file.type.toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "heic" ? "image/heic" : ext === "heif" ? "image/heif" : ext === "pdf" ? "application/pdf" : "";
}

export function fileProblem(file: File): "type" | "size" | null {
  if (!DOC_MIME[mimeOf(file)]) return "type";
  return file.size > MAX_DOC_BYTES || file.size === 0 ? "size" : null;
}

/** Ask our server for a one-time slot, then send the file straight to the private storage. */
export async function uploadOne(phone: string, kind: DocKind, file: File): Promise<string> {
  if (!supabase) throw new Error("storage");
  const type = mimeOf(file);
  const r = await fetch("/api/student-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, kind, name: file.name, type, size: file.size }),
  });
  if (!r.ok) throw new Error(`slot ${r.status}`);
  const { path, token } = (await r.json()) as { path: string; token: string };
  const { error } = await supabase.storage.from(DOC_BUCKET).uploadToSignedUrl(path, token, file, { contentType: type });
  if (error) throw error;
  return path;
}
