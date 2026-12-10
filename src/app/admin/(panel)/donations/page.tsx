import Link from "next/link";
import { InlineAction } from "@/components/admin/ActionForm";
import { ManualDonationForm } from "@/components/admin/financeForms";
import { AdminHeader, Badge, Empty, fmtDate, Notice, Panel, Stat, Table, Td } from "@/components/admin/ui";
import { reviewManualDonation } from "@/app/admin/_actions/finance";
import { requireAdmin } from "@/lib/auth";
import { getDirectory } from "@/lib/directory";
import { formatMoney } from "@/lib/money";
import { can } from "@/lib/roles";

export const metadata = { title: "Donations" };

const PAGE = 50;
const STATUSES = ["pending", "successful", "failed", "abandoned", "rejected", "refunded"];

type Search = { status?: string; provider?: string; project?: string; q?: string; page?: string };

export default async function DonationsAdmin({ searchParams }: { searchParams: Promise<Search> }) {
  const { supabase, profile, userId } = await requireAdmin("financeRead");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  let query = supabase.from("donations")
    .select("id, reference, provider, method, status, amount_minor, currency, donor_name, donor_email, donor_phone, is_anonymous, project_id, projects(title), created_at, paid_at, received_on, recorded_by, verified_by, notes, review_note", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (sp.status && STATUSES.includes(sp.status)) query = query.eq("status", sp.status);
  if (sp.provider === "paystack" || sp.provider === "manual") query = query.eq("provider", sp.provider);
  if (sp.project && /^[0-9a-f-]{36}$/.test(sp.project)) query = query.eq("project_id", sp.project);
  if (sp.q) {
    const q = sp.q.replace(/[^a-zA-Z0-9@.\- ]/g, "").slice(0, 60);
    if (q) query = query.or(`reference.ilike.%${q}%,donor_name.ilike.%${q}%,donor_email.ilike.%${q}%`);
  }

  const [{ data: rows, count }, { data: projects }, { data: totals }, who] = await Promise.all([
    query,
    supabase.from("projects").select("id, title").order("sort_order"),
    supabase.from("donations").select("amount_minor, provider").eq("status", "successful"),
    getDirectory(supabase),
  ]);
  const totalVerified = (totals ?? []).reduce((s, r) => s + Number(r.amount_minor), 0);
  const online = (totals ?? []).filter((r) => r.provider === "paystack").reduce((s, r) => s + Number(r.amount_minor), 0);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const projectOpts = (projects ?? []).map((p) => ({ value: p.id, label: p.title }));
  const qs = (extra: Record<string, string | number>) =>
    "?" + new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v)), ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])) }).toString();

  return (
    <>
      <AdminHeader title="Donations" description="Online donations are verified automatically with Paystack. Manual donations are recorded by one officer and verified by another."
        actions={<a href={`/admin/export?type=donations${sp.status ? `&status=${sp.status}` : ""}`} className="btn-outline btn-sm">Export CSV</a>} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Total verified" value={formatMoney(totalVerified)} />
        <Stat label="Online (Paystack)" value={formatMoney(online)} />
        <Stat label="Manual (verified)" value={formatMoney(totalVerified - online)} />
      </div>

      <Panel>
        <form className="mb-5 grid gap-3 sm:grid-cols-5" method="get">
          <input name="q" defaultValue={sp.q} placeholder="Search reference, name, email" className="input sm:col-span-2" aria-label="Search" />
          <select name="status" defaultValue={sp.status ?? ""} className="input" aria-label="Status">
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select name="provider" defaultValue={sp.provider ?? ""} className="input" aria-label="Type">
            <option value="">Online &amp; manual</option><option value="paystack">Online (Paystack)</option><option value="manual">Manual</option>
          </select>
          <select name="project" defaultValue={sp.project ?? ""} className="input" aria-label="Project">
            <option value="">All designations</option>{projectOpts.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <div className="flex gap-2 sm:col-span-5">
            <button className="btn-navy btn-sm" type="submit">Filter</button>
            <Link href="/admin/donations" className="btn-outline btn-sm">Reset</Link>
          </div>
        </form>

        {rows?.length ? (
          <Table head={["Date", "Reference", "Donor", "Amount", "Designation", "Status", "Oversight"]}>
            {rows.map((d) => {
              const proj = (d.projects as unknown as { title: string } | null)?.title;
              const reviewable = d.provider === "manual" && d.status === "pending" && can(profile.role, "verifyDonation");
              return (
                <tr key={d.id}>
                  <Td className="whitespace-nowrap">{fmtDate(d.paid_at ?? d.received_on ?? d.created_at)}</Td>
                  <Td><span className="font-mono text-xs">{d.reference}</span><span className="block text-xs text-slate-500">{d.provider === "paystack" ? `Online${d.method ? ` · ${d.method}` : ""}` : `Manual · ${d.method ?? ""}`}</span></Td>
                  <Td>
                    <span className="font-medium text-navy-900">{d.donor_name}</span>{d.is_anonymous && <Badge tone="gray">anonymous</Badge>}
                    <span className="block text-xs text-slate-500">{d.donor_email}{d.donor_phone ? ` · ${d.donor_phone}` : ""}</span>
                  </Td>
                  <Td className="font-semibold whitespace-nowrap text-navy-900">{formatMoney(d.amount_minor, d.currency)}</Td>
                  <Td>{proj ?? "General fund"}</Td>
                  <Td><Badge>{d.status}</Badge>{d.notes && <span className="mt-1 block max-w-[14rem] text-xs text-slate-500">{d.notes}</span>}</Td>
                  <Td className="text-xs text-slate-600">
                    {d.provider === "manual" ? (
                      <>
                        <span className="block">Recorded: {who(d.recorded_by)}</span>
                        {d.verified_by && <span className="block">Reviewed: {who(d.verified_by)}{d.review_note ? ` — ${d.review_note}` : ""}</span>}
                        {reviewable && (d.recorded_by === userId
                          ? <span className="mt-1 block text-amber-700">You recorded this — another officer must verify it.</span>
                          : (
                            <div className="mt-2 flex flex-col gap-2">
                              <InlineAction action={reviewManualDonation} fields={{ id: d.id, decision: "approve" }} label="Verify" variant="primary" withNote
                                notePlaceholder="e.g. seen on statement" confirm="Confirm the funds have been received in the foundation's account?" />
                              <InlineAction action={reviewManualDonation} fields={{ id: d.id, decision: "reject" }} label="Reject" variant="danger" withNote notePlaceholder="Reason" />
                            </div>
                          ))}
                      </>
                    ) : <span>Verified via Paystack API</span>}
                  </Td>
                </tr>
              );
            })}
          </Table>
        ) : <Empty>No donations match these filters.</Empty>}

        {pages > 1 && (
          <nav className="mt-5 flex items-center justify-between text-sm" aria-label="Pagination">
            <span className="text-slate-500">Page {page} of {pages} · {count} records</span>
            <div className="flex gap-2">
              {page > 1 && <Link href={qs({ page: page - 1 })} className="btn-outline btn-sm">Previous</Link>}
              {page < pages && <Link href={qs({ page: page + 1 })} className="btn-outline btn-sm">Next</Link>}
            </div>
          </nav>
        )}
      </Panel>

      {can(profile.role, "recordDonation") ? (
        <div id="record" className="scroll-mt-6">
          <Panel title="Record a manual donation" description="Bank transfers, Mobile Money, cash or cheques received outside the website. The entry stays pending until a different officer verifies it.">
            <ManualDonationForm projects={projectOpts} />
          </Panel>
        </div>
      ) : (
        <Notice>Manual donations are recorded by the Financial Secretary or Treasurer.</Notice>
      )}
    </>
  );
}
