"use client";

import Script from "next/script";
import { startTransition, useActionState, useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { initialFormState, type FormState } from "@/lib/validation";

type Base = { label: string; name: string; error?: string; hint?: string; required?: boolean };

function Wrap({ label, name, error, hint, required, children }: Base & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label} {required ? <span className="text-red-500" aria-hidden>*</span> : <span className="font-normal text-slate-400">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${name}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && <p id={`${name}-error`} className="field-error" role="alert">{error}</p>}
    </div>
  );
}

const describedBy = (name: string, error?: string, hint?: string) =>
  error ? `${name}-error` : hint ? `${name}-hint` : undefined;

export function TextField({ label, name, error, hint, required, ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Wrap {...{ label, name, error, hint, required }}>
      <input id={name} name={name} required={required} aria-invalid={!!error} aria-describedby={describedBy(name, error, hint)} className="input" {...rest} />
    </Wrap>
  );
}

export function TextArea({ label, name, error, hint, required, ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrap {...{ label, name, error, hint, required }}>
      <textarea id={name} name={name} required={required} rows={5} aria-invalid={!!error} aria-describedby={describedBy(name, error, hint)} className="input" {...rest} />
    </Wrap>
  );
}

export function SelectField({ label, name, error, hint, required, options, placeholder, ...rest }:
  Base & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly (string | { value: string; label: string })[]; placeholder?: string }) {
  return (
    <Wrap {...{ label, name, error, hint, required }}>
      <select id={name} name={name} required={required} aria-invalid={!!error} aria-describedby={describedBy(name, error, hint)} className="input" {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => typeof o === "string"
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}

export function ConsentField({ name = "consent", error, children }: { name?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
        <input type="checkbox" name={name} required className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-teal-600" aria-invalid={!!error} />
        <span>{children}</span>
      </label>
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}

/** Honeypot + timing field + optional Cloudflare Turnstile. */
export function SpamProtection() {
  const [ts, setTs] = useState("");
  useEffect(() => setTs(String(Date.now())), []);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  return (
    <>
      <input type="hidden" name="_ts" value={ts} />
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {siteKey && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile" data-sitekey={siteKey} data-theme="light" />
        </>
      )}
    </>
  );
}

/**
 * useActionState + an onSubmit handler. Unlike passing the action to <form action>,
 * this does NOT reset the form after submission, so users keep their input when
 * validation fails. Call `reset` yourself on success.
 */
export function useFormAction(action: (state: FormState, form: FormData) => Promise<FormState>) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
  return { state, onSubmit, pending };
}

export function SubmitButton({ children, className = "btn-primary", pending: pendingProp }: { children: ReactNode; className?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function FormAlert({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <div role={state.ok ? "status" : "alert"}
      className={`flex gap-3 rounded-xl border p-4 text-sm ${state.ok ? "border-teal-200 bg-teal-50 text-teal-900" : "border-red-200 bg-red-50 text-red-800"}`}>
      {state.ok ? <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> : <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />}
      <p>{state.message}</p>
    </div>
  );
}
