"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { submitContact, submitDonationRequest, submitPartnership, submitVolunteer, lookupDonation } from "@/app/(site)/actions";
import { partnershipTypes, preferredMethods, volunteerInterests } from "@/lib/validation";
import { ConsentField, FormAlert, SelectField, SpamProtection, SubmitButton, TextArea, TextField, useFormAction } from "./fields";

const privacyConsent = (
  <>I agree that GODS PLAN FOUNDATION may store and use the information I provide to respond to this enquiry, as described in the{" "}
    <Link href="/privacy" className="font-medium text-teal-700 underline">Privacy Policy</Link>.</>
);

function useResetOnSuccess(ok: boolean) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (ok) ref.current?.reset(); }, [ok]);
  return ref;
}

export function ContactForm() {
  const { state, onSubmit, pending } = useFormAction(submitContact);
  const ref = useResetOnSuccess(state.ok);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="relative space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="name" required autoComplete="name" error={e.name} maxLength={120} />
        <TextField label="Email" name="email" type="email" required autoComplete="email" error={e.email} maxLength={200} />
        <TextField label="Phone" name="phone" type="tel" autoComplete="tel" error={e.phone} maxLength={30} />
        <TextField label="Subject" name="subject" required error={e.subject} maxLength={150} />
      </div>
      <TextArea label="Message" name="message" required error={e.message} maxLength={4000} />
      <ConsentField error={e.consent}>{privacyConsent}</ConsentField>
      <SpamProtection />
      <FormAlert state={state} />
      <SubmitButton pending={pending}>Send message</SubmitButton>
    </form>
  );
}

export function VolunteerForm() {
  const { state, onSubmit, pending } = useFormAction(submitVolunteer);
  const ref = useResetOnSuccess(state.ok);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="relative space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="full_name" required autoComplete="name" error={e.full_name} maxLength={120} />
        <TextField label="Email" name="email" type="email" required autoComplete="email" error={e.email} />
        <TextField label="Phone" name="phone" type="tel" required autoComplete="tel" error={e.phone} maxLength={30} />
        <TextField label="Location (town / city)" name="location" required error={e.location} maxLength={120} />
      </div>
      <TextArea label="Skills" name="skills" rows={3} error={e.skills} maxLength={1000} hint="e.g. teaching, photography, logistics, IT, fundraising, healthcare" />
      <fieldset>
        <legend className="label">Areas of interest</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {volunteerInterests.map((i) => (
            <label key={i} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 has-[:checked]:border-teal-400 has-[:checked]:bg-teal-50">
              <input type="checkbox" name="interests" value={i} className="h-4 w-4 accent-teal-600" /> {i}
            </label>
          ))}
        </div>
        {e.interests && <p className="field-error">{e.interests}</p>}
      </fieldset>
      <TextField label="Availability" name="availability" required error={e.availability} maxLength={200} hint="e.g. weekends, school holidays, one Saturday a month" />
      <TextArea label="Why would you like to volunteer?" name="motivation" rows={3} error={e.motivation} maxLength={2000} />
      <ConsentField error={e.consent}>
        I agree that GODS PLAN FOUNDATION may store my details to process my volunteer registration and contact me about
        volunteering, as described in the <Link href="/privacy" className="font-medium text-teal-700 underline">Privacy Policy</Link>.
        I understand that volunteering with children may require additional safeguarding checks.
      </ConsentField>
      <SpamProtection />
      <FormAlert state={state} />
      <SubmitButton pending={pending}>Register as a volunteer</SubmitButton>
    </form>
  );
}

export function PartnershipForm() {
  const { state, onSubmit, pending } = useFormAction(submitPartnership);
  const ref = useResetOnSuccess(state.ok);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="relative space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Organisation name" name="organization" required autoComplete="organization" error={e.organization} maxLength={160} />
        <TextField label="Contact person" name="contact_person" required autoComplete="name" error={e.contact_person} maxLength={120} />
        <TextField label="Email" name="email" type="email" required autoComplete="email" error={e.email} />
        <TextField label="Phone" name="phone" type="tel" autoComplete="tel" error={e.phone} maxLength={30} />
      </div>
      <SelectField label="Partnership type" name="partnership_type" required options={partnershipTypes} placeholder="Select a partnership type" error={e.partnership_type} />
      <TextArea label="Message" name="message" required error={e.message} maxLength={4000} hint="Tell us about your organisation and how you would like to work together." />
      <ConsentField error={e.consent}>{privacyConsent}</ConsentField>
      <SpamProtection />
      <FormAlert state={state} />
      <SubmitButton className="btn-navy" pending={pending}>Send partnership enquiry</SubmitButton>
    </form>
  );
}

export function DonationRequestForm({ projects, defaultProject, currency }:
  { projects: { value: string; label: string }[]; defaultProject?: string; currency: string }) {
  const { state, onSubmit, pending } = useFormAction(submitDonationRequest);
  const ref = useResetOnSuccess(state.ok);
  const e = state.errors ?? {};
  return (
    <form ref={ref} onSubmit={onSubmit} className="relative space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" name="full_name" required autoComplete="name" error={e.full_name} maxLength={120} />
        <TextField label="Email" name="email" type="email" required autoComplete="email" error={e.email} maxLength={200} />
        <TextField label="Phone / WhatsApp" name="phone" type="tel" autoComplete="tel" error={e.phone} maxLength={30} />
        <SelectField label="How would you like to give?" name="preferred_method" required options={preferredMethods} placeholder="Select an option" error={e.preferred_method} />
        <TextField label={`Amount you plan to give (${currency})`} name="amount" inputMode="decimal" error={e.amount} maxLength={10} hint="Optional" />
        <SelectField label="Project" name="project" options={projects} placeholder="General fund (where most needed)" defaultValue={defaultProject ?? ""} error={e.project} />
      </div>
      <TextArea label="Message" name="message" error={e.message} maxLength={2000} hint="Optional — anything we should know." />
      <ConsentField error={e.consent}>
        I agree that GODS PLAN FOUNDATION may use these details to send me its payment information and acknowledge my gift, as described in the{" "}
        <Link href="/privacy" className="font-medium text-teal-700 underline">Privacy Policy</Link>.
      </ConsentField>
      <SpamProtection />
      <FormAlert state={state} />
      <SubmitButton className="btn-primary" pending={pending}>Send me the payment details</SubmitButton>
    </form>
  );
}

export function DonationLookupForm() {
  const { state, onSubmit, pending } = useFormAction(lookupDonation);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Donation reference" name="reference" required placeholder="GPF-20261210-…" maxLength={60} />
        <TextField label="Email used" name="email" type="email" required autoComplete="email" />
      </div>
      <FormAlert state={state} />
      <SubmitButton className="btn-outline" pending={pending}>Check status</SubmitButton>
    </form>
  );
}
