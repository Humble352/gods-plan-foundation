import { AdminHeader, Empty, fmtDate, Panel, Table, Td } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getDirectory } from "@/lib/directory";

export const metadata = { title: "Audit log" };

const SENSITIVE = new Set(["donor_email", "donor_phone", "email"]);

function summarise(oldData: Record<string, unknown> | null, newData: Record<string, unknown> | null) {
  if (!oldData || !newData) return "";
  return Object.keys(newData)
    .filter((k) => k !== "updated_at" && JSON.stringify(oldData[k]) !== JSON.stringify(newData[k]))
    .map((k) => `${k}: ${SENSITIVE.has(k) ? "•••" : JSON.stringify(oldData[k])} → ${SENSITIVE.has(k) ? "•••" : JSON.stringify(newData[k])}`)
    .join("; ").slice(0, 300);
}

export default async function AuditAdmin({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { supabase } = await requireAdmin("audit");
  const { table } = await searchParams;
  let q = supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(300);
  if (table && /^[a-z_]+$/.test(table)) q = q.eq("table_name", table);
  const [{ data }, who] = await Promise.all([q, getDirectory(supabase)]);
  const tables = ["donations", "expenditures", "budgets", "financial_reports", "site_settings", "admin_profiles"];
  return (
    <>
      <AdminHeader title="Audit log" description="Append-only record of every change to finance data, settings and admin access. It cannot be edited or deleted from the dashboard." />
      <nav className="mb-5 flex flex-wrap gap-2 text-sm">
        <a href="/admin/audit" className={`rounded-full px-3 py-1 ${!table ? "bg-navy-900 text-white" : "bg-white ring-1 ring-slate-200"}`}>All</a>
        {tables.map((t) => <a key={t} href={`/admin/audit?table=${t}`} className={`rounded-full px-3 py-1 ${table === t ? "bg-navy-900 text-white" : "bg-white ring-1 ring-slate-200"}`}>{t.replace("_", " ")}</a>)}
      </nav>
      <Panel>
        {data?.length ? (
          <Table head={["When", "Who", "Action", "Record", "Changes"]}>
            {data.map((a) => (
              <tr key={a.id}>
                <Td className="text-xs whitespace-nowrap">{fmtDate(a.created_at, true)}</Td>
                <Td>{a.actor_id ? who(a.actor_id) : <span className="text-slate-400">System / payment provider</span>}</Td>
                <Td><span className="font-mono text-xs">{a.action}</span></Td>
                <Td className="text-xs">{a.table_name}<span className="block font-mono text-slate-400">{String(a.record_id).slice(0, 8)}</span></Td>
                <Td className="max-w-md text-xs break-words text-slate-600">{summarise(a.old_data, a.new_data)}</Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No audit entries yet.</Empty>}
      </Panel>
    </>
  );
}
