"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, friendlyDbError } from "@/lib/auth";
import { toMinor } from "@/lib/money";
import { storeUpload } from "@/lib/upload";
import type { FormState } from "@/lib/validation";
import { bool, fail, guard, isUuid, ok, optDate, optStr, str } from "./helpers";

const METHODS = ["bank_transfer", "mobile_money", "cash", "cheque", "other"];
const refresh = () => { revalidatePath("/admin/donations"); revalidatePath("/admin/finance"); revalidatePath("/admin"); };
const uuidOrNull = (v: string) => (isUuid(v) ? v : null);

/** All finance writes call SECURITY DEFINER database functions that enforce roles and separation of duties. */

export async function recordManualDonation(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("recordDonation");
    const donorName = str(form, "donor_name");
    const amount = toMinor(str(form, "amount"));
    const method = str(form, "method");
    const errors: Record<string, string> = {};
    if (donorName.length < 2) errors.donor_name = "Donor name is required (use \"Anonymous\" if unknown)";
    if (!amount || amount <= 0) errors.amount = "Enter a valid amount";
    if (!METHODS.includes(method)) errors.method = "Choose a method";
    const email = str(form, "donor_email");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.donor_email = "Enter a valid email";
    if (Object.keys(errors).length) return fail("Please correct the highlighted fields.", errors);

    const { error } = await supabase.rpc("record_manual_donation", {
      p_donor_name: donorName, p_donor_email: email || null, p_donor_phone: optStr(form, "donor_phone"),
      p_project_id: uuidOrNull(str(form, "project_id")), p_amount_minor: amount, p_currency: "GHS",
      p_method: method, p_received_on: optDate(form, "received_on"), p_notes: optStr(form, "notes"),
      p_is_anonymous: bool(form, "is_anonymous"),
    });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Donation recorded as pending. A different officer (Treasurer) must now verify it.");
  });
}

export async function reviewManualDonation(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("verifyDonation");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid donation.");
    const approve = str(form, "decision") === "approve";
    const { error } = await supabase.rpc("review_manual_donation", { p_id: id, p_approve: approve, p_note: optStr(form, "note") });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok(approve ? "Donation verified." : "Donation rejected.");
  });
}

export async function createBudget(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("budgetCreate");
    const title = str(form, "title");
    const amount = toMinor(str(form, "amount"));
    if (title.length < 3 || !amount) return fail("Enter a title and a valid amount.");
    const { error } = await supabase.rpc("create_budget", {
      p_project_id: uuidOrNull(str(form, "project_id")), p_title: title, p_amount_minor: amount, p_currency: "GHS",
      p_period_start: optDate(form, "period_start"), p_period_end: optDate(form, "period_end"), p_notes: optStr(form, "notes"),
    });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Budget created as a draft. Another officer must approve it.");
  });
}

export async function approveBudget(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("budgetApprove");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid budget.");
    const { error } = await supabase.rpc("approve_budget", { p_id: id });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Budget approved.");
  });
}

export async function submitExpenditure(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("submitExpenditure");
    const description = str(form, "description");
    const amount = toMinor(str(form, "amount"));
    if (description.length < 3 || !amount) return fail("Enter a description and a valid amount.");
    const receipt = await storeUpload(form.get("receipt") as File | null, { bucket: "receipts", folder: "receipts", allowPdf: true });
    const { error } = await supabase.rpc("submit_expenditure", {
      p_project_id: uuidOrNull(str(form, "project_id")), p_budget_id: uuidOrNull(str(form, "budget_id")),
      p_description: description, p_category: optStr(form, "category"), p_payee: optStr(form, "payee"),
      p_amount_minor: amount, p_currency: "GHS", p_spent_on: optDate(form, "spent_on"), p_receipt_path: receipt?.path ?? null,
    });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Expenditure submitted for approval by a different officer.");
  });
}

export async function reviewExpenditure(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("reviewExpenditure");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid expenditure.");
    const approve = str(form, "decision") === "approve";
    const { error } = await supabase.rpc("review_expenditure", { p_id: id, p_approve: approve, p_note: optStr(form, "note") });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok(approve ? "Expenditure approved." : "Expenditure rejected.");
  });
}

export async function markExpenditurePaid(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("submitExpenditure");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid expenditure.");
    const { error } = await supabase.rpc("mark_expenditure_paid", { p_id: id });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Marked as paid.");
  });
}

export async function prepareFinancialReport(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("reportPrepare");
    const title = str(form, "title");
    const start = optDate(form, "period_start");
    const end = optDate(form, "period_end");
    if (title.length < 3 || !start || !end) return fail("Enter a title and the reporting period.");
    if (end < start) return fail("The period end must be after the start.");
    const { error } = await supabase.rpc("prepare_financial_report", { p_title: title, p_start: start, p_end: end, p_notes: optStr(form, "notes") });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Report prepared. It must be approved by a different officer before it can be published.");
  });
}

export async function approveFinancialReport(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("reportApprove");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid report.");
    const { error } = await supabase.rpc("approve_financial_report", { p_id: id });
    if (error) return fail(friendlyDbError(error));
    refresh();
    return ok("Report approved.");
  });
}

export async function setFinancialReportPublished(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("reportPublish");
    const id = str(form, "id");
    if (!isUuid(id)) return fail("Invalid report.");
    const publish = bool(form, "publish");
    const { error } = await supabase.rpc("set_financial_report_published", { p_id: id, p_published: publish });
    if (error) {
      return fail(error.code === "23514" ? "The report must be approved before it can be published." : friendlyDbError(error));
    }
    refresh();
    revalidatePath("/impact");
    return ok(publish ? "Report published on the Impact page." : "Report unpublished.");
  });
}
