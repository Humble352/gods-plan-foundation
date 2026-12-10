import Link from "next/link";
import { AdminHeader, Badge, Empty, fmtDate, Notice, Panel, Table, Td } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "News" };

export default async function NewsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const { supabase } = await requireAdmin("content");
  const sp = await searchParams;
  const { data } = await supabase.from("news_posts").select("id, title, slug, is_published, published_at, created_at").order("created_at", { ascending: false });
  return (
    <>
      <AdminHeader title="News & updates" actions={<Link href="/admin/news/new" className="btn-primary btn-sm">New post</Link>} />
      {sp.saved && <Notice>Post saved.</Notice>}
      {sp.deleted && <Notice>Post deleted.</Notice>}
      <Panel>
        {data?.length ? (
          <Table head={["Title", "Status", "Publish date", ""]}>
            {data.map((n) => (
              <tr key={n.id}>
                <Td><span className="font-medium text-navy-900">{n.title}</span><span className="block text-xs text-slate-500">/news/{n.slug}</span></Td>
                <Td>{n.is_published ? <Badge tone="green">published</Badge> : <Badge tone="amber">draft</Badge>}</Td>
                <Td>{fmtDate(n.published_at)}</Td>
                <Td className="text-right"><Link href={`/admin/news/${n.id}`} className="font-semibold text-teal-700 hover:underline">Edit</Link></Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No posts yet. <Link href="/admin/news/new" className="text-teal-700 underline">Write the first one</Link>.</Empty>}
      </Panel>
    </>
  );
}
