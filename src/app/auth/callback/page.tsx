"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";

/**
 * Landing page for links in Supabase's default emails (invites, password resets).
 * Those links put the session tokens in the URL fragment (#access_token=…), which
 * never reaches the server, so the session has to be stored from the browser.
 * Also accepts ?code= (PKCE) and ?token_hash=&type= (custom templates).
 */
export default function AuthCallbackPage() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    (async () => {
      const url = new URL(window.location.href);
      const nextParam = url.searchParams.get("next") ?? "/admin";
      const next = nextParam.startsWith("/admin") ? nextParam : "/admin"; // no open redirects
      const hash = new URLSearchParams(url.hash.slice(1));
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type") as EmailOtpType | null;

      // Remove tokens from the address bar and history before doing anything else.
      window.history.replaceState(null, "", url.pathname);

      const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
        auth: { detectSessionInUrl: false },
      });

      let ok = false;
      try {
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");
        if (hash.get("error")) ok = false;
        else if (accessToken && refreshToken) {
          ok = !(await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })).error;
        } else if (code) {
          ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
        } else if (tokenHash && type) {
          ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
        }
      } catch {
        ok = false;
      }

      if (ok) window.location.replace(`${next}?welcome=1`);
      else {
        setFailed(true);
        window.location.replace("/admin/login?link=invalid");
      }
    })();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <p className="text-sm text-slate-600" role="status">
        {failed ? "That link is invalid or has expired." : "Signing you in securely…"}
      </p>
    </main>
  );
}
