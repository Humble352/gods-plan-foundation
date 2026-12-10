import "server-only";
import type { AdminContext } from "@/lib/auth";

export async function getDirectory(supabase: AdminContext["supabase"]) {
  const { data } = await supabase.rpc("admin_directory");
  const map = new Map<string, string>();
  for (const r of (data ?? []) as { user_id: string; full_name: string }[]) map.set(r.user_id, r.full_name);
  return (id: string | null | undefined) => (id ? map.get(id) ?? "Former officer" : "—");
}
