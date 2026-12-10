import Link from "next/link";
import { AdminHeader, Notice, Panel, Stat } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { can, ROLE_LABELS } from "@/lib/roles";

export const metadata = { title: "Dashboard" };

const count = (r: { count: number | null }) => r.count ?? 0;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { supabase, profile } = await requireAdmin();
  const { denied } = await searchParams;
  const role = profile.role;
  const since30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const since6m = new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1).toISOString();

  const finance = can(role, "financeRead");
  const outreach = can(role, "outreach");
  const content = can(role, "content");
  const requests = can(role, "donationRequests");

  const [views, donations, pendingManual, pendingExp, vols, partners, msgs, projects, news, donReqs] = await Promise.all([
    supabase.from("page_views").select("views, path").gte("day", since30),
    finance ? supabase.from("donations").select("amount_minor, paid_at, created_at").eq("status", "successful").gte("created_at", since6m) : null,
    finance ? supabase.from("donations").select("id", { count: "exact", head: true }).eq("provider", "manual").eq("status", "pending") : null,
    finance ? supabase.from("expenditures").select("id", { count: "exact", head: true }).eq("status", "submitted") : null,
    outreach ? supabase.from("volunteers").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    outreach ? supabase.from("partnership_enquiries").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    outreach ? supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new") : null,
    content ? supabase.from("projects").select("id", { count: "exact", head: true }).eq("is_published", true) : null,
    content ? supabase.from("news_posts").select("id", { count: "exact", head: true }).eq("is_published", true) : null,
    requests ? supabase.from("donation_requests").select("id", { count: "exact", head: true }).eq("status", "new") : null,
  ]);

  const viewRows = views.data ?? [];
  const totalViews = viewRows.reduce((s, r) => s + r.views, 0);
  const topPages = Object.entries(viewRows.reduce<Record<string, number>>((acc, r) => ((acc[r.path] = (acc[r.path] ?? 0) + r.views), acc), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 6);

  // donations by month (last 6 months)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString("en-GB", { month: "short" }), total: 0 };
  });
  for (const d of donations?.data ?? []) {
    const dt = new Date(d.paid_at ?? d.created_at);
    const m = months.find((x) => x.key === `${dt.getFullYear()}-${dt.getMonth()}`);
    if (m) m.total += Number(d.amount_minor);
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const sixMonthTotal = months.reduce((s, m) => s + m.total, 0);

  return (
    <>
      <AdminHeader title={`Welcome, ${profile.full_name.split(" ")[0]}`} description={`Signed in as ${ROLE_LABELS[role]}.`} />
      {denied && <Notice tone="warn">You don&apos;t have permission to open that section. Ask a Super Admin if you need access.</Notice>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Page views (30 days)" value={totalViews.toLocaleString()} hint="Anonymous, no cookies" />
        {finance && <Stat label="Verified donations (6 months)" value={formatMoney(sixMonthTotal)} href="/admin/donations?status=successful" />}
        {requests && <Stat label="New donation requests" value={count(donReqs!)} href="/admin/donation-requests" />}
        {finance && <Stat label="Manual donations awaiting verification" value={count(pendingManual!)} href="/admin/donations?status=pending&provider=manual" />}
        {finance && <Stat label="Expenditures awaiting approval" value={count(pendingExp!)} href="/admin/finance#expenditures" />}
        {outreach && <Stat label="New volunteers" value={count(vols!)} href="/admin/volunteers" />}
        {outreach && <Stat label="New partnership enquiries" value={count(partners!)} href="/admin/partnerships" />}
        {outreach && <Stat label="New messages" value={count(msgs!)} href="/admin/messages" />}
        {content && <Stat label="Published projects" value={count(projects!)} href="/admin/projects" />}
        {content && <Stat label="Published news posts" value={count(news!)} href="/admin/news" />}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {finance && (
          <Panel title="Verified donations by month" description="Successful online and verified manual donations">
            <div className="flex h-48 items-end gap-3" role="img" aria-label="Bar chart of verified donations for the last six months">
              {months.map((m) => (
                <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 items-end">
                    <div className="w-full rounded-t-md bg-teal-500" style={{ height: `${Math.max(2, (m.total / maxMonth) * 100)}%` }} title={formatMoney(m.total)} />
                  </div>
                  <span className="text-xs text-slate-500">{m.label}</span>
                </div>
              ))}
            </div>
          </Panel>
        )}
        <Panel title="Most visited pages (30 days)">
          {topPages.length ? (
            <ul className="space-y-2 text-sm">
              {topPages.map(([path, v]) => (
                <li key={path} className="flex justify-between gap-4"><span className="truncate font-mono text-slate-700">{path}</span><span className="font-semibold text-navy-900">{v}</span></li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">No visits recorded yet.</p>}
        </Panel>
      </div>

      <Panel title="Quick actions">
        <div className="flex flex-wrap gap-2">
          {content && <Link href="/admin/news/new" className="btn-outline btn-sm">Write a news post</Link>}
          {content && <Link href="/admin/gallery" className="btn-outline btn-sm">Upload photos</Link>}
          {can(role, "recordDonation") && <Link href="/admin/donations#record" className="btn-outline btn-sm">Record a manual donation</Link>}
          {can(role, "submitExpenditure") && <Link href="/admin/finance#expenditures" className="btn-outline btn-sm">Submit an expenditure</Link>}
          {can(role, "financeSettings") && <Link href="/admin/settings#manual-donations" className="btn-outline btn-sm">Bank &amp; MoMo details</Link>}
          <Link href="/admin/account" className="btn-outline btn-sm">Change password</Link>
        </div>
      </Panel>
    </>
  );
}
