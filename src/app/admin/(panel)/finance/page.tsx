import { InlineAction } from "@/components/admin/ActionForm";
import { BudgetForm, ExpenditureForm, FinancialReportForm } from "@/components/admin/financeForms";
import { AdminHeader, Badge, Empty, fmtDate, Notice, Panel, Table, Td } from "@/components/admin/ui";
import {
  approveBudget, approveFinancialReport, markExpenditurePaid, reviewExpenditure, setFinancialReportPublished,
} from "@/app/admin/_actions/finance";
import { requireAdmin } from "@/lib/auth";
import { getDirectory } from "@/lib/directory";
import { formatMoney } from "@/lib/money";
import { can } from "@/lib/roles";
import { createServiceClient } from "@/lib/supabase/admin";

export const metadata = { title: "Budgets & reports" };

export default async function FinanceAdmin() {
  const { supabase, profile, userId } = await requireAdmin("financeRead");
  const role = profile.role;

  const [{ data: balances }, { data: budgets }, { data: expenditures }, { data: reports }, { data: projects }, who] = await Promise.all([
    supabase.from("project_financials").select("*"),
    supabase.from("budgets").select("*, projects(title)").order("created_at", { ascending: false }).limit(100),
    supabase.from("expenditures").select("*, projects(title)").order("created_at", { ascending: false }).limit(200),
    supabase.from("financial_reports").select("*").order("period_end", { ascending: false }),
    supabase.from("projects").select("id, title").order("sort_order"),
    getDirectory(supabase),
  ]);

  // Short-lived signed links for private receipts (finance roles only reach this page).
  const receiptLinks = new Map<string, string>();
  const paths = (expenditures ?? []).map((e) => e.receipt_path).filter(Boolean) as string[];
  if (paths.length) {
    const { data } = await createServiceClient().storage.from("receipts").createSignedUrls(paths, 600);
    data?.forEach((s) => s.path && s.signedUrl && receiptLinks.set(s.path, s.signedUrl));
  }

  const projectOpts = (projects ?? []).map((p) => ({ value: p.id, label: p.title }));
  const budgetOpts = (budgets ?? []).filter((b) => b.status === "approved").map((b) => ({ value: b.id, label: `${b.title} (${formatMoney(b.amount_minor)})` }));
  const title = (x: { projects: unknown }) => (x.projects as { title: string } | null)?.title ?? "General / operations";
  const selfNote = <span className="block text-xs text-amber-700">You submitted this — another officer must review it.</span>;

  return (
    <>
      <AdminHeader title="Budgets, expenditure & reports"
        description="Every step requires two different officers: one records or prepares, another approves."
        actions={<>
          <a href="/admin/export?type=expenditures" className="btn-outline btn-sm">Export expenditures</a>
          <a href="/admin/export?type=balances" className="btn-outline btn-sm">Export balances</a>
        </>} />

      <Panel title="Project balances" description="Approved budgets vs verified donations and paid expenditure.">
        {balances?.length ? (
          <Table head={["Project", "Budget (approved)", "Donations (verified)", "Spent (paid)", "Committed", "Remaining budget", "Funds available"]}>
            {balances.map((b) => (
              <tr key={b.project_id}>
                <Td className="font-medium text-navy-900">{b.title}</Td>
                <Td>{formatMoney(b.budget_minor)}</Td>
                <Td>{formatMoney(b.donations_minor)}</Td>
                <Td>{formatMoney(b.spent_minor)}</Td>
                <Td>{formatMoney(b.committed_minor)}</Td>
                <Td className="font-semibold">{formatMoney(Number(b.budget_minor) - Number(b.spent_minor) - Number(b.committed_minor))}</Td>
                <Td className="font-semibold">{formatMoney(Number(b.donations_minor) - Number(b.spent_minor))}</Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No project data yet.</Empty>}
      </Panel>

      <div id="expenditures" className="scroll-mt-6">
        <Panel title="Expenditures" description="Submitted → approved by a different officer → marked paid.">
          {can(role, "submitExpenditure") && (
            <details className="mb-6 rounded-xl border border-slate-200 p-5">
              <summary className="cursor-pointer font-semibold text-navy-900">Submit an expenditure</summary>
              <div className="mt-5"><ExpenditureForm projects={projectOpts} budgets={budgetOpts} /></div>
            </details>
          )}
          {expenditures?.length ? (
            <Table head={["Date", "Description", "Project", "Amount", "Status", "Oversight", "Receipt"]}>
              {expenditures.map((e) => (
                <tr key={e.id}>
                  <Td className="whitespace-nowrap">{fmtDate(e.spent_on ?? e.created_at)}</Td>
                  <Td><span className="font-medium text-navy-900">{e.description}</span><span className="block text-xs text-slate-500">{[e.category, e.payee].filter(Boolean).join(" · ")}</span></Td>
                  <Td>{title(e)}</Td>
                  <Td className="font-semibold whitespace-nowrap">{formatMoney(e.amount_minor, e.currency)}</Td>
                  <Td><Badge>{e.status}</Badge></Td>
                  <Td className="text-xs text-slate-600">
                    <span className="block">Submitted: {who(e.submitted_by)}</span>
                    {e.reviewed_by && <span className="block">Reviewed: {who(e.reviewed_by)}{e.review_note ? ` — ${e.review_note}` : ""}</span>}
                    {e.paid_by && <span className="block">Paid: {who(e.paid_by)}</span>}
                    {e.status === "submitted" && can(role, "reviewExpenditure") && (e.submitted_by === userId ? selfNote : (
                      <div className="mt-2 flex flex-col gap-2">
                        <InlineAction action={reviewExpenditure} fields={{ id: e.id, decision: "approve" }} label="Approve" variant="primary" withNote />
                        <InlineAction action={reviewExpenditure} fields={{ id: e.id, decision: "reject" }} label="Reject" variant="danger" withNote notePlaceholder="Reason" />
                      </div>
                    ))}
                    {e.status === "approved" && can(role, "submitExpenditure") && (
                      <div className="mt-2"><InlineAction action={markExpenditurePaid} fields={{ id: e.id }} label="Mark paid" confirm="Confirm this expenditure has been paid?" /></div>
                    )}
                  </Td>
                  <Td>{e.receipt_path && receiptLinks.get(e.receipt_path)
                    ? <a href={receiptLinks.get(e.receipt_path)} target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">View</a>
                    : <span className="text-xs text-slate-400">none</span>}</Td>
                </tr>
              ))}
            </Table>
          ) : <Empty>No expenditures recorded yet.</Empty>}
        </Panel>
      </div>

      <Panel title="Budgets" description="Created as drafts and approved by a different officer.">
        {can(role, "budgetCreate") && (
          <details className="mb-6 rounded-xl border border-slate-200 p-5">
            <summary className="cursor-pointer font-semibold text-navy-900">Create a budget</summary>
            <div className="mt-5"><BudgetForm projects={projectOpts} /></div>
          </details>
        )}
        {budgets?.length ? (
          <Table head={["Budget", "Project", "Period", "Amount", "Status", "Oversight"]}>
            {budgets.map((b) => (
              <tr key={b.id}>
                <Td className="font-medium text-navy-900">{b.title}</Td>
                <Td>{title(b)}</Td>
                <Td className="text-xs">{b.period_start ? `${fmtDate(b.period_start)} – ${fmtDate(b.period_end)}` : "—"}</Td>
                <Td className="font-semibold">{formatMoney(b.amount_minor, b.currency)}</Td>
                <Td><Badge>{b.status}</Badge></Td>
                <Td className="text-xs text-slate-600">
                  <span className="block">Created: {who(b.created_by)}</span>
                  {b.approved_by && <span className="block">Approved: {who(b.approved_by)}</span>}
                  {b.status === "draft" && can(role, "budgetApprove") && (b.created_by === userId
                    ? <span className="block text-amber-700">You created this — another officer must approve it.</span>
                    : <div className="mt-2"><InlineAction action={approveBudget} fields={{ id: b.id }} label="Approve" variant="primary" /></div>)}
                </Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No budgets yet.</Empty>}
      </Panel>

      <Panel title="Financial reports" description="A report is a frozen snapshot of aggregate figures (no donor data). Prepared → approved by another officer → published on the Impact page.">
        {can(role, "reportPrepare") && (
          <details className="mb-6 rounded-xl border border-slate-200 p-5">
            <summary className="cursor-pointer font-semibold text-navy-900">Prepare a report</summary>
            <div className="mt-5"><FinancialReportForm /></div>
          </details>
        )}
        {reports?.length ? (
          <Table head={["Report", "Period", "Donations", "Expenditure", "Status", "Oversight"]}>
            {reports.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium text-navy-900">{r.title}</Td>
                <Td className="text-xs">{fmtDate(r.period_start)} – {fmtDate(r.period_end)}</Td>
                <Td>{formatMoney(r.snapshot?.donations_total_minor)}</Td>
                <Td>{formatMoney(r.snapshot?.expenditure_total_minor)}</Td>
                <Td>{r.is_published ? <Badge tone="green">published</Badge> : r.approved_by ? <Badge tone="blue">approved</Badge> : <Badge tone="amber">awaiting approval</Badge>}</Td>
                <Td className="text-xs text-slate-600">
                  <span className="block">Prepared: {who(r.prepared_by)}</span>
                  {r.approved_by && <span className="block">Approved: {who(r.approved_by)}</span>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {!r.approved_by && can(role, "reportApprove") && (r.prepared_by === userId
                      ? <span className="text-amber-700">You prepared this — another officer must approve it.</span>
                      : <InlineAction action={approveFinancialReport} fields={{ id: r.id }} label="Approve" variant="primary" confirm="Approve this report? You confirm the figures match the records." />)}
                    {r.approved_by && can(role, "reportPublish") && (
                      <InlineAction action={setFinancialReportPublished} fields={{ id: r.id, publish: r.is_published ? "false" : "true" }} label={r.is_published ? "Unpublish" : "Publish"} />
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No financial reports yet.</Empty>}
      </Panel>
      {role === "auditor" && <Notice>You have read-only finance access and can approve financial reports prepared by others.</Notice>}
    </>
  );
}
