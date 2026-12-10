import { z } from "zod";

const clean = (max: number) =>
  z.string().trim().max(max).transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ""));

export const requiredText = (label: string, max = 200, min = 2) =>
  clean(max).pipe(z.string().min(min, `${label} is required`));
export const optionalText = (max = 500) =>
  clean(max).optional().transform((s) => (s ? s : null));

export const email = z.string().trim().toLowerCase().max(200).email("Enter a valid email address");
export const optionalPhone = z
  .string().trim().max(30)
  .refine((s) => s === "" || /^\+?[0-9 ()-]{7,20}$/.test(s), "Enter a valid phone number")
  .optional()
  .transform((s) => (s ? s : null));

export const consent = z
  .unknown()
  .refine((v) => v === "on" || v === "true" || v === true, { message: "Please confirm your consent to continue" });

export const contactSchema = z.object({
  name: requiredText("Name", 120),
  email,
  phone: optionalPhone,
  subject: requiredText("Subject", 150),
  message: requiredText("Message", 4000, 10),
  consent,
});

export const volunteerInterests = [
  "Hearts of Hope (orphanage outreach)",
  "Back-to-School Initiative",
  "Future Leaders mentorship",
  "Community Care Initiative",
  "Christmas Giving Project",
  "Fundraising & partnerships",
  "Media, photography & communications",
  "Logistics & event support",
] as const;

export const volunteerSchema = z.object({
  full_name: requiredText("Full name", 120),
  email,
  phone: requiredText("Phone", 30, 7).refine((s) => /^\+?[0-9 ()-]{7,20}$/.test(s), "Enter a valid phone number"),
  location: requiredText("Location", 120),
  skills: optionalText(1000),
  interests: z.array(z.enum(volunteerInterests)).max(volunteerInterests.length).default([]),
  availability: requiredText("Availability", 200),
  motivation: optionalText(2000),
  consent,
});

export const partnershipTypes = [
  "Corporate sponsorship",
  "Project funding",
  "In-kind donation (goods or services)",
  "Institutional / NGO collaboration",
  "School or educational partnership",
  "Media partnership",
  "Other",
] as const;

export const partnershipSchema = z.object({
  organization: requiredText("Organisation name", 160),
  contact_person: requiredText("Contact person", 120),
  email,
  phone: optionalPhone,
  partnership_type: z.enum(partnershipTypes, { message: "Choose a partnership type" }),
  message: requiredText("Message", 4000, 10),
  consent,
});

export const MIN_DONATION_GHS = 5;
export const MAX_DONATION_GHS = 1_000_000;

export const donationSchema = z.object({
  amount: z
    .string().trim()
    .refine((s) => /^\d{1,7}(\.\d{1,2})?$/.test(s), "Enter a valid amount")
    .refine((s) => Number(s) >= MIN_DONATION_GHS, `The minimum donation is GHS ${MIN_DONATION_GHS}`)
    .refine((s) => Number(s) <= MAX_DONATION_GHS, "For large gifts please contact us directly"),
  donor_name: requiredText("Name", 120),
  email,
  phone: optionalPhone,
  project: z.string().trim().max(80).optional().transform((s) => (s ? s : null)),
  is_anonymous: z.string().optional().transform((v) => v === "on"),
  consent_updates: z.string().optional().transform((v) => v === "on"),
  message: optionalText(500),
  consent,
});

export const preferredMethods = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "mobile_money", label: "Mobile Money" },
  { value: "either", label: "Either is fine" },
] as const;

export const donationRequestSchema = z.object({
  full_name: requiredText("Full name", 120),
  email,
  phone: optionalPhone,
  preferred_method: z.enum(["bank_transfer", "mobile_money", "either"], { message: "Choose how you would like to give" }),
  amount: z.string().trim().optional()
    .refine((s) => !s || /^\d{1,7}(\.\d{1,2})?$/.test(s), "Enter a valid amount, or leave it blank")
    .transform((s) => (s ? s : null)),
  project: z.string().trim().max(80).optional().transform((s) => (s ? s : null)),
  message: optionalText(2000),
  consent,
});

export type FormState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  redirectTo?: string;
};

export const initialFormState: FormState = { ok: false, message: "" };

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** FormData -> plain object; multi-value fields listed in `arrays` become arrays. */
export function formToObject(form: FormData, arrays: string[] = []) {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) {
    if (typeof v !== "string") continue;
    if (arrays.includes(k)) (obj[k] = (obj[k] as string[] | undefined) ?? []), (obj[k] as string[]).push(v);
    else obj[k] = v;
  }
  for (const a of arrays) obj[a] ??= [];
  return obj;
}
