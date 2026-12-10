import "server-only";
import { AuthError } from "@/lib/auth";
import { UploadError } from "@/lib/upload";
import type { FormState } from "@/lib/validation";

export const ok = (message: string, extra: Partial<FormState> = {}): FormState => ({ ok: true, message, ...extra });
export const fail = (message: string, errors?: Record<string, string>): FormState => ({ ok: false, message, errors });

/** Wraps an action body so auth/upload errors become friendly messages instead of crashes. */
export async function guard(fn: () => Promise<FormState>): Promise<FormState> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AuthError || e instanceof UploadError) return fail(e.message);
    // Let Next.js redirect()/notFound() propagate.
    if (e && typeof e === "object" && "digest" in e) throw e;
    console.error("[admin action]", e);
    return fail("Something went wrong. Please try again.");
  }
}

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const optStr = (f: FormData, k: string) => str(f, k) || null;
export const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
export const int = (f: FormData, k: string, d = 0) => {
  const n = Number.parseInt(str(f, k), 10);
  return Number.isFinite(n) ? n : d;
};
export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
export const optDate = (f: FormData, k: string) => {
  const v = str(f, k);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
};
