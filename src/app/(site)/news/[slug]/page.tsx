import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { formatDate } from "@/components/site/Blocks";
import { getNewsPost } from "@/lib/data";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const post = await getNewsPost((await params).slug);
  if (!post) return { title: "News not found" };
  return { title: post.title, description: post.excerpt ?? undefined, alternates: { canonical: `/news/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt ?? undefined, images: post.cover_image_url ? [post.cover_image_url] : undefined } };
}

/** Plain-text body rendered safely: paragraphs, "## " headings and "- " lists. No raw HTML is ever injected. */
function Body({ text }: { text: string }) {
  return (
    <div className="prose-gpf">
      {text.split(/\n{2,}/).map((block, i) => {
        if (block.startsWith("## ")) return <h2 key={i}>{block.slice(3)}</h2>;
        if (block.split("\n").every((l) => l.trim().startsWith("- ")))
          return <ul key={i}>{block.split("\n").map((l, j) => <li key={j}>{l.trim().slice(2)}</li>)}</ul>;
        return <p key={i} className="whitespace-pre-line">{block}</p>;
      })}
    </div>
  );
}

export default async function NewsPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getNewsPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="container-page max-w-3xl py-16">
      <Link href="/news" className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> All news</Link>
      <time className="mt-8 block text-sm font-semibold tracking-wider text-teal-600 uppercase" dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
      <h1 className="heading-xl mt-3">{post.title}</h1>
      {post.excerpt && <p className="lead mt-5">{post.excerpt}</p>}
      {post.cover_image_url && (
        <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-3xl">
          <Image src={post.cover_image_url} alt="" fill className="object-cover" sizes="768px" priority />
        </div>
      )}
      <div className="mt-10"><Body text={post.body} /></div>
    </article>
  );
}
