import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineAction } from "@/components/admin/ActionForm";
import { NewsEditor } from "@/components/admin/editors";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { deleteNews } from "@/app/admin/_actions/content";
import { requireAdmin } from "@/lib/auth";
import type { NewsPost } from "@/lib/content";

export const metadata = { title: "Edit post" };

export default async function NewsEdit({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin("content");
  const { id } = await params;
  let post: NewsPost | undefined;
  if (id !== "new") {
    const { data } = await supabase.from("news_posts").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    post = data as NewsPost;
  }
  return (
    <>
      <AdminHeader title={post ? "Edit post" : "New post"} actions={<Link href="/admin/news" className="btn-outline btn-sm">Back</Link>} />
      <Panel><NewsEditor post={post} /></Panel>
      {post && (
        <Panel title="Danger zone">
          <InlineAction action={deleteNews} fields={{ id: post.id }} label="Delete post" variant="danger" confirm="Delete this post permanently?" />
        </Panel>
      )}
    </>
  );
}
