// Checks RLS and the separation-of-duties rules.
//
// Local (default): applies the migrations to an in-memory Postgres (PGlite) with a
// minimal stub of Supabase's auth/storage schemas.        Usage: npm run test:db
//
// Remote (--remote): runs the same checks against the linked hosted Supabase
// database inside ONE transaction that is always rolled back, so no test users,
// donations or audit entries are left behind. Each check runs in a savepoint.
// Needs SUPABASE_DB_PASSWORD in .env.local and a linked project (supabase link).
//                                                          Usage: npm run test:db:remote
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const REMOTE = process.argv.includes("--remote");
const db = REMOTE ? await remoteDb() : new (await import("@electric-sql/pglite")).PGlite();

// Wraps a pg client so it looks like PGlite: query(), exec(), transaction().
// Everything runs inside one outer transaction; "transactions" become savepoints.
async function remoteDb() {
  const { default: pg } = await import("pg");
  const env = Object.fromEntries(readFileSync(join(root, ".env.local"), "utf8").split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  const pooler = readFileSync(join(root, "supabase", ".temp", "pooler-url"), "utf8").trim();
  const url = new URL(pooler);
  url.password = encodeURIComponent(env.SUPABASE_DB_PASSWORD);
  const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } });
  await client.connect();
  await client.query("begin");
  let n = 0;
  const savepoint = async (fn) => {
    const sp = `sp${++n}`;
    await client.query(`savepoint ${sp}`);
    try { const r = await fn(); await client.query(`release savepoint ${sp}`); return r; }
    catch (e) { await client.query(`rollback to savepoint ${sp}`); throw e; }
  };
  return {
    query: (sql, params) => savepoint(() => client.query(sql, params)),
    exec: (sql) => savepoint(() => client.query(sql)),
    transaction: (fn) => savepoint(async () => {
      const r = await fn({ query: (sql, params) => client.query(sql, params) });
      await client.query("reset role");
      return r;
    }),
    finish: async () => { await client.query("rollback"); await client.end(); },
  };
}
let passed = 0;
let failed = 0;

function ok(name) { passed++; console.log(`  ✓ ${name}`); }
function bad(name, err) { failed++; console.log(`  ✗ ${name}\n      ${err}`); }

async function expectOk(name, fn) {
  try { await fn(); ok(name); } catch (e) { bad(name, e.message); }
}
async function expectFail(name, fn, pattern) {
  try { await fn(); bad(name, "expected an error but the statement succeeded"); }
  catch (e) {
    if (pattern && !pattern.test(e.message)) bad(name, `wrong error: ${e.message}`);
    else ok(name);
  }
}

// Run a statement as a given Supabase role / user, inside a transaction.
async function as(role, userId, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
    await tx.query(`set local role ${role}`);
    return tx.query(sql, params);
  });
}

const U = {
  president: "00000000-0000-0000-0000-000000000001",
  content:   "00000000-0000-0000-0000-000000000002",
  outreach:  "00000000-0000-0000-0000-000000000003",
  treasurer: "00000000-0000-0000-0000-000000000004",
  finsec:    "00000000-0000-0000-0000-000000000005",
  auditor:   "00000000-0000-0000-0000-000000000006",
  stranger:  "00000000-0000-0000-0000-000000000007",
};

if (REMOTE) console.log("Testing the hosted database (all changes rolled back)…");
else {
console.log("Setting up Supabase stubs…");
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  -- Mirror hosted Supabase's generous defaults so the migrations must revoke them.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]);
`);

console.log("Applying migrations…");
const dir = join(root, "supabase", "migrations");
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  try { await db.exec(readFileSync(join(dir, f), "utf8")); ok(`migration ${f}`); }
  catch (e) { bad(`migration ${f}`, e.message); console.log("Aborting."); process.exit(1); }
}
}

// Real admins already in a hosted database (counted, then deactivated for the run;
// the outer transaction is rolled back so they are restored afterwards).
const realAdmins = REMOTE ? (await db.query("select count(*)::int n from public.admin_profiles")).rows[0].n : 0;

// Seed admin users
const roles = { president: "super_admin", content: "content_manager", outreach: "outreach_manager",
  treasurer: "treasurer", finsec: "financial_secretary", auditor: "auditor" };
for (const [k, id] of Object.entries(U)) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${k}@test.local`]);
for (const [k, role] of Object.entries(roles))
  await db.query(`insert into public.admin_profiles (user_id, full_name, email, role) values ($1, $2, $3, $4)`,
    [U[k], k, `${k}@test.local`, role]);

if (REMOTE && realAdmins) {
  await db.query("update public.admin_profiles set is_active = false where email not like '%@test.local'");
  console.log(`(${realAdmins} real admin account(s) deactivated for this run only)`);
}

console.log("\nPublic access");
await expectOk("anon reads published projects (5 official)", async () => {
  const r = await as("anon", null, "select count(*)::int n from public.projects");
  if (r.rows[0].n !== 5) throw new Error(`got ${r.rows[0].n}`);
});
await expectOk("anon reads team (8 positions)", async () => {
  const r = await as("anon", null, "select count(*)::int n from public.team_members");
  if (r.rows[0].n !== 8) throw new Error(`got ${r.rows[0].n}`);
});
await expectFail("anon cannot read donations", () => as("anon", null, "select * from public.donations"), /permission denied/);
await expectOk("authenticated non-admin sees zero donations", async () => {
  await db.query(`insert into public.donations (reference, provider, amount_minor, donor_name, status) values ('T1','paystack',5000,'X','successful')`);
  const r = await as("authenticated", U.stranger, "select count(*)::int n from public.donations");
  if (r.rows[0].n !== 0) throw new Error(`saw ${r.rows[0].n}`);
});
await expectFail("anon cannot insert projects", () =>
  as("anon", null, "insert into public.projects (slug,title,summary) values ('x','x','x')"), /permission denied|row-level/);
await expectFail("anon cannot read volunteers", () => as("anon", null, "select * from public.volunteers"), /permission denied/);
await expectFail("anon cannot write public content tables", () =>
  as("anon", null, "update public.projects set title='x'"), /permission denied/);
await expectFail("authenticated cannot truncate (bypasses RLS)", () =>
  as("authenticated", U.content, "truncate public.projects cascade"), /permission denied/);
await expectFail("anon cannot run rate limiter", () => as("anon", null, "select public.check_rate_limit('a',1,60)"), /permission denied/);
await expectOk("unpublished news hidden from anon", async () => {
  await db.query(`insert into public.news_posts (slug,title,body,is_published) values ('draft','Draft','x',false)`);
  const r = await as("anon", null, "select count(*)::int n from public.news_posts");
  if (r.rows[0].n !== 0) throw new Error("draft visible");
});
await expectOk("public settings readable; finance.manual_donation is public", async () => {
  const r = await as("anon", null, "select key from public.site_settings order by key");
  if (!r.rows.some((x) => x.key === "finance.manual_donation")) throw new Error("missing");
});

console.log("\nRole permissions");
await expectOk("content manager can create a project", () =>
  as("authenticated", U.content, "insert into public.projects (slug,title,summary) values ('test-proj','T','S')"));
await expectOk("content manager cannot see donations (0 rows)", async () => {
  const r = await as("authenticated", U.content, "select count(*)::int n from public.donations");
  if (r.rows[0].n !== 0) throw new Error("content manager saw donations");
});
await expectFail("content manager cannot edit finance settings", () =>
  as("authenticated", U.content, "update public.site_settings set value='{}' where key='finance.manual_donation' returning key")
    .then((r) => { if (r.rows.length === 0) throw new Error("blocked"); }), /blocked/);
await expectOk("treasurer can edit finance settings", async () => {
  const r = await as("authenticated", U.treasurer, "update public.site_settings set value=value where key='finance.manual_donation' returning key");
  if (r.rows.length !== 1) throw new Error("not updated");
});
await expectOk("outreach manager reads volunteers, not donations", async () => {
  await db.query(`insert into public.volunteers (full_name,email,consent) values ('V','v@x.com',true)`);
  const v = await as("authenticated", U.outreach, "select count(*)::int n from public.volunteers");
  const d = await as("authenticated", U.outreach, "select count(*)::int n from public.donations");
  if (v.rows[0].n !== 1 || d.rows[0].n !== 0) throw new Error(`v=${v.rows[0].n} d=${d.rows[0].n}`);
});
await expectOk("auditor reads donations", async () => {
  const r = await as("authenticated", U.auditor, "select count(*)::int n from public.donations");
  if (r.rows[0].n < 1) throw new Error("auditor saw none");
});
await expectFail("treasurer cannot directly mark a donation successful", () =>
  as("authenticated", U.treasurer, "update public.donations set status='successful' where reference='T1'"), /permission denied/);
await expectFail("financial secretary cannot directly insert donations", () =>
  as("authenticated", U.finsec, "insert into public.donations (reference,provider,amount_minor,donor_name) values ('X','manual',1,'x')"), /permission denied/);
await expectFail("non-super-admin cannot change roles", async () => {
  const r = await as("authenticated", U.treasurer, `update public.admin_profiles set role='super_admin' where user_id='${U.treasurer}' returning 1`);
  if (r.rows.length === 0) throw new Error("blocked");
}, /blocked/);
await expectFail("last super_admin cannot be demoted", () =>
  as("authenticated", U.president, `update public.admin_profiles set role='auditor' where user_id='${U.president}'`), /super_admin must remain/);

console.log("\nSeparation of duties — manual donations");
let donationId;
await expectOk("financial secretary records manual donation", async () => {
  const r = await as("authenticated", U.finsec,
    "select public.record_manual_donation('Jane Donor','jane@x.com',null,null,25000,'GHS','mobile_money','2026-12-01','test',false) id");
  donationId = r.rows[0].id;
});
await expectFail("content manager cannot record donations", () =>
  as("authenticated", U.content, "select public.record_manual_donation('a',null,null,null,1,'GHS','cash',null,null,false)"), /Not authorised/);
await expectFail("financial secretary cannot verify own entry", () =>
  as("authenticated", U.finsec, `select public.review_manual_donation('${donationId}', true, null)`), /Not authorised/);
await expectOk("treasurer verifies financial secretary's entry", () =>
  as("authenticated", U.treasurer, `select public.review_manual_donation('${donationId}', true, 'Confirmed on statement')`));
await expectFail("already reviewed donation cannot be reviewed again", () =>
  as("authenticated", U.president, `select public.review_manual_donation('${donationId}', false, null)`), /already been reviewed/);
await expectFail("treasurer cannot verify a donation they recorded", async () => {
  const r = await as("authenticated", U.treasurer,
    "select public.record_manual_donation('Self',null,null,null,1000,'GHS','cash',null,null,false) id");
  await as("authenticated", U.treasurer, `select public.review_manual_donation('${r.rows[0].id}', true, null)`);
}, /Separation of duties/);
await expectFail("online donations cannot be manually verified", async () => {
  const r = await db.query("select id from public.donations where reference='T1'");
  await as("authenticated", U.treasurer, `select public.review_manual_donation('${r.rows[0].id}', true, null)`);
}, /verified automatically/);

console.log("\nSeparation of duties — expenditures & budgets");
let expId, budgetId;
await expectOk("financial secretary submits expenditure", async () => {
  const r = await as("authenticated", U.finsec,
    "select public.submit_expenditure(null,null,'School bags','supplies','Vendor',100000,'GHS','2026-12-02',null) id");
  expId = r.rows[0].id;
});
await expectFail("cannot mark unapproved expenditure paid", () =>
  as("authenticated", U.treasurer, `select public.mark_expenditure_paid('${expId}')`), /Only approved/);
await expectOk("treasurer approves it", () =>
  as("authenticated", U.treasurer, `select public.review_expenditure('${expId}', true, 'ok')`));
await expectOk("expenditure marked paid", () =>
  as("authenticated", U.finsec, `select public.mark_expenditure_paid('${expId}')`));
await expectFail("treasurer cannot approve own expenditure", async () => {
  const r = await as("authenticated", U.treasurer,
    "select public.submit_expenditure(null,null,'Self','x',null,500,'GHS',null,null) id");
  await as("authenticated", U.treasurer, `select public.review_expenditure('${r.rows[0].id}', true, null)`);
}, /Separation of duties/);
await expectOk("treasurer creates budget", async () => {
  const r = await as("authenticated", U.treasurer,
    "select public.create_budget(null,'Q1 outreach',500000,'GHS','2027-01-01','2027-03-31',null) id");
  budgetId = r.rows[0].id;
});
await expectFail("treasurer cannot approve own budget", () =>
  as("authenticated", U.treasurer, `select public.approve_budget('${budgetId}')`), /Separation of duties/);
await expectOk("president approves budget", () =>
  as("authenticated", U.president, `select public.approve_budget('${budgetId}')`));

console.log("\nFinancial reports");
let reportId;
await expectOk("treasurer prepares report with aggregate snapshot", async () => {
  const r = await as("authenticated", U.treasurer,
    "select public.prepare_financial_report('Dec 2026','2026-12-01','2026-12-31',null) id");
  reportId = r.rows[0].id;
  const s = await db.query(`select snapshot from public.financial_reports where id=$1`, [reportId]);
  const snap = s.rows[0].snapshot;
  if (snap.donations_total_minor != 30000) throw new Error(`donations ${snap.donations_total_minor}`);
  if (snap.expenditure_total_minor != 100000) throw new Error(`exp ${snap.expenditure_total_minor}`);
  if (JSON.stringify(snap).includes("jane")) throw new Error("donor data leaked into snapshot");
});
await expectFail("cannot publish before approval", () =>
  as("authenticated", U.treasurer, `select public.set_financial_report_published('${reportId}', true)`), /fin_reports_publish_requires_approval/);
await expectFail("preparer cannot approve own report", () =>
  as("authenticated", U.treasurer, `select public.approve_financial_report('${reportId}')`), /Separation of duties/);
await expectOk("auditor approves, treasurer publishes, anon can read", async () => {
  await as("authenticated", U.auditor, `select public.approve_financial_report('${reportId}')`);
  await as("authenticated", U.treasurer, `select public.set_financial_report_published('${reportId}', true)`);
  const r = await as("anon", null, "select count(*)::int n from public.financial_reports");
  if (r.rows[0].n !== 1) throw new Error("not visible");
});
await expectOk("audit log captured finance changes; auditor can read it", async () => {
  const r = await as("authenticated", U.auditor, "select count(*)::int n from public.audit_log where table_name in ('donations','expenditures','budgets','financial_reports')");
  if (r.rows[0].n < 8) throw new Error(`only ${r.rows[0].n} entries`);
});
await expectOk("project_financials view works for finance roles", () =>
  as("authenticated", U.treasurer, "select * from public.project_financials"));

console.log("\nDonation requests (private payment-details requests)");
await expectOk("finance officers read requests; outreach, content and strangers see none", async () => {
  await db.query(`insert into public.donation_requests (full_name,email,preferred_method,consent) values ('Req Donor','req@x.com','either',true)`);
  const n = async (u) => (await as("authenticated", u, "select count(*)::int n from public.donation_requests")).rows[0].n;
  const got = { finsec: await n(U.finsec), treasurer: await n(U.treasurer), auditor: await n(U.auditor),
    outreach: await n(U.outreach), content: await n(U.content), stranger: await n(U.stranger) };
  if (got.finsec !== 1 || got.treasurer !== 1 || got.auditor !== 1 || got.outreach || got.content || got.stranger)
    throw new Error(JSON.stringify(got));
});
await expectFail("anon cannot read donation requests", () => as("anon", null, "select * from public.donation_requests"), /permission denied/);
await expectFail("anon cannot insert donation requests directly", () =>
  as("anon", null, "insert into public.donation_requests (full_name,email,preferred_method,consent) values ('a','a@x.com','either',true)"), /permission denied/);
await expectOk("financial secretary can update a request's status", async () => {
  const r = await as("authenticated", U.finsec, "update public.donation_requests set status='contacted' returning id");
  if (r.rows.length !== 1) throw new Error("not updated");
});
await expectOk("auditor cannot update requests (0 rows)", async () => {
  const r = await as("authenticated", U.auditor, "update public.donation_requests set status='closed' returning id");
  if (r.rows.length !== 0) throw new Error("auditor updated");
});
await expectFail("requests require consent", () =>
  db.query(`insert into public.donation_requests (full_name,email,preferred_method,consent) values ('No','n@x.com','either',false)`), /check/);

console.log("\nSafeguarding");
await expectFail("cannot publish gallery image without consent", () =>
  db.query(`insert into public.gallery_items (title,image_path,image_url,is_published) values ('a','p','u',true)`), /gallery_publish_requires_consent/);
await expectFail("cannot publish image of minors without safeguarding approval", () =>
  db.query(`insert into public.gallery_items (title,image_path,image_url,is_published,consent_confirmed,contains_minors) values ('a','p','u',true,true,true)`), /gallery_minors_require_safeguarding/);

console.log("\nRate limiting");
await expectOk("rate limiter allows 3 then blocks the 4th", async () => {
  const results = [];
  for (let i = 0; i < 4; i++) results.push((await as("service_role", null, "select public.check_rate_limit('t:1',3,60) ok")).rows[0].ok);
  if (results.join() !== "true,true,true,false") throw new Error(results.join());
});

console.log("\nService role & directory");
await expectOk("service role can generate references", async () => {
  const r = await as("service_role", null, "select public.gen_reference('GPF') ref");
  if (!/^GPF-\d{8}-[A-F0-9]{10}$/.test(r.rows[0].ref)) throw new Error(r.rows[0].ref);
});
await expectFail("anon cannot generate references", () => as("anon", null, "select public.gen_reference('X')"), /permission denied/);
await expectOk("admins can read the colleague directory", async () => {
  const r = await as("authenticated", U.finsec, "select count(*)::int n from public.admin_directory()");
  if (r.rows[0].n !== 6 + realAdmins) throw new Error(`got ${r.rows[0].n}`);
});
await expectOk("non-admins get an empty directory", async () => {
  const r = await as("authenticated", U.stranger, "select count(*)::int n from public.admin_directory()");
  if (r.rows[0].n !== 0) throw new Error(`got ${r.rows[0].n}`);
});
await expectOk("deactivated admin loses finance access", async () => {
  await db.query(`update public.admin_profiles set is_active=false where user_id=$1`, [U.auditor]);
  const r = await as("authenticated", U.auditor, "select count(*)::int n from public.donations");
  await db.query(`update public.admin_profiles set is_active=true where user_id=$1`, [U.auditor]);
  if (r.rows[0].n !== 0) throw new Error("still sees donations");
});
await expectFail("anon cannot read project_financials", () => as("anon", null, "select * from public.project_financials"), /permission denied/);
await expectFail("authenticated users cannot write the audit log", () =>
  as("authenticated", U.president, "insert into public.audit_log (action, table_name) values ('x','y')"), /permission denied/);

if (REMOTE) { await db.finish(); console.log("\nRolled back: the hosted database is unchanged."); }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
