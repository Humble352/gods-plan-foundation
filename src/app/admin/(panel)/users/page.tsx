import { AdminAccessRow, InviteAdminForm } from "@/components/admin/settingsForms";
import { AdminHeader, Badge, Notice, Panel, Table, Td, fmtDate } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABELS, type AdminRole } from "@/lib/roles";
import { isServiceConfigured } from "@/lib/supabase/admin";

export const metadata = { title: "Users & roles" };

export default async function UsersAdmin() {
  const { supabase, userId } = await requireAdmin("users");
  const { data } = await supabase.from("admin_profiles").select("*").order("created_at");
  return (
    <>
      <AdminHeader title="Users & roles" description="Give each officer only the access their position needs." />
      <Notice>
        <strong>Recommended:</strong> Treasurer → <em>Treasurer</em>; Financial Secretary → <em>Financial Secretary</em>; President → <em>Super Admin</em>;
        PR / communications → <em>Content Manager</em>; Partnerships / Welfare → <em>Outreach Manager</em>; an independent reviewer → <em>Auditor</em>.
        Keep the Treasurer and Financial Secretary as different people so every transaction has a second reviewer.
      </Notice>
      <Panel title="Invite an administrator">
        {isServiceConfigured() ? <InviteAdminForm /> : <p className="text-sm text-slate-500">Add SUPABASE_SERVICE_ROLE_KEY to enable invitations.</p>}
      </Panel>
      <Panel title="Administrators">
        <Table head={["Name", "Email", "Current role", "Added", "Change access"]}>
          {(data ?? []).map((u) => (
            <tr key={u.user_id}>
              <Td className="font-medium text-navy-900">{u.full_name}{u.user_id === userId && <Badge tone="blue">you</Badge>}</Td>
              <Td>{u.email}</Td>
              <Td>{ROLE_LABELS[u.role as AdminRole]} {!u.is_active && <Badge tone="red">inactive</Badge>}</Td>
              <Td>{fmtDate(u.created_at)}</Td>
              <Td><AdminAccessRow userId={u.user_id} role={u.role} isActive={u.is_active} /></Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
