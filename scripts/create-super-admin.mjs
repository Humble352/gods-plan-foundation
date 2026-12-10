// Creates (or promotes) the first Super Admin without sending any email.
//
//   node scripts/create-super-admin.mjs <email> "<Full Name>" [site-url]
//   node scripts/create-super-admin.mjs --ask "<Full Name>"     (prompts for the email)
//
// 1. Creates a confirmed Supabase Auth user with no password (or reuses an existing one).
// 2. Gives them an active super_admin profile.
// 3. Generates a one-time sign-in link and opens it in this computer's browser, where
//    the person chooses their own password on /admin/account.
// The link is never printed, so it cannot leak through logs or chat.
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));

let [email, fullName, siteArg] = process.argv.slice(2);
if (email === "--ask") {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  email = (await rl.question(`Email address for ${fullName}: `)).trim();
  const again = (await rl.question("Type it again to confirm: ")).trim();
  rl.close();
  if (email.toLowerCase() !== again.toLowerCase()) { console.error("The two entries do not match. Nothing was changed."); process.exit(1); }
}
if (!email || !/^\S+@\S+\.\S+$/.test(email) || !fullName) {
  console.error('Usage: node scripts/create-super-admin.mjs <email> "<Full Name>" [site-url]');
  process.exit(1);
}
const site = (siteArg || env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const normalised = email.toLowerCase();

// Find or create the auth user.
let userId;
for (let page = 1; !userId; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  userId = data.users.find((u) => u.email?.toLowerCase() === normalised)?.id;
  if (data.users.length < 200) break;
}
if (!userId) {
  const { data, error } = await admin.auth.admin.createUser({
    email: normalised, email_confirm: true, user_metadata: { full_name: fullName },
  });
  if (error) throw error;
  userId = data.user.id;
  console.log("Created the sign-in account.");
} else console.log("Sign-in account already exists; reusing it.");

// Give them an active super_admin profile (service role bypasses RLS; the audit trigger records it).
const { error: pErr } = await admin.from("admin_profiles").upsert(
  { user_id: userId, full_name: fullName, email: normalised, role: "super_admin", is_active: true },
  { onConflict: "user_id" },
);
if (pErr) throw pErr;
console.log("Super Admin role granted.");

// One-time link (valid ~1 hour) that signs them in and sends them to set a password.
const { data: link, error: lErr } = await admin.auth.admin.generateLink({
  type: "recovery", email: normalised, options: { redirectTo: `${site}/auth/callback?next=/admin/account` },
});
if (lErr) throw lErr;
const url = link.properties.action_link;
const opener = process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
  : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
spawn(opener[0], opener[1], { stdio: "ignore", detached: true }).unref();
console.log(`Opened a one-time sign-in link in your browser. Choose a password there (${site}/admin/account).`);
