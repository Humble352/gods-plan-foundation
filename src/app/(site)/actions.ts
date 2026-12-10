"use server";

import { finalizeDonation } from "@/lib/donations";
import { siteUrl } from "@/lib/env";
import { toMinor } from "@/lib/money";
import { initializeTransaction, isPaystackConfigured, paystackCurrency } from "@/lib/paystack";
import { passesSpamChecks, rateLimit } from "@/lib/security";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/admin";
import {
  contactSchema, donationRequestSchema, donationSchema, formToObject, partnershipSchema, volunteerSchema, zodErrors, type FormState,
} from "@/lib/validation";

const NOT_CONFIGURED: FormState = {
  ok: false,
  message: "Online submissions are not yet enabled on this website. Please try again later or contact us directly.",
};
const SPAM: FormState = { ok: false, message: "We could not verify your submission. Please wait a moment and try again." };
const TOO_MANY: FormState = { ok: false, message: "Too many submissions from your connection. Please try again later." };
const FAILED: FormState = { ok: false, message: "We could not save your submission. Please try again shortly." };

export async function submitContact(_: FormState, form: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", errors: zodErrors(parsed.error) };
  if (!(await passesSpamChecks(form))) return SPAM;
  if (!(await rateLimit("contact", 5, 3600))) return TOO_MANY;
  if (!isServiceConfigured()) return NOT_CONFIGURED;
  const { error } = await createServiceClient().from("contact_messages").insert(parsed.data);
  if (error) { console.error("[contact]", error.message); return FAILED; }
  return { ok: true, message: "Thank you — your message has been received. A member of our team will respond as soon as possible." };
}

export async function submitVolunteer(_: FormState, form: FormData): Promise<FormState> {
  const parsed = volunteerSchema.safeParse(formToObject(form, ["interests"]));
  if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", errors: zodErrors(parsed.error) };
  if (!(await passesSpamChecks(form))) return SPAM;
  if (!(await rateLimit("volunteer", 3, 3600))) return TOO_MANY;
  if (!isServiceConfigured()) return NOT_CONFIGURED;
  const { error } = await createServiceClient().from("volunteers").insert({ ...parsed.data, consent: true });
  if (error) { console.error("[volunteer]", error.message); return FAILED; }
  return { ok: true, message: "Thank you for offering to volunteer! Our team will review your registration and get in touch." };
}

export async function submitPartnership(_: FormState, form: FormData): Promise<FormState> {
  const parsed = partnershipSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", errors: zodErrors(parsed.error) };
  if (!(await passesSpamChecks(form))) return SPAM;
  if (!(await rateLimit("partner", 3, 3600))) return TOO_MANY;
  if (!isServiceConfigured()) return NOT_CONFIGURED;
  const { error } = await createServiceClient().from("partnership_enquiries").insert({ ...parsed.data, consent: true });
  if (error) { console.error("[partnership]", error.message); return FAILED; }
  return { ok: true, message: "Thank you for your interest in partnering with us. Our Director of Partnerships will be in touch." };
}

/** A donor asks to receive the foundation's bank / Mobile Money details privately. */
export async function submitDonationRequest(_: FormState, form: FormData): Promise<FormState> {
  const parsed = donationRequestSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", errors: zodErrors(parsed.error) };
  if (!(await passesSpamChecks(form))) return SPAM;
  if (!(await rateLimit("donreq", 3, 3600))) return TOO_MANY;
  if (!isServiceConfigured()) return NOT_CONFIGURED;
  const sb = createServiceClient();
  const { amount, project, ...rest } = parsed.data;
  let projectId: string | null = null;
  if (project) {
    const { data } = await sb.from("projects").select("id").eq("slug", project).eq("is_published", true).maybeSingle();
    projectId = data?.id ?? null;
  }
  const { error } = await sb.from("donation_requests").insert({
    ...rest, consent: true, project_id: projectId,
    amount_minor: amount ? toMinor(amount) : null, currency: paystackCurrency(),
  });
  if (error) { console.error("[donation-request]", error.message); return FAILED; }
  return { ok: true, message: "Thank you! Our finance team will send you the foundation's official payment details shortly. Please only pay into accounts confirmed by the foundation." };
}

/**
 * Creates a PENDING donation record, then starts a Paystack checkout.
 * The donation only becomes "successful" after server-side verification
 * (thank-you page and/or webhook) — never because the user was redirected back.
 */
export async function startDonation(_: FormState, form: FormData): Promise<FormState> {
  const parsed = donationSchema.safeParse(formToObject(form));
  if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", errors: zodErrors(parsed.error) };
  if (!(await passesSpamChecks(form))) return SPAM;
  if (!(await rateLimit("donate", 10, 3600))) return TOO_MANY;
  if (!isServiceConfigured() || !isPaystackConfigured()) {
    return { ok: false, message: "Online card and Mobile Money donations are being set up. Please use the bank transfer or Mobile Money details on this page in the meantime." };
  }

  const d = parsed.data;
  const amountMinor = toMinor(d.amount);
  if (!amountMinor) return { ok: false, message: "Enter a valid amount.", errors: { amount: "Enter a valid amount" } };

  const db = createServiceClient();
  let projectId: string | null = null;
  let projectTitle = "General fund";
  if (d.project) {
    const { data: proj } = await db.from("projects").select("id, title, accepts_donations")
      .eq("slug", d.project).eq("is_published", true).maybeSingle();
    if (proj?.accepts_donations) { projectId = proj.id; projectTitle = proj.title; }
  }

  const currency = paystackCurrency();
  const { data: ref, error: refErr } = await db.rpc("gen_reference", { prefix: "GPF" });
  const reference = !refErr && typeof ref === "string" ? ref : `GPF-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const { error: insErr } = await db.from("donations").insert({
    reference, provider: "paystack", status: "pending", amount_minor: amountMinor, currency,
    project_id: projectId, donor_name: d.donor_name, donor_email: d.email, donor_phone: d.phone,
    is_anonymous: d.is_anonymous, consent_updates: d.consent_updates, donor_message: d.message,
  });
  if (insErr) { console.error("[donate] insert", insErr.message); return FAILED; }

  try {
    const init = await initializeTransaction({
      email: d.email, amountMinor, currency, reference,
      callbackUrl: `${siteUrl}/donate/thank-you`,
      metadata: {
        project: projectTitle,
        custom_fields: [{ display_name: "Designation", variable_name: "designation", value: projectTitle }],
      },
    });
    return { ok: true, message: "Redirecting you to our secure payment page…", redirectTo: init.authorization_url };
  } catch (e) {
    console.error("[donate] init", e);
    await db.from("donations").update({ status: "failed", notes: "Checkout could not be initialised" }).eq("reference", reference);
    return { ok: false, message: "We could not start the secure checkout. Please try again, or use the bank transfer / Mobile Money option." };
  }
}

/** Donor self-service: look up a donation by reference AND email (both must match). */
export async function lookupDonation(_: FormState, form: FormData): Promise<FormState> {
  const reference = String(form.get("reference") ?? "").trim().toUpperCase();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[A-Z0-9-]{6,60}$/.test(reference) || !/^\S+@\S+\.\S+$/.test(email)) {
    return { ok: false, message: "Enter your donation reference and the email address you used." };
  }
  if (!(await rateLimit("lookup", 10, 3600))) return TOO_MANY;
  if (!isServiceConfigured()) return NOT_CONFIGURED;
  const db = createServiceClient();
  const { data } = await db.from("donations").select("reference, status, provider, donor_email, amount_minor, currency, created_at")
    .eq("reference", reference).maybeSingle();
  if (!data || (data.donor_email ?? "").toLowerCase() !== email) {
    return { ok: false, message: "No donation matches that reference and email address." };
  }
  let status = data.status as string;
  if (status === "pending" && data.provider === "paystack" && isPaystackConfigured()) {
    status = (await finalizeDonation(reference, "callback")).state;
  }
  const amount = new Intl.NumberFormat("en-GH", { style: "currency", currency: data.currency }).format(Number(data.amount_minor) / 100);
  const label: Record<string, string> = {
    successful: "confirmed — thank you!", pending: "still pending confirmation", failed: "not completed",
    abandoned: "not completed", rejected: "not confirmed", refunded: "refunded", mismatch: "under review", error: "temporarily unavailable",
  };
  return { ok: status === "successful", message: `Donation ${reference} of ${amount} is ${label[status] ?? status}.` };
}

