"use client";

import { useFormAction } from "@/components/forms/fields";
import { updateEnquiry } from "@/app/admin/_actions/outreach";

const STATUSES = ["new", "in_review", "contacted", "active", "closed", "archived"];

export function EnquiryEditor({ kind, id, status, notes }: { kind: string; id: string; status: string; notes: string }) {
  const { state, onSubmit, pending } = useFormAction(updateEnquiry);
  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-wrap items-end gap-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <label className="text-sm">
        <span className="label">Status</span>
        <select name="status" defaultValue={status} className="input py-2">
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
      </label>
      <label className="min-w-[14rem] flex-1 text-sm">
        <span className="label">Internal notes</span>
        <input name="internal_notes" defaultValue={notes} maxLength={1000} className="input py-2" />
      </label>
      <button type="submit" disabled={pending} className="btn-navy btn-sm">{pending ? "Saving…" : "Save"}</button>
      {state.message && <span className={`text-xs ${state.ok ? "text-teal-700" : "text-red-600"}`}>{state.message}</span>}
    </form>
  );
}
