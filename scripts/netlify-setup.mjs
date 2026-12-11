// One-time Netlify setup (site + environment variables), run from a terminal where `netlify login` was done.
//
//   node scripts/netlify-setup.mjs [site-name]
//
// - Finds or creates the Netlify site (default name: gods-plan-foundation).
// - Copies the production environment variables from .env.local into Netlify
//   (values are sent over HTTPS to Netlify's API and never printed).
//   SUPABASE_DB_PASSWORD is deliberately NOT copied: the website never needs it.
// - Links this folder to the site and asks Netlify to rebuild from GitHub (main).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const wanted = process.argv[2] || "gods-plan-foundation";

// Calls the Netlify API through the CLI, which holds the login (in the OS credential store).
// Output is captured, never printed, because request bodies contain secret values.
// Prefer an already-downloaded netlify-cli (npx cache) and run it directly with node:
// much faster than npx for every call, and no shell quoting of arguments.
function findLocalCli() {
  const cache = join(process.env.LOCALAPPDATA || join(process.env.HOME || "", ".npm"), process.env.LOCALAPPDATA ? "npm-cache" : "", "_npx");
  if (!existsSync(cache)) return null;
  for (const d of readdirSync(cache)) {
    const run = join(cache, d, "node_modules", "netlify-cli", "bin", "run.js");
    if (existsSync(run)) return run;
  }
  return null;
}
const localCli = findLocalCli();
function quote(a) { return process.platform === "win32" ? `"${a.replace(/"/g, '\\"')}"` : `'${a.replace(/'/g, "'\\''")}'`; }
function cli(args, { capture = true } = {}) {
  const opts = { cwd: root, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit", maxBuffer: 64 * 1024 * 1024 };
  return localCli
    ? spawnSync(process.execPath, [localCli, ...args], opts)
    : spawnSync(`npx --yes netlify-cli ${args.map(quote).join(" ")}`, { ...opts, shell: true });
}
async function api(method, data) {
  const r = cli(["api", method, "--data", JSON.stringify(data ?? {})]);
  const out = (r.stdout || "").trim();
  if (r.status !== 0) {
    const msg = (r.stderr || out).replace(/\s+/g, " ");
    const err = new Error(`${method} failed: ${msg.slice(0, 300)}`); err.status = /422/.test(msg) ? 422 : undefined; throw err;
  }
  const i = out.search(/[[{]/);
  return i >= 0 ? JSON.parse(out.slice(i)) : null;
}

const env = Object.fromEntries(readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));

// 1. Site
const sites = await api("listSites", { filter: "all", per_page: 100 });
let site = sites.find((s) => s.name === wanted);
if (site) console.log(`Using existing Netlify site: ${site.name}`);
else {
  for (const name of [wanted, `${wanted}-gh`, `${wanted}-org`]) {
    try { site = await api("createSite", { body: { name } }); break; }
    catch (e) { if (e.status !== 422) throw e; }
  }
  if (!site) throw new Error("Could not create the site: names are taken. Pass another name.");
  console.log(`Created Netlify site: ${site.name}`);
}
const siteUrl = site.ssl_url || `https://${site.name}.netlify.app`;

// 2. Environment variables (production values)
const vars = {
  NEXT_PUBLIC_SITE_URL: { value: env.CUSTOM_SITE_URL || siteUrl },
  NEXT_PUBLIC_SUPABASE_URL: { value: env.NEXT_PUBLIC_SUPABASE_URL },
  NEXT_PUBLIC_SUPABASE_ANON_KEY: { value: env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  SUPABASE_SERVICE_ROLE_KEY: { value: env.SUPABASE_SERVICE_ROLE_KEY, secret: true },
  RATE_LIMIT_SALT: { value: env.RATE_LIMIT_SALT, secret: true },
  TRUST_CLOUDFLARE_IP: { value: "false" },
  PAYSTACK_CURRENCY: { value: env.PAYSTACK_CURRENCY || "GHS" },
};
for (const [k, v] of Object.entries(vars)) if (!v.value) throw new Error(`${k} is missing from .env.local`);

const ids = { account_id: site.account_id, site_id: site.id };
const existing = new Set(((await api("getEnvVars", ids)) ?? []).map((e) => e.key));
for (const [key, { value, secret }] of Object.entries(vars)) {
  if (existing.has(key)) await api("deleteEnvVar", { ...ids, key });
  // No scopes: choosing scopes needs a paid plan; without them a variable applies everywhere.
  const entry = { key, values: [{ value, context: "all" }] };
  try { await api("createEnvVars", { ...ids, body: [secret ? { ...entry, is_secret: true } : entry] }); }
  catch (e) {
    if (!secret) throw e; // secret flag may need a paid plan: store as a normal (still private) variable
    await api("createEnvVars", { ...ids, body: [entry] });
  }
  console.log(`  set ${key}`);
}

// 3. Link this folder and start a fresh build on Netlify's servers.
// (A local `netlify deploy --build` fails on Windows; Netlify builds every push to main
// from GitHub anyway, so we only ask it to rebuild so new env values take effect.)
mkdirSync(join(root, ".netlify"), { recursive: true });
writeFileSync(join(root, ".netlify", "state.json"), JSON.stringify({ siteId: site.id }, null, 2));
await api("createSiteBuild", { site_id: site.id });
console.log(`\nRebuild started. It will be live at ${siteUrl} in a few minutes.`);
