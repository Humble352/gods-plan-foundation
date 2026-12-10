import "server-only";
import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/admin";
import { sniff } from "./filetype";

const MAX_BYTES = 5 * 1024 * 1024;

export class UploadError extends Error {}

/**
 * Validates and stores an uploaded file. Callers MUST check the user's role first.
 * bucket "media" is public (website images); "receipts" is private.
 */
export async function storeUpload(
  file: File | null | undefined,
  opts: { bucket: "media" | "receipts"; folder: string; allowPdf?: boolean },
): Promise<{ path: string; publicUrl: string | null } | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_BYTES) throw new UploadError("Files must be 5 MB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind || (kind.mime === "application/pdf" && !opts.allowPdf)) {
    throw new UploadError(opts.allowPdf ? "Upload a JPG, PNG, WebP or PDF file." : "Upload a JPG, PNG or WebP image.");
  }
  const folder = opts.folder.replace(/[^a-z0-9-]/gi, "");
  const path = `${folder}/${new Date().getFullYear()}/${randomUUID()}.${kind.ext}`;
  const db = createServiceClient();
  const { error } = await db.storage.from(opts.bucket).upload(path, bytes, { contentType: kind.mime, upsert: false, cacheControl: "31536000" });
  if (error) throw new UploadError("The file could not be uploaded. Please try again.");
  const publicUrl = opts.bucket === "media" ? db.storage.from("media").getPublicUrl(path).data.publicUrl : null;
  return { path, publicUrl };
}

export async function removeUpload(bucket: "media" | "receipts", path: string | null | undefined) {
  if (!path) return;
  await createServiceClient().storage.from(bucket).remove([path]).catch(() => {});
}

/** Extracts the storage path from one of our public media URLs. */
export function mediaPathFromUrl(url: string | null | undefined) {
  const m = url?.match(/\/storage\/v1\/object\/public\/media\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}
