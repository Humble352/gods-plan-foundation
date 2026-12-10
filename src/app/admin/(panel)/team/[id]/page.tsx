import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineAction } from "@/components/admin/ActionForm";
import { TeamEditor } from "@/components/admin/editors";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { deleteTeamMember } from "@/app/admin/_actions/content";
import { requireAdmin } from "@/lib/auth";
import type { TeamMember } from "@/lib/content";

export const metadata = { title: "Edit team profile" };

export default async function TeamEdit({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin("content");
  const { id } = await params;
  let member: TeamMember | undefined;
  if (id !== "new") {
    const { data } = await supabase.from("team_members").select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    member = data as TeamMember;
  }
  return (
    <>
      <AdminHeader title={member ? `Edit: ${member.position}` : "Add team profile"} actions={<Link href="/admin/team" className="btn-outline btn-sm">Back</Link>} />
      <Panel><TeamEditor member={member} /></Panel>
      {member && (
        <Panel title="Danger zone">
          <InlineAction action={deleteTeamMember} fields={{ id: member.id }} label="Delete profile" variant="danger" confirm="Delete this profile permanently?" />
        </Panel>
      )}
    </>
  );
}
