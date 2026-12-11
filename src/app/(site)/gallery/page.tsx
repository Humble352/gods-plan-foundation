import type { Metadata } from "next";
import Image from "next/image";
import { PageHero, PlaceholderNote, formatDate } from "@/components/site/Blocks";
import { getGallery } from "@/lib/data";

export const metadata: Metadata = { title: "Gallery", description: "Photographs and videos from the work of GODS PLAN FOUNDATION.", alternates: { canonical: "/gallery" } };
export const revalidate = 300;

export default async function GalleryPage() {
  const items = await getGallery();
  return (
    <>
      <PageHero eyebrow="Gallery" title="Moments from our work"
        intro="Every photograph and video is published with consent. Anything that includes children is reviewed and approved under our safeguarding policy before it appears here." />
      <section className="container-page py-16">
        {items.length ? (
          <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
            {items.map((g) => (
              <li key={g.id} className="mb-5 break-inside-avoid">
                <figure className="card overflow-hidden">
                  {g.media_type === "video" && g.video_url ? (
                    <video src={g.video_url} poster={g.image_url ?? undefined} controls playsInline preload="metadata"
                      className="aspect-video w-full bg-navy-900 object-contain" aria-label={g.caption || g.title} />
                  ) : g.image_url ? (
                    <Image src={g.image_url} alt={g.caption || g.title} width={800} height={600} className="h-auto w-full object-cover" sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" />
                  ) : null}
                  <figcaption className="p-4">
                    <p className="font-semibold text-navy-900">{g.title}</p>
                    {g.caption && <p className="mt-1 text-sm text-slate-600">{g.caption}</p>}
                    {g.taken_on && <p className="mt-1 text-xs text-slate-400">{formatDate(g.taken_on)}</p>}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ) : (
          <PlaceholderNote>Photographs and videos from our outreach and programmes will be published here once they have been approved for public use.</PlaceholderNote>
        )}
      </section>
    </>
  );
}
