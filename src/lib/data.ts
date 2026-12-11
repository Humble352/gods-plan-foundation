import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import {
  defaultProjects, defaultSettings, defaultTeam,
  type FinancialReport, type GalleryItem, type ImpactReport, type NewsPost, type Project,
  type PublicSettings, type TeamMember,
} from "@/lib/content";

/** Runs a public query; on any failure (or when not configured) returns the fallback. */
async function safe<T>(fallback: T, run: () => PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  if (!isSupabaseConfigured) return fallback;
  try {
    const { data, error } = await run();
    if (error) {
      console.error("[data] query failed:", error);
      return fallback;
    }
    return (data ?? fallback) as T;
  } catch (e) {
    console.error("[data] query threw:", e);
    return fallback;
  }
}

export const getProjects = cache(async (): Promise<Project[]> =>
  safe(defaultProjects, () =>
    createPublicClient().from("projects").select("*").eq("is_published", true).order("sort_order")));

export const getProject = cache(async (slug: string): Promise<Project | null> => {
  const all = await getProjects();
  return all.find((p) => p.slug === slug) ?? null;
});

export const getTeam = cache(async (): Promise<TeamMember[]> =>
  safe(defaultTeam, () =>
    createPublicClient().from("team_members").select("*").eq("is_published", true).order("sort_order")));

export const getNews = cache(async (limit = 50): Promise<NewsPost[]> =>
  safe<NewsPost[]>([], () =>
    createPublicClient().from("news_posts")
      .select("id, slug, title, excerpt, body, cover_image_url, is_published, published_at")
      .eq("is_published", true).lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false }).limit(limit)));

export const getNewsPost = cache(async (slug: string): Promise<NewsPost | null> =>
  safe<NewsPost | null>(null, () =>
    createPublicClient().from("news_posts").select("*").eq("slug", slug).eq("is_published", true).maybeSingle()));

export const getGallery = cache(async (): Promise<GalleryItem[]> =>
  safe<GalleryItem[]>([], () =>
    createPublicClient().from("gallery_items")
      .select("id, title, caption, media_type, image_url, video_url, taken_on, project_id")
      .eq("is_published", true).order("created_at", { ascending: false }).limit(200)));

export const getImpactReports = cache(async (): Promise<ImpactReport[]> =>
  safe<ImpactReport[]>([], () =>
    createPublicClient().from("impact_reports").select("*").eq("is_published", true)
      .order("published_at", { ascending: false })));

export const getFinancialReports = cache(async (): Promise<FinancialReport[]> =>
  safe<FinancialReport[]>([], () =>
    createPublicClient().from("financial_reports")
      .select("id, title, period_start, period_end, published_at, snapshot")
      .eq("is_published", true).order("period_end", { ascending: false })));

export const getSettings = cache(async (): Promise<PublicSettings> => {
  const rows = await safe<{ key: string; value: unknown }[]>([], () =>
    createPublicClient().from("site_settings").select("key, value").eq("is_public", true));
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const merge = <T extends object>(base: T, v: unknown): T =>
    v && typeof v === "object" && !Array.isArray(v) ? { ...base, ...(v as Partial<T>) } : base;
  const md = map["finance.manual_donation"] as Partial<PublicSettings["manualDonation"]> | undefined;
  return {
    contact: merge(defaultSettings.contact, map["contact"]),
    social: merge(defaultSettings.social, map["social"]),
    organisation: merge(defaultSettings.organisation, map["organisation"]),
    manualDonation: {
      ...defaultSettings.manualDonation,
      ...(md ?? {}),
      bank: merge(defaultSettings.manualDonation.bank, md?.bank),
      momo: merge(defaultSettings.manualDonation.momo, md?.momo),
    },
    impactHighlights: Array.isArray(map["impact.highlights"])
      ? (map["impact.highlights"] as PublicSettings["impactHighlights"])
      : [],
  };
});
