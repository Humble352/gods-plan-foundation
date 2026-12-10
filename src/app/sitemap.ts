import type { MetadataRoute } from "next";
import { getNews, getProjects } from "@/lib/data";
import { siteUrl } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = ["", "/about", "/mission-vision", "/projects", "/impact", "/team", "/get-involved", "/donate",
    "/gallery", "/news", "/contact", "/privacy", "/terms"];
  const [projects, news] = await Promise.all([getProjects(), getNews()]);
  return [
    ...statics.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...projects.map((p) => ({ url: `${siteUrl}/projects/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...news.map((n) => ({ url: `${siteUrl}/news/${n.slug}`, lastModified: n.published_at ?? undefined, priority: 0.6 })),
  ];
}
