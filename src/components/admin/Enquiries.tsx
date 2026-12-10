import { InlineAction } from "./ActionForm";
import { EnquiryEditor } from "./EnquiryEditor";
import { AdminHeader, Badge, Empty, fmtDate, Panel } from "./ui";
import { deleteEnquiry } from "@/app/admin/_actions/outreach";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/roles";

const CONFIG = {
  volunteers: { table: "volunteers", title: "Volunteers", nameKey: "full_name",
    fields: [["Phone", "phone"], ["Location", "location"], ["Availability", "availability"], ["Skills", "skills"], ["Interests", "interests"], ["Motivation", "motivation"]] },
  partnerships: { table: "partnership_enquiries", title: "Partnership enquiries", nameKey: "organization",
    fields: [["Contact person", "contact_person"], ["Phone", "phone"], ["Type", "partnership_type"], ["Message", "message"]] },
  messages: { table: "contact_messages", title: "Contact messages", nameKey: "name",
    fields: [["Phone", "phone"], ["Subject", "subject"], ["Message", "message"]] },
} as const;

const STATUSES = ["new", "in_review", "contacted", "active", "closed", "archived"];

export async function EnquiriesPage({ kind, status }: { kind: keyof typeof CONFIG; status?: string }) {
  const { supabase, profile } = await requireAdmin("outreach");
  const cfg = CONFIG[kind];
  let q = supabase.from(cfg.table).select("*").order("created_at", { ascending: false }).limit(200);
  if (status && STATUSES.includes(status)) q = q.eq("status", status);
  else q = q.neq("status", "archived");
  const { data } = await q;
  const rows = (data ?? []) as Record<string, unknown>[];

  return (
    <>
      <AdminHeader title={cfg.title} description="Personal data — handle confidentially and only for the purpose it was submitted."
        actions={<a href={`/admin/export?type=${kind}`} className="btn-outline btn-sm">Export CSV</a>} />
      <nav className="mb-5 flex flex-wrap gap-2 text-sm" aria-label="Filter by status">
        <a href={`/admin/${kind}`} className={`rounded-full px-3 py-1 ${!status ? "bg-navy-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>Open</a>
        {STATUSES.map((s) => (
          <a key={s} href={`/admin/${kind}?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-navy-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>{s.replace("_", " ")}</a>
        ))}
      </nav>
      {rows.length ? rows.map((r) => (
        <Panel key={String(r.id)} title={String(r[cfg.nameKey])} description={`${String(r.email)} · received ${fmtDate(String(r.created_at), true)}`}
          actions={<Badge>{String(r.status)}</Badge>}>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {cfg.fields.map(([label, key]) => {
              const v = r[key];
              if (!v || (Array.isArray(v) && !v.length)) return null;
              const long = key === "message" || key === "motivation" || key === "skills";
              return (
                <div key={key} className={long ? "sm:col-span-2" : ""}>
                  <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</dt>
                  <dd className="mt-0.5 whitespace-pre-line text-slate-800">{Array.isArray(v) ? v.join(", ") : String(v)}</dd>
                </div>
              );
            })}
          </dl>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-5">
            <EnquiryEditor kind={kind} id={String(r.id)} status={String(r.status)} notes={(r.internal_notes as string) ?? ""} />
            {can(profile.role, "users") && (
              <InlineAction action={deleteEnquiry} fields={{ kind, id: String(r.id) }} label="Delete permanently" variant="danger"
                confirm="Permanently delete this record? Use this for data-deletion requests." />
            )}
          </div>
        </Panel>
      )) : <Panel><Empty>Nothing here.</Empty></Panel>}
    </>
  );
}
