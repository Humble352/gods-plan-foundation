import { NextResponse, type NextRequest } from "next/server";
import { getAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { can, type Permission } from "@/lib/roles";

export const dynamic = "force-dynamic";

const money = (minor: unknown) => (Number(minor ?? 0) / 100).toFixed(2);

const EXPORTS: Record<string, { perm: Permission; run: (sb: NonNullable<Awaited<ReturnType<typeof getAdmin>>>["supabase"], status?: string) => Promise<{ rows: Record<string, unknown>[]; cols: { key: string; label: string }[] }> }> = {
  donations: {
    perm: "financeRead",
    run: async (sb, status) => {
      let q = sb.from("donations").select("reference, provider, method, status, amount_minor, currency, donor_name, donor_email, donor_phone, is_anonymous, projects(title), created_at, paid_at, received_on").order("created_at", { ascending: false }).limit(10000);
      if (status) q = q.eq("status", status);
      const { data } = await q;
      return {
        rows: (data ?? []).map((d) => ({ ...d, amount: money(d.amount_minor), project: (d.projects as unknown as { title: string } | null)?.title ?? "General fund" })),
        cols: [["reference", "Reference"], ["created_at", "Created"], ["paid_at", "Paid at"], ["received_on", "Received on"], ["provider", "Type"], ["method", "Method"], ["status", "Status"], ["amount", "Amount"], ["currency", "Currency"], ["project", "Designation"], ["donor_name", "Donor"], ["donor_email", "Email"], ["donor_phone", "Phone"], ["is_anonymous", "Anonymous"]].map(([key, label]) => ({ key, label })),
      };
    },
  },
  expenditures: {
    perm: "financeRead",
    run: async (sb) => {
      const { data } = await sb.from("expenditures").select("description, category, payee, amount_minor, currency, spent_on, status, projects(title), created_at, reviewed_at, paid_at").order("created_at", { ascending: false }).limit(10000);
      return {
        rows: (data ?? []).map((e) => ({ ...e, amount: money(e.amount_minor), project: (e.projects as unknown as { title: string } | null)?.title ?? "General / operations" })),
        cols: [["spent_on", "Date"], ["description", "Description"], ["category", "Category"], ["payee", "Payee"], ["project", "Project"], ["amount", "Amount"], ["currency", "Currency"], ["status", "Status"], ["reviewed_at", "Reviewed"], ["paid_at", "Paid"]].map(([key, label]) => ({ key, label })),
      };
    },
  },
  balances: {
    perm: "financeRead",
    run: async (sb) => {
      const { data } = await sb.from("project_financials").select("*");
      return {
        rows: (data ?? []).map((b) => ({ title: b.title, budget: money(b.budget_minor), donations: money(b.donations_minor), spent: money(b.spent_minor), committed: money(b.committed_minor),
          remaining: money(Number(b.budget_minor) - Number(b.spent_minor) - Number(b.committed_minor)), available: money(Number(b.donations_minor) - Number(b.spent_minor)) })),
        cols: [["title", "Project"], ["budget", "Approved budget"], ["donations", "Verified donations"], ["spent", "Paid expenditure"], ["committed", "Approved, unpaid"], ["remaining", "Remaining budget"], ["available", "Funds available"]].map(([key, label]) => ({ key, label })),
      };
    },
  },
  "donation-requests": {
    perm: "donationRequests",
    run: async (sb) => {
      const { data } = await sb.from("donation_requests").select("*, projects(title)").order("created_at", { ascending: false }).limit(10000);
      return {
        rows: (data ?? []).map((d) => ({ ...d, amount: d.amount_minor ? money(d.amount_minor) : "", project: (d.projects as unknown as { title: string } | null)?.title ?? "General fund" })),
        cols: [["created_at", "Received"], ["full_name", "Name"], ["email", "Email"], ["phone", "Phone"], ["preferred_method", "Preferred method"], ["amount", "Planned amount"], ["currency", "Currency"], ["project", "Project"], ["message", "Message"], ["status", "Status"], ["internal_notes", "Notes"]].map(([key, label]) => ({ key, label })),
      };
    },
  },
  volunteers: {
    perm: "outreach",
    run: async (sb) => {
      const { data } = await sb.from("volunteers").select("*").order("created_at", { ascending: false }).limit(10000);
      return { rows: data ?? [], cols: [["created_at", "Received"], ["full_name", "Name"], ["email", "Email"], ["phone", "Phone"], ["location", "Location"], ["skills", "Skills"], ["interests", "Interests"], ["availability", "Availability"], ["status", "Status"]].map(([key, label]) => ({ key, label })) };
    },
  },
  partnerships: {
    perm: "outreach",
    run: async (sb) => {
      const { data } = await sb.from("partnership_enquiries").select("*").order("created_at", { ascending: false }).limit(10000);
      return { rows: data ?? [], cols: [["created_at", "Received"], ["organization", "Organisation"], ["contact_person", "Contact"], ["email", "Email"], ["phone", "Phone"], ["partnership_type", "Type"], ["message", "Message"], ["status", "Status"]].map(([key, label]) => ({ key, label })) };
    },
  },
  messages: {
    perm: "outreach",
    run: async (sb) => {
      const { data } = await sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(10000);
      return { rows: data ?? [], cols: [["created_at", "Received"], ["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["subject", "Subject"], ["message", "Message"], ["status", "Status"]].map(([key, label]) => ({ key, label })) };
    },
  },
};

export async function GET(request: NextRequest) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.redirect(new URL("/admin/login", request.url));
  const type = request.nextUrl.searchParams.get("type") ?? "";
  const status = request.nextUrl.searchParams.get("status") ?? undefined;
  const def = EXPORTS[type];
  if (!def) return NextResponse.json({ error: "Unknown export" }, { status: 400 });
  if (!can(admin.profile.role, def.perm)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const safeStatus = status && /^[a-z_]+$/.test(status) ? status : undefined;
  const { rows, cols } = await def.run(admin.supabase, safeStatus);
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(toCsv(rows, cols), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gpf-${type}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
