import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/auth", "/donate/thank-you"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
