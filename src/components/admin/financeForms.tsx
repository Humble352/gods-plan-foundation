"use client";

import { ActionForm } from "./ActionForm";
import { SelectField, TextArea, TextField } from "@/components/forms/fields";
import { createBudget, prepareFinancialReport, recordManualDonation, submitExpenditure } from "@/app/admin/_actions/finance";

type Opt = { value: string; label: string };

const METHODS: Opt[] = [
  { value: "bank_transfer", label: "Bank transfer" }, { value: "mobile_money", label: "Mobile Money" },
  { value: "cash", label: "Cash" }, { value: "cheque", label: "Cheque" }, { value: "other", label: "Other" },
];

export function ManualDonationForm({ projects }: { projects: Opt[] }) {
  return (
    <ActionForm action={recordManualDonation} submitLabel="Record donation (pending verification)" resetOnSuccess>
      {(e) => (
        <>
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="Donor name" name="donor_name" required error={e.donor_name} maxLength={120} />
            <TextField label="Amount (GHS)" name="amount" required inputMode="decimal" error={e.amount} placeholder="0.00" />
            <SelectField label="Method" name="method" required options={METHODS} placeholder="Select…" error={e.method} />
            <TextField label="Donor email" name="donor_email" type="email" error={e.donor_email} />
            <TextField label="Donor phone" name="donor_phone" type="tel" maxLength={30} />
            <TextField label="Date received" name="received_on" type="date" />
          </div>
          <SelectField label="Designation" name="project_id" options={projects} placeholder="General fund" />
          <TextArea label="Internal notes" name="notes" rows={2} maxLength={500} hint="e.g. bank statement line, MoMo transaction ID, receipt number." />
          <label className="flex items-center gap-3 text-sm text-slate-700">
            <input type="checkbox" name="is_anonymous" className="h-4 w-4 accent-teal-600" /> Donor wishes to remain anonymous
          </label>
        </>
      )}
    </ActionForm>
  );
}

export function BudgetForm({ projects }: { projects: Opt[] }) {
  return (
    <ActionForm action={createBudget} submitLabel="Create draft budget" resetOnSuccess>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Title" name="title" required maxLength={120} placeholder="e.g. Hearts of Hope — Q1 2027 outreach" />
        <SelectField label="Project" name="project_id" options={projects} placeholder="General / operations" />
        <TextField label="Amount (GHS)" name="amount" required inputMode="decimal" placeholder="0.00" />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="From" name="period_start" type="date" />
          <TextField label="To" name="period_end" type="date" />
        </div>
      </div>
      <TextArea label="Notes" name="notes" rows={2} maxLength={1000} />
    </ActionForm>
  );
}

export function ExpenditureForm({ projects, budgets }: { projects: Opt[]; budgets: Opt[] }) {
  return (
    <ActionForm action={submitExpenditure} submitLabel="Submit for approval" resetOnSuccess>
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField label="Description" name="description" required maxLength={200} />
        <TextField label="Amount (GHS)" name="amount" required inputMode="decimal" placeholder="0.00" />
        <TextField label="Date spent" name="spent_on" type="date" />
        <TextField label="Payee / vendor" name="payee" maxLength={120} />
        <TextField label="Category" name="category" maxLength={60} placeholder="e.g. food, supplies, transport" />
        <SelectField label="Project" name="project_id" options={projects} placeholder="General / operations" />
      </div>
      <SelectField label="Budget line" name="budget_id" options={budgets} placeholder="Not linked to a budget" />
      <div>
        <label htmlFor="receipt" className="label">Receipt <span className="font-normal text-slate-400">(JPG, PNG, WebP or PDF, max 5 MB — stored privately)</span></label>
        <input id="receipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"
          className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-teal-700" />
      </div>
    </ActionForm>
  );
}

export function FinancialReportForm() {
  return (
    <ActionForm action={prepareFinancialReport} submitLabel="Prepare report" resetOnSuccess>
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField label="Title" name="title" required maxLength={120} placeholder="e.g. Financial report — Q1 2027" />
        <TextField label="Period start" name="period_start" type="date" required />
        <TextField label="Period end" name="period_end" type="date" required />
      </div>
      <TextArea label="Notes" name="notes" rows={2} maxLength={1000} />
    </ActionForm>
  );
}
