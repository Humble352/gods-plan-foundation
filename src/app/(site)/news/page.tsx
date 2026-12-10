import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero, PlaceholderNote, formatDate } from "@/components/site/Blocks";
import { Illustration } from "@/components/site/Illustration";
import { getNews } from "@/lib/data";

export const metadata: Metadata = { title: "News and Updates", description: "News, announcements and activity updates from GODS PLAN FOUNDATION.", alternates: { canonical: "/news" } };
export const revalidate = 300;

export default async function NewsPage() {
  const posts = await getNews();
  return (
    <>
      <PageHero eyebrow="News & updates" title="Stories, announcements and activities" />
      <section className="container-page py-16">
        {posts.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((n) => (
              <article key={n.id} className="card card-hover group flex flex-col overflow-hidden">
                <div className="relative aspect-[16/9]">
                  {n.cover_image_url ? <Image src={n.cover_image_url} alt="" fill className="object-cover" sizes="(min-width:1024px) 33vw, 100vw" />
                    : <Illustration variant="community" className="h-full w-full" iconSize="h-10 w-10" />}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <time className="text-xs font-semibold tracking-wider text-teal-600 uppercase" dateTime={n.published_at ?? undefined}>{formatDate(n.published_at)}</time>
                  <h2 className="mt-2 text-lg font-semibold text-navy-900"><Link href={`/news/${n.slug}`} className="after:absolute after:inset-0 hover:text-teal-700">{n.title}</Link></h2>
                  {n.excerpt && <p className="mt-2 line-clamp-3 flex-1 text-[15px] text-slate-600">{n.excerpt}</p>}
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-700">Read more <ArrowRight className="h-4 w-4" aria-hidden /></span>
                </div>
              </article>
            ))}
          </div>
        ) : <PlaceholderNote>No news has been published yet. Updates about our projects and activities will appear here.</PlaceholderNote>}
      </section>
    </>
  );
}
