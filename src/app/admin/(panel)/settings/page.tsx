import { ContentSettingsForm, ManualDonationSettingsForm } from "@/components/admin/settingsForms";
import { AdminHeader, Notice, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { defaultSettings, type ManualDonationSettings } from "@/lib/content";
import { can } from "@/lib/roles";

export const metadata = { title: "Settings" };

export default async function SettingsAdmin() {
  const { supabase, profile } = await requireAdmin();
  const { data } = await supabase.from("site_settings").select("key, value");
  const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  const md = (map["finance.manual_donation"] ?? {}) as Partial<ManualDonationSettings>;
  const manual: ManualDonationSettings = {
    ...defaultSettings.manualDonation, ...md,
    bank: { ...defaultSettings.manualDonation.bank, ...(md.bank ?? {}) },
    momo: { ...defaultSettings.manualDonation.momo, ...(md.momo ?? {}) },
  };
  const canContent = can(profile.role, "content");
  const canFinance = can(profile.role, "financeSettings");
  return (
    <>
      <AdminHeader title="Settings" />
      {!canContent && !canFinance && <Notice>Your role does not manage any website settings.</Notice>}
      {canContent && (
        <Panel title="Website settings" description="Contact information, social links and organisation details shown publicly.">
          <ContentSettingsForm contact={{ ...defaultSettings.contact, ...(map.contact ?? {}) }}
            social={{ ...defaultSettings.social, ...(map.social ?? {}) }}
            organisation={{ ...defaultSettings.organisation, ...(map.organisation ?? {}) }} />
        </Panel>
      )}
      {canFinance && (
        <div id="manual-donations" className="scroll-mt-6">
          <Panel title="Manual donation details" description="Bank and Mobile Money details shown on the Donate page. Only the Treasurer and Super Admins can change these; every change is audit-logged.">
            <ManualDonationSettingsForm value={manual} />
          </Panel>
        </div>
      )}
    </>
  );
}
