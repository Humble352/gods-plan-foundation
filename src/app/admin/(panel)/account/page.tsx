import { PasswordForm } from "@/components/admin/settingsForms";
import { AdminHeader, Notice, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/roles";

export const metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { profile, email } = await requireAdmin();
  const { welcome } = await searchParams;
  return (
    <>
      <AdminHeader title="My account" />
      {welcome && <Notice>Welcome! Please set a strong password for your account now.</Notice>}
      <Panel title="Profile">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-slate-500">Name</dt><dd className="font-medium text-navy-900">{profile.full_name}</dd></div>
          <div><dt className="text-slate-500">Email</dt><dd className="font-medium text-navy-900">{email}</dd></div>
          <div><dt className="text-slate-500">Role</dt><dd className="font-medium text-navy-900">{ROLE_LABELS[profile.role]}</dd></div>
        </dl>
      </Panel>
      <Panel title="Change password"><PasswordForm /></Panel>
    </>
  );
}
