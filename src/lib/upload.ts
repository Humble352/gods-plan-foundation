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

export async function removeUpload(bucket: "media" | "receipts" | "videos", path: string | null | undefined) {
  if (!path) return;
  await createServiceClient().storage.from(bucket).remove([path]).catch(() => {});
}

/** Extracts the storage path from one of our public media URLs. */
export function mediaPathFromUrl(url: string | null | undefined) {
  const m = url?.match(/\/storage\/v1\/object\/public\/media\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}

// ------------------------------------------------------------------ videos
// Videos are too large to pass through our server (Netlify caps request bodies
// at about 6 MB), so the browser uploads them straight to storage with a
// one-time signed URL. The server issues that URL only after a role check,
// then inspects the stored file's first bytes before anything is saved.

export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // Supabase free plan per-file limit
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
const VIDEO_PATH = /^gallery\/\d{4}\/[0-9a-f-]{36}\.(mp4|mov|webm)$/;

export function isVideoPath(path: string) {
  return VIDEO_PATH.test(path);
}

/** Callers MUST check the user's role first. */
export async function createVideoUpload(mime: string, size: number) {
  const ext = VIDEO_TYPES[mime];
  if (!ext) throw new UploadError("Upload an MP4, MOV or WebM video.");
  if (!Number.isFinite(size) || size <= 0) throw new UploadError("Choose a video to upload.");
  if (size > MAX_VIDEO_BYTES) throw new UploadError("Videos must be 50 MB or smaller.");
  const path = `gallery/${new Date().getFullYear()}/${randomUUID()}.${ext}`;
  const { data, error } = await createServiceClient().storage.from("videos").createSignedUploadUrl(path);
  if (error || !data) throw new UploadError("The upload could not be started. Please try again.");
  return { path, signedUrl: data.signedUrl };
}

/** Confirms an uploaded object really is a video by its first bytes. Returns its public URL. */
export async function verifyVideoUpload(path: string): Promise<string> {
  if (!isVideoPath(path)) throw new UploadError("Invalid video upload.");
  const publicUrl = createServiceClient().storage.from("videos").getPublicUrl(path).data.publicUrl;
  // Read only the first bytes: a 50 MB download would be slow inside a serverless function.
  const res = await fetch(publicUrl, { headers: { Range: "bytes=0-15" }, cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) throw new UploadError("The video did not finish uploading. Please try again.");
  const head = new Uint8Array(await res.arrayBuffer()).slice(0, 16);
  const isMp4OrMov = head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70; // "ftyp"
  const isWebm = head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  if (!isMp4OrMov && !isWebm) {
    await removeUpload("videos", path);
    throw new UploadError("That file is not a supported video. Upload an MP4, MOV or WebM video.");
  }
  return publicUrl;
}
