"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { FormAlert, SubmitButton, useFormAction } from "@/components/forms/fields";
import { initialFormState, type FormState } from "@/lib/validation";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** Generic admin form: shows success/error message, field errors via render prop. */
export function ActionForm({
  action, children, submitLabel = "Save", resetOnSuccess = false, className = "space-y-5", submitClassName = "btn-primary",
}: {
  action: Action;
  children: ReactNode | ((errors: Record<string, string>) => ReactNode);
  submitLabel?: string;
  resetOnSuccess?: boolean;
  className?: string;
  submitClassName?: string;
}) {
  const { state, onSubmit, pending } = useFormAction(action);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok && resetOnSuccess) ref.current?.reset(); }, [state, resetOnSuccess]);
  return (
    <form ref={ref} onSubmit={onSubmit} className={className}>
      {typeof children === "function" ? children(state.errors ?? {}) : children}
      <FormAlert state={state} />
      <SubmitButton className={submitClassName} pending={pending}>{submitLabel}</SubmitButton>
    </form>
  );
}

/** Compact one-click action (approve, publish, delete…) with optional confirmation and note. */
export function InlineAction({
  action, fields, label, confirm, variant = "outline", withNote = false, notePlaceholder = "Note (optional)",
}: {
  action: Action;
  fields: Record<string, string>;
  label: string;
  confirm?: string;
  variant?: "primary" | "outline" | "danger" | "navy";
  withNote?: boolean;
  notePlaceholder?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const styles = {
    primary: "btn-primary", navy: "btn-navy", outline: "btn-outline",
    danger: "btn border border-red-200 bg-white text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <form
      action={formAction}
      onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
      className="inline-flex flex-col items-start gap-1"
    >
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="flex items-center gap-2">
        {withNote && <input name="note" placeholder={notePlaceholder} maxLength={300} className="input w-44 py-1.5 text-xs" />}
        <button type="submit" disabled={pending} className={`${styles} btn-sm`}>{pending ? "…" : label}</button>
      </div>
      {state.message && <span role={state.ok ? "status" : "alert"} className={`max-w-xs text-xs ${state.ok ? "text-teal-700" : "text-red-600"}`}>{state.message}</span>}
    </form>
  );
}
