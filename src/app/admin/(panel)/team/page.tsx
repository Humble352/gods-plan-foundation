import Link from "next/link";
import { AdminHeader, Badge, Notice, Panel, Table, Td } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Team" };

export default async function TeamAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const { supabase } = await requireAdmin("content");
  const sp = await searchParams;
  const { data } = await supabase.from("team_members").select("id, name, position, is_published, sort_order, photo_url, bio").order("sort_order");
  return (
    <>
      <AdminHeader title="Team profiles" description="Leadership shown on the Our Team page. Add photos and biographies only with each person's approval."
        actions={<Link href="/admin/team/new" className="btn-primary btn-sm">Add profile</Link>} />
      {sp.saved && <Notice>Profile saved.</Notice>}
      {sp.deleted && <Notice>Profile deleted.</Notice>}
      <Panel>
        <Table head={["Order", "Position", "Name", "Profile", ""]}>
          {(data ?? []).map((m) => (
            <tr key={m.id}>
              <Td className="text-slate-500">{m.sort_order}</Td>
              <Td className="font-medium text-navy-900">{m.position}</Td>
              <Td>{m.name ?? <span className="text-slate-400 italic">Pending appointment</span>}</Td>
              <Td className="space-x-1">
                {m.is_published ? <Badge tone="green">published</Badge> : <Badge tone="gray">hidden</Badge>}
                {!m.photo_url && <Badge tone="gray">no photo</Badge>}{!m.bio && <Badge tone="gray">no bio</Badge>}
              </Td>
              <Td className="text-right"><Link href={`/admin/team/${m.id}`} className="font-semibold text-teal-700 hover:underline">Edit</Link></Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
