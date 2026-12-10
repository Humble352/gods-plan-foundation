"use client";

import { ActionForm } from "./ActionForm";
import { SelectField, TextArea, TextField, useFormAction } from "@/components/forms/fields";
import { saveContentSettings, saveManualDonationSettings } from "@/app/admin/_actions/settings";
import { inviteAdmin, updateAdmin } from "@/app/admin/_actions/users";
import { updatePassword } from "@/app/admin/_actions/auth";
import { ALL_ROLES, ROLE_LABELS, type AdminRole } from "@/lib/roles";
import type { ContactSettings, ManualDonationSettings, OrganisationSettings, SocialSettings } from "@/lib/content";

const roleOptions = ALL_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));

export function ContentSettingsForm({ contact, social, organisation }: { contact: ContactSettings; social: SocialSettings; organisation: OrganisationSettings }) {
  return (
    <ActionForm action={saveContentSettings} submitLabel="Save website settings">
      {(e) => (
        <>
          <h3 className="font-semibold text-navy-900">Official contact details</h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Email" name="contact_email" type="email" defaultValue={contact.email} error={e.contact_email} />
            <TextField label="Phone" name="contact_phone" defaultValue={contact.phone} />
            <TextField label="WhatsApp number" name="contact_whatsapp" defaultValue={contact.whatsapp} hint="International format, e.g. +233…" />
            <TextField label="Office hours" name="contact_office_hours" defaultValue={contact.office_hours} />
          </div>
          <TextArea label="Address" name="contact_address" rows={2} defaultValue={contact.address} />
          <h3 className="pt-2 font-semibold text-navy-900">Social media (https:// links)</h3>
          <div className="grid gap-5 sm:grid-cols-3">
            {(["facebook", "instagram", "x", "linkedin", "youtube", "tiktok"] as const).map((k) => (
              <TextField key={k} label={k === "x" ? "X (Twitter)" : k[0].toUpperCase() + k.slice(1)} name={`social_${k}`} type="url" defaultValue={social[k]} />
            ))}
          </div>
          <h3 className="pt-2 font-semibold text-navy-900">Organisation</h3>
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="Registration status" name="registration_status" defaultValue={organisation.registration_status} hint="Only enter verified, official status." />
            <TextField label="Registration number" name="registration_number" defaultValue={organisation.registration_number} />
            <TextField label="Country" name="country" defaultValue={organisation.country} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function ManualDonationSettingsForm({ value }: { value: ManualDonationSettings }) {
  return (
    <ActionForm action={saveManualDonationSettings} submitLabel="Save & publish payment details">
      <div className="space-y-4 rounded-xl border border-slate-200 p-5">
        <label className="flex items-center gap-3 font-semibold text-navy-900">
          <input type="checkbox" name="bank_enabled" defaultChecked={value.bank.enabled} className="h-4 w-4 accent-teal-600" /> Show bank transfer details
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Bank name" name="bank_name" defaultValue={value.bank.bank_name} />
          <TextField label="Account name" name="bank_account_name" defaultValue={value.bank.account_name} />
          <TextField label="Account number" name="bank_account_number" defaultValue={value.bank.account_number} />
          <TextField label="Branch" name="bank_branch" defaultValue={value.bank.branch} />
          <TextField label="SWIFT / BIC" name="bank_swift" defaultValue={value.bank.swift} />
        </div>
      </div>
      <div className="space-y-4 rounded-xl border border-slate-200 p-5">
        <label className="flex items-center gap-3 font-semibold text-navy-900">
          <input type="checkbox" name="momo_enabled" defaultChecked={value.momo.enabled} className="h-4 w-4 accent-teal-600" /> Show Mobile Money details
        </label>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Network" name="momo_network" defaultValue={value.momo.network} placeholder="e.g. MTN MoMo" />
          <TextField label="Account name" name="momo_account_name" defaultValue={value.momo.account_name} />
          <TextField label="Number" name="momo_number" defaultValue={value.momo.number} />
        </div>
      </div>
      <TextArea label="Other approved donation methods" name="other" rows={3} defaultValue={value.other} maxLength={1000} />
      <TextField label="Payment reference instructions" name="reference_instructions" defaultValue={value.reference_instructions} maxLength={300} />
      <label className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        <input type="checkbox" name="confirm_official" className="mt-0.5 h-4 w-4 accent-teal-600" />
        I confirm these are the foundation&apos;s official accounts (not personal accounts) and the details are correct.
      </label>
    </ActionForm>
  );
}

export function InviteAdminForm() {
  return (
    <ActionForm action={inviteAdmin} submitLabel="Send invitation" resetOnSuccess>
      {(e) => (
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Full name" name="full_name" required error={e.full_name} />
          <TextField label="Email" name="email" type="email" required error={e.email} />
          <SelectField label="Role" name="role" required options={roleOptions} placeholder="Select a role" error={e.role} />
        </div>
      )}
    </ActionForm>
  );
}

export function AdminAccessRow({ userId, role, isActive }: { userId: string; role: AdminRole; isActive: boolean }) {
  const { state, onSubmit, pending } = useFormAction(updateAdmin);
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="user_id" value={userId} />
      <select name="role" defaultValue={role} className="input w-auto py-1.5 text-sm" aria-label="Role">
        {roleOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={isActive} className="h-4 w-4 accent-teal-600" /> Active</label>
      <button className="btn-outline btn-sm" disabled={pending}>{pending ? "…" : "Update"}</button>
      {state.message && <span className={`text-xs ${state.ok ? "text-teal-700" : "text-red-600"}`}>{state.message}</span>}
    </form>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={updatePassword} submitLabel="Update password" resetOnSuccess>
      {(e) => (
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="New password" name="password" type="password" required autoComplete="new-password" error={e.password} hint="At least 12 characters, with lowercase and uppercase letters and a number." />
          <TextField label="Confirm new password" name="confirm" type="password" required autoComplete="new-password" error={e.confirm} />
        </div>
      )}
    </ActionForm>
  );
}
