import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { AdminHeader, Badge, Empty, fmtDate, Notice, Panel, Table, Td } from "@/components/admin/ui";
import { TextArea } from "@/components/forms/fields";
import { saveImpactHighlights } from "@/app/admin/_actions/content";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Impact reports" };

export default async function ImpactAdmin({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  const { supabase } = await requireAdmin("content");
  const sp = await searchParams;
  const [{ data: reports }, { data: hl }] = await Promise.all([
    supabase.from("impact_reports").select("id, title, period_label, is_published, published_at").order("created_at", { ascending: false }),
    supabase.from("site_settings").select("value").eq("key", "impact.highlights").maybeSingle(),
  ]);
  const highlights = (Array.isArray(hl?.value) ? hl.value : []) as { label: string; value: string; note?: string }[];
  return (
    <>
      <AdminHeader title="Impact" description="Publish verified outcomes only. Never estimate or project figures."
        actions={<Link href="/admin/impact/new" className="btn-primary btn-sm">New impact report</Link>} />
      {sp.saved && <Notice>Report saved.</Notice>}
      {sp.deleted && <Notice>Report deleted.</Notice>}
      <Panel title="Impact highlights" description="Shown on the homepage and Impact page. Leave empty to show the 'figures coming soon' message.">
        <ActionForm action={saveImpactHighlights} submitLabel="Save highlights">
          <TextArea label="Highlights" name="highlights" rows={5}
            defaultValue={highlights.map((h) => [h.label, h.value, h.note].filter(Boolean).join(" | ")).join("\n")}
            hint='One per line: "Label | Value | optional note", e.g. "Children supported | 120 | Hearts of Hope, 2027".' />
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input type="checkbox" name="verified" className="mt-0.5 h-4 w-4 accent-teal-600" />
            I confirm these figures have been verified against the foundation&apos;s records.
          </label>
        </ActionForm>
      </Panel>
      <Panel title="Impact reports">
        {reports?.length ? (
          <Table head={["Title", "Period", "Status", ""]}>
            {reports.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium text-navy-900">{r.title}</Td>
                <Td>{r.period_label ?? "—"}</Td>
                <Td>{r.is_published ? <Badge tone="green">published {fmtDate(r.published_at)}</Badge> : <Badge tone="amber">draft</Badge>}</Td>
                <Td className="text-right"><Link href={`/admin/impact/${r.id}`} className="font-semibold text-teal-700 hover:underline">Edit</Link></Td>
              </tr>
            ))}
          </Table>
        ) : <Empty>No impact reports yet.</Empty>}
      </Panel>
    </>
  );
}
