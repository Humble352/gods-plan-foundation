"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, friendlyDbError } from "@/lib/auth";
import type { FormState } from "@/lib/validation";
import { fail, guard, isUuid, ok, optStr, str } from "./helpers";

const TABLES = { volunteers: "volunteers", partnerships: "partnership_enquiries", messages: "contact_messages", donationRequests: "donation_requests" } as const;
const PATHS = { volunteers: "volunteers", partnerships: "partnerships", messages: "messages", donationRequests: "donation-requests" } as const;
const HANDLE = { volunteers: "outreach", partnerships: "outreach", messages: "outreach", donationRequests: "donationRequestsHandle" } as const;
const STATUSES = ["new", "in_review", "contacted", "active", "closed", "archived"];

export async function updateEnquiry(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const kind = str(form, "kind") as keyof typeof TABLES;
    const id = str(form, "id");
    const status = str(form, "status");
    if (!(kind in TABLES) || !isUuid(id) || !STATUSES.includes(status)) return fail("Invalid request.");
    const { supabase } = await assertPermission(HANDLE[kind]);
    const { error } = await supabase.from(TABLES[kind])
      .update({ status, internal_notes: optStr(form, "internal_notes") }).eq("id", id);
    if (error) return fail(friendlyDbError(error));
    revalidatePath(`/admin/${PATHS[kind]}`);
    return ok("Saved.");
  });
}

export async function deleteEnquiry(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("users"); // super_admin only (data-subject deletion requests)
    const kind = str(form, "kind") as keyof typeof TABLES;
    const id = str(form, "id");
    if (!(kind in TABLES) || !isUuid(id)) return fail("Invalid request.");
    const { error } = await supabase.from(TABLES[kind]).delete().eq("id", id);
    if (error) return fail(friendlyDbError(error));
    revalidatePath(`/admin/${PATHS[kind]}`);
    return ok("Deleted permanently.");
  });
}
