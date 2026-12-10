import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/env";

let cached: SupabaseClient | null = null;

/**
 * Service-role client. BYPASSES Row Level Security — server-only.
 * Use solely for: storing validated public form submissions, recording
 * Paystack-verified payments, uploads after an explicit role check, and
 * inviting admin users.
 */
export function createServiceClient(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !key) throw new Error("Supabase service role is not configured");
  if (!cached) {
    cached = createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return cached;
}

export const isServiceConfigured = () => Boolean(supabaseUrl && process.env.SUPABASE_SERVICE_ROLE_KEY);
