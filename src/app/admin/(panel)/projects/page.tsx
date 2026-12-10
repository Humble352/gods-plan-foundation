import Link from "next/link";
import { AdminHeader, Badge, Empty, Notice, Panel, Table, Td } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Projects" };

export default async function ProjectsAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const { supabase } = await requireAdmin("content");
  const sp = await searchParams;
  const { data } = await supabase.from("projects").select("id, title, slug, status, is_published, is_featured, sort_order").order("sort_order");
  return (
    <>
      <AdminHeader title="Projects" description="Manage the foundation's programmes shown on the website."
        actions={<Link href="/admin/projects/new" className="btn-primary btn-sm">New project</Link>} />
      {sp.saved && <Notice>Project saved.</Notice>}
      {sp.deleted && <Notice>Project deleted.</Notice>}
      <Panel>
        {data?.length ? (
          <Table head={["Order", "Project", "Status", "Visibility", ""]}>
            {data.map((p) => (
              <tr key={p.id}>
                <Td className="text-slate-500">{p.sort_order}</Td>
                <Td><span className="font-medium text-navy-900">{p.title}</span><span className="block text-xs text-slate-500">/projects/{p.slug}</span></Td>
                <Td><Badge>{p.status}</Badge></Td>
                <Td>{p.is_published ? <Badge tone="green">published</Badge> : <Badge tone="gray">hidden</Badge>} {p.is_featured && <Badge tone="blue">featured</Badge>}</Td>
                <Td className="text-right"><Link href={`/admin/projects/${p.id}`} className="font-semibold text-teal-700 hover:underline">Edit</Link></Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No projects yet.</Empty>}
      </Panel>
    </>
  );
}
