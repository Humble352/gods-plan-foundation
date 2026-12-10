"use server";

import { revalidatePath } from "next/cache";
import { assertPermission, friendlyDbError } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { ALL_ROLES, type AdminRole } from "@/lib/roles";
import { createServiceClient } from "@/lib/supabase/admin";
import type { FormState } from "@/lib/validation";
import { bool, fail, guard, isUuid, ok, str } from "./helpers";

export async function inviteAdmin(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("users");
    const email = str(form, "email").toLowerCase();
    const fullName = str(form, "full_name");
    const role = str(form, "role") as AdminRole;
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Enter a valid email.", { email: "Invalid email" });
    if (fullName.length < 2) return fail("Enter the person's name.", { full_name: "Required" });
    if (!ALL_ROLES.includes(role)) return fail("Choose a role.", { role: "Required" });

    const admin = createServiceClient();
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/admin/account`,
      data: { full_name: fullName },
    });
    if (error || !data.user) {
      return fail(error?.message?.toLowerCase().includes("already") ? "A user with that email already exists." : "The invitation could not be sent.");
    }
    // Profile insert runs under the inviter's session → RLS confirms they are a super_admin.
    const { error: pErr } = await supabase.from("admin_profiles").insert({ user_id: data.user.id, full_name: fullName, email, role });
    if (pErr) return fail(friendlyDbError(pErr));
    revalidatePath("/admin/users");
    return ok(`Invitation sent to ${email}. They will set their own password from the email link.`);
  });
}

export async function updateAdmin(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission("users");
    const userId = str(form, "user_id");
    const role = str(form, "role") as AdminRole;
    if (!isUuid(userId) || !ALL_ROLES.includes(role)) return fail("Invalid request.");
    const { error } = await supabase.from("admin_profiles").update({ role, is_active: bool(form, "is_active") }).eq("user_id", userId);
    if (error) return fail(friendlyDbError(error));
    revalidatePath("/admin/users");
    return ok("Access updated.");
  });
}
