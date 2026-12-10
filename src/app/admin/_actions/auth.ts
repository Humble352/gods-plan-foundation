"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { siteUrl, isSupabaseConfigured } from "@/lib/env";
import { rateLimit } from "@/lib/security";
import { createSessionClient } from "@/lib/supabase/server";
import { assertPermission } from "@/lib/auth";
import type { FormState } from "@/lib/validation";
import { fail, guard, ok, str } from "./helpers";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return fail("The admin system is not configured yet. See README → Supabase setup.");
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!z.string().email().safeParse(email).success || password.length < 1) return fail("Enter your email and password.");
  if (!(await rateLimit("login", 8, 900))) return fail("Too many sign-in attempts. Please wait 15 minutes and try again.");

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return fail("Invalid email or password.");

  const { data: profile } = await supabase.from("admin_profiles").select("is_active").eq("user_id", data.user.id).maybeSingle();
  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return fail("This account does not have access to the administration area.");
  }
  redirect("/admin");
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const supabase = await createSessionClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return fail("The admin system is not configured yet.");
  const email = str(form, "email").toLowerCase();
  if (!z.string().email().safeParse(email).success) return fail("Enter a valid email address.");
  if (!(await rateLimit("reset", 3, 3600))) return fail("Too many requests. Please try again later.");
  const supabase = await createSessionClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl}/auth/callback?next=/admin/account` });
  // Same response whether or not the account exists (prevents account enumeration).
  return ok("If that email belongs to an administrator, a password reset link has been sent.");
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  return guard(async () => {
    const { supabase } = await assertPermission();
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < 12) return fail("Use at least 12 characters.", { password: "Use at least 12 characters" });
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password))
      return fail("Include lowercase and uppercase letters and a number.", { password: "Include lowercase, uppercase and a number" });
    if (password !== confirm) return fail("Passwords do not match.", { confirm: "Passwords do not match" });
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("same")) return fail("Choose a password you have not used before.");
      if (m.includes("reauthenticat") || m.includes("recent")) return fail("For security, sign out and sign in again (or use a reset link) before changing your password.");
      if (m.includes("weak") || m.includes("pwned") || m.includes("password")) return fail("That password is too weak or has appeared in a data breach. Choose another.");
      return fail("Could not update password.");
    }
    return ok("Your password has been updated.");
  });
}
