// Read-only: shows the latest Netlify deploys of the site (run where `netlify login` was done).
// Usage: node scripts/netlify-deploys.mjs [--rebuild]   (--rebuild asks Netlify to rebuild the latest commit)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE_ID = "920d243d-9874-4db5-a7be-129ee572b7a2";

function findLocalCli() {
  const cache = join(process.env.LOCALAPPDATA || "", "npm-cache", "_npx");
  if (!existsSync(cache)) return null;
  for (const d of readdirSync(cache)) {
    const run = join(cache, d, "node_modules", "netlify-cli", "bin", "run.js");
    if (existsSync(run)) return run;
  }
  return null;
}
const localCli = findLocalCli();
function api(method, data) {
  const args = ["api", method, "--data", JSON.stringify(data)];
  const opts = { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 };
  const r = localCli
    ? spawnSync(process.execPath, [localCli, ...args], opts)
    : spawnSync(`npx --yes netlify-cli api ${method} --data "${JSON.stringify(data).replace(/"/g, '\\"')}"`, { ...opts, shell: true });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || "").slice(0, 300));
  const out = r.stdout.trim();
  return JSON.parse(out.slice(out.search(/[[{]/)));
}

const site = api("getSite", { site_id: SITE_ID });
if (process.argv.includes("--rebuild")) {
  const b = api("createSiteBuild", { site_id: SITE_ID });
  console.log(`Rebuild requested (${b.id ? "ok" : "no id returned"}).`);
}
// Which sign-in methods the Netlify account is connected to (no emails or tokens shown).
const me = api("getCurrentUser", {});
const accountInfo = `netlify login providers: ${JSON.stringify(me.login_providers ?? null)} | connected accounts: ${JSON.stringify(Object.keys(me.connected_accounts ?? {}))}`;
const deploys = api("listSiteDeploys", { site_id: SITE_ID, per_page: 6 });
const lines = [
  accountInfo,
  `repo: ${site.build_settings?.repo_url ?? "NOT LINKED"} (${site.build_settings?.repo_branch ?? "-"}) | auto-builds stopped: ${site.build_settings?.stop_builds ?? false}`,
  ...deploys.map((d) => `${d.created_at} | ${d.state} | ${d.context} | ${(d.commit_ref || "").slice(0, 7)} | ${(d.title || "").slice(0, 60)} | ${(d.error_message || "").slice(0, 160)}`),
];
console.log(lines.join("\n"));
writeFileSync(join(root, ".netlify", "deploys.txt"), lines.join("\n") + "\n");
console.log("\nDone. You can go back to the chat.");
