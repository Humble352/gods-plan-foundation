"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, friendlyDbError } from "@/lib/auth";
import type { FormState } from "@/lib/validation";
import { bool, fail, guard, ok, str } from "./helpers";

const httpsOrEmpty = (v: string) => v === "" || /^https:\/\/[^\s]+$/.test(v);

function refreshAll() {
  ["/", "/contact", "/donate", "/about", "/privacy"].forEach((p) => revalidatePath(p));
  revalidatePath("/", "layout");
}

export async function saveContentSettings(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("content");
    const email = str(form, "contact_email");
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid contact email.", { contact_email: "Invalid email" });
    const social = Object.fromEntries(["facebook", "instagram", "x", "linkedin", "youtube", "tiktok"].map((k) => [k, str(form, `social_${k}`)]));
    const badSocial = Object.entries(social).find(([, v]) => !httpsOrEmpty(v));
    if (badSocial) return fail(`The ${badSocial[0]} link must start with https://`);

    const rows = [
      { key: "contact", is_public: true, updated_by: userId, value: {
        email, phone: str(form, "contact_phone"), whatsapp: str(form, "contact_whatsapp"),
        address: str(form, "contact_address"), office_hours: str(form, "contact_office_hours"),
      } },
      { key: "social", is_public: true, updated_by: userId, value: social },
      { key: "organisation", is_public: true, updated_by: userId, value: {
        registration_status: str(form, "registration_status"), registration_number: str(form, "registration_number"),
        country: str(form, "country") || "Ghana",
      } },
    ];
    const { error } = await supabase.from("site_settings").upsert(rows);
    if (error) return fail(friendlyDbError(error));
    refreshAll();
    return ok("Website settings saved.");
  });
}

export async function saveManualDonationSettings(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase, userId } = await assertPermission("financeSettings");
    if (!bool(form, "confirm_official")) {
      return fail("Please confirm these are the foundation's official accounts before publishing them.");
    }
    const value = {
      bank: {
        enabled: bool(form, "bank_enabled"), bank_name: str(form, "bank_name"), account_name: str(form, "bank_account_name"),
        account_number: str(form, "bank_account_number"), branch: str(form, "bank_branch"), swift: str(form, "bank_swift"),
      },
      momo: {
        enabled: bool(form, "momo_enabled"), network: str(form, "momo_network"),
        account_name: str(form, "momo_account_name"), number: str(form, "momo_number"),
      },
      other: str(form, "other").slice(0, 1000),
      reference_instructions: str(form, "reference_instructions").slice(0, 300),
    };
    const { error } = await supabase.from("site_settings")
      .upsert({ key: "finance.manual_donation", value, is_public: true, updated_by: userId });
    if (error) return fail(friendlyDbError(error));
    revalidatePath("/donate");
    return ok("Manual donation details saved and published on the Donate page. This change is recorded in the audit log.");
  });
}
