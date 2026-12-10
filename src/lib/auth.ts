import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";
import { can, type AdminRole, type Permission } from "@/lib/roles";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createSessionClient>>;
  userId: string;
  email: string;
  profile: { full_name: string; role: AdminRole; is_active: boolean };
};

/** Returns the signed-in, ACTIVE admin, or null. Uses getUser() which validates the JWT with Supabase. */
export const getAdmin = cache(async (): Promise<AdminContext | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createSessionClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("admin_profiles").select("full_name, role, is_active").eq("user_id", user.id).maybeSingle();
  if (!profile || !profile.is_active) return null;
  return { supabase, userId: user.id, email: user.email ?? "", profile: profile as AdminContext["profile"] };
});

/** For pages: redirects to login when not an admin, or to the dashboard when lacking permission. */
export async function requireAdmin(permission?: Permission): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !can(admin.profile.role, permission)) redirect("/admin?denied=1");
  return admin;
}

export class AuthError extends Error {}

/** For server actions: throws instead of redirecting. */
export async function assertPermission(permission?: Permission): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) throw new AuthError("Your session has expired. Please sign in again.");
  if (permission && !can(admin.profile.role, permission)) throw new AuthError("You do not have permission to do that.");
  return admin;
}

/** Only our own database exceptions (P0001) are safe to show; everything else is generic. */
export function friendlyDbError(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return "Something went wrong. Please try again.";
  if (error.code === "P0001" && error.message) return error.message;
  if (error.code === "23505") return "That entry already exists (duplicate value, e.g. the URL slug).";
  if (error.code === "23514") return "Some values are not allowed. Check consent/safeguarding requirements and try again.";
  if (error.code === "42501") return "You do not have permission to do that.";
  console.error("[db]", error);
  return "Something went wrong. Please try again.";
}
