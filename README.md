# GODS PLAN FOUNDATION — Website & Administration Platform

*Giving Hope. Building Futures.*

This is the public website and private administration system for GODS PLAN FOUNDATION, an independent charitable foundation. It covers the public pages, online and manual donations, volunteer and partnership forms, news, the gallery, impact reporting and financial transparency. Every financial step needs a second officer to approve it.

| Layer | Technology | Cost |
|---|---|---|
| Web app | Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS 4 | Free (open source) |
| Database, auth, file storage | Supabase (PostgreSQL + Row Level Security, Auth, Storage) | Free tier to start |
| Online payments | Paystack (card + Mobile Money, GHS) | No monthly fee; per-transaction fee |
| Hosting | Vercel or Netlify (see [Deployment](#6-deployment)) | Free tier to start |
| Spam protection (optional) | Cloudflare Turnstile | Free |

---

## 1. What's included

### Public website
Home, About Us, Mission & Vision, Our Projects (one page per project), Our Impact, Our Team, Get Involved (volunteer and partner forms), Donate (with a thank-you/verification page and a donation status lookup), Gallery, News & Updates (with article pages), Contact, Privacy Policy, Terms & Conditions, a custom 404, a sitemap, robots.txt and a favicon.

### Admin dashboard (`/admin`)
| Section | Who can use it |
|---|---|
| Dashboard (basic analytics, donations by month, items needing action) | All admins (each sees only their own areas) |
| Projects, News, Gallery, Team, Impact reports, website settings | Super Admin, Content Manager |
| Donations: list, filters, CSV export, record manual donation, verify | Finance roles (see below) |
| Budgets, expenditures, receipts, project balances, financial reports | Finance roles |
| Volunteers, Partnerships, Contact messages | Super Admin, Outreach Manager |
| Manual donation details (bank / Mobile Money) | Super Admin, Treasurer |
| Users & roles (invite, change role, deactivate) | Super Admin |
| Audit log | Super Admin, Auditor |

### Roles and separation of duties
| Role | Intended for | Can | Cannot |
|---|---|---|---|
| `super_admin` | President / Executive Director | Everything except recording finance entries; approves budgets, expenditures and reports; gives safeguarding approval for gallery photos; manages users | Approve something they created |
| `content_manager` | Public Relations | Website content, gallery uploads, impact reports | See any donor or finance data |
| `outreach_manager` | Partnerships / Welfare | Volunteers, partnership enquiries, contact messages | See finance data |
| `treasurer` | Treasurer | Verify manual donations, approve expenditures and budgets, prepare and publish financial reports, edit bank/MoMo details | Approve their own entries |
| `financial_secretary` | Financial Secretary | Record manual donations, submit expenditures with receipts, create budgets, prepare reports | Verify or approve anything |
| `auditor` | Independent reviewer | Read all finance data and the audit log; approve financial reports | Change records |

The **database itself** enforces these rules through Row Level Security and `SECURITY DEFINER` functions, so the rules hold even if someone calls the API directly:
- Online donations are marked successful **only** after the server checks the payment with Paystack's verify API and confirms the amount, currency and reference match. Coming back from the payment page proves nothing on its own.
- No user can write directly to the donation, expenditure, budget or report tables. Changes go through functions that check the user's role and require two different people (`recorded_by ≠ verified_by`, `submitted_by ≠ reviewed_by`, `created_by ≠ approved_by`, `prepared_by ≠ approved_by`).
- A financial report can't be published until a second officer approves it. Reports contain only totals, never donor details.
- Every change to finance data, settings and admin accounts goes into an append-only audit log.
- There must always be at least one active super_admin.

### Safeguarding
- No stock photos of children are used. Branded illustrations stand in until real, consented photos are uploaded.
- Each gallery upload requires a consent confirmation. Photos marked as showing children **can't be published** (a database constraint) until a Super Admin records safeguarding approval.
- The upload form warns staff not to put children's names, schools or locations in captions.

---

## 2. Local development

Requirements: Node.js 20 or newer (tested with Node 26).

```powershell
npm install
copy .env.example .env.local   # then fill in values (optional at first)
npm run dev                    # http://localhost:3000
```

The site **works without any configuration**. The public pages fall back to the official foundation content built into `src/lib/content.ts`. Without configuration, the forms say that submissions aren't enabled yet and the admin login explains what's missing.

### Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests: amount parsing, CSV formula-injection guard, file-type sniffing, Paystack webhook signatures |
| `npm run test:db` | Runs all migrations in an in-memory PostgreSQL (PGlite) and checks RLS, role isolation, the two-person finance rules, safeguarding constraints and rate limiting (57 checks). The local database copies hosted Supabase's default privileges, so missing revokes are caught |
| `npm run test:db:remote` | Runs the same checks against the linked hosted database inside one transaction that is always rolled back, so nothing is left behind (needs `SUPABASE_DB_PASSWORD` in `.env.local`) |

---

## 3. Supabase setup (database, login, file storage)

1. Create a free project at <https://supabase.com>. Pick the region closest to Ghana that's offered (e.g. EU West).
2. **Run the migrations** in order. Either:
   - open **SQL Editor** and run each file in `supabase/migrations/` in filename order, or
   - with the Supabase CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`.
3. **Auth → Providers → Email:** keep Email enabled. **Turn OFF "Allow new users to sign up".** Admins are invited only.
4. **Auth → URL Configuration:** set *Site URL* to your site (e.g. `https://www.godsplanfoundation.com`). Add `http://localhost:3000/**` and your production URL followed by `/**` to *Redirect URLs*.
5. **Email links.** The branded templates in `supabase/templates/` are active (set in `supabase/config.jsonc`). Their links go to `/auth/confirm`, which checks the one-time token on the server:
   - *Invite user*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/admin/account`
   - *Reset password*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/account`
6. **Email sending (SMTP) — done.** Emails go through **Brevo** (free plan, up to 300 a day) from the address the Brevo account was opened with. The SMTP key lives only in `.env.local` as `BREVO_SMTP_KEY` (save it with `node scripts/save-smtp-key.mjs`, which hides what you paste) and reaches Supabase with:
   ```
   # PowerShell, in the project folder
   $env:BREVO_SMTP_KEY = (Select-String '^BREVO_SMTP_KEY=' .env.local).Line.Split('=',2)[1]; npx supabase config push --yes
   ```
   Early emails from a new sender can land in spam or Promotions: ask officers to check there.
7. **Project Settings → API:** copy the Project URL, the `anon` key and the `service_role` key into your environment variables (see below).
8. **Create the first Super Admin** (no email needed):
   ```
   node scripts/create-super-admin.mjs person@example.org "Full Name" [https://your-site]
   ```
   It creates a confirmed account with no password, grants `super_admin`, and opens a one-time sign-in link in this computer's browser (the link is never printed). The person chooses their password on **My account**, then invites the other officers from **Users & roles**.

Auth settings live in `supabase/config.jsonc` and are applied with `supabase config push`: public sign-up is **off** (staff are invited), passwords need 12+ characters with lowercase, uppercase and a digit, and changing a password requires a recent sign-in.

The storage buckets (`media` public, `receipts` private) are created by the migration. Uploads go through the server after a role check. File type is checked from the file's own bytes (JPG, PNG and WebP; PDF for receipts), the limit is 5 MB, and files get random names. Receipts are only reachable through signed links that expire after 10 minutes.

---

## 4. Paystack setup (optional — currently NOT used)

**Decision (December 2026): the foundation does not use an online payment gateway.** Donors give by bank transfer or Mobile Money:
- the Treasurer enters the official account details under **Admin → Settings**, and they are shown on the Donate page;
- donors can also use **Request our payment details** on the Donate page. Requests appear under **Admin → Donation requests** (Treasurer, Financial Secretary and Super Admin can reply; the Auditor can read). A request is not a donation: money is recorded with *Record manual donation* when it arrives, and confirmed by a second officer.

The Paystack integration below stays in the code but is switched off. The online form only appears if `PAYSTACK_SECRET_KEY` is set. If you ever turn it on, update the Terms page, which currently describes manual giving only.


**Why Paystack:** it works in Ghana, settles in GHS, accepts cards and Mobile Money (MTN, Telecel, AirtelTigo) on one hosted checkout page, has no setup or monthly fee, and has a documented server-to-server verify API and signed webhooks. Hubtel is a reasonable alternative, but its merchant onboarding and API are heavier for a small team. The payment code sits in two files (`src/lib/paystack.ts`, `src/lib/donations.ts`), so switching providers later is contained.

1. Create a Paystack account at <https://paystack.com> as a **business/organisation** in Ghana. Going live needs the foundation's registration documents and a bank account in the foundation's name.
2. **Settings → API Keys & Webhooks:**
   - Copy the **Test Secret Key** (`sk_test_…`) into `PAYSTACK_SECRET_KEY`.
   - Set **Test Webhook URL** to `https://<your-domain>/api/paystack/webhook`.
3. Test with Paystack's published test cards and test Mobile Money numbers (see Paystack's docs). Check that:
   - the thank-you page shows "verified",
   - the donation appears in **Admin → Donations** as `successful`,
   - closing the checkout early leaves it `pending` or `abandoned`, never `successful`.
4. When the account is approved for live payments, swap in the **Live Secret Key** (`sk_live_…`) and the **Live Webhook URL**.

How it works:
`Donate form → server creates a pending donation with a unique reference (GPF-YYYYMMDD-XXXXXXXXXX) → Paystack checkout → redirect to /donate/thank-you?reference=… → the server calls GET /transaction/verify/:reference and checks status, amount, currency and reference → the record is marked successful`. The webhook (`charge.success`) is signature-checked with HMAC-SHA512 **and** re-verified against the API, so a payment is confirmed even if the donor closes the browser. Both paths are idempotent. Card and MoMo details never reach this website.

---

## 5. Environment variables

See `.env.example`. **Never commit `.env.local`.** Only `NEXT_PUBLIC_*` values reach the browser, and none of them are secret.

| Variable | Required | Secret | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | ✓ | | e.g. `https://www.godsplanfoundation.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | ✓ | | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✓ | | Safe to expose: RLS protects the data |
| `SUPABASE_SERVICE_ROLE_KEY` | ✓ | **yes** | Server only. Bypasses RLS |
| `PAYSTACK_SECRET_KEY` | for online giving | **yes** | `sk_test_…` then `sk_live_…` |
| `PAYSTACK_CURRENCY` | | | Default `GHS` |
| `RATE_LIMIT_SALT` | ✓ | **yes** | Random 32+ character string |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | optional | secret key **yes** | Free Cloudflare Turnstile anti-spam widget |
| `TRUST_CLOUDFLARE_IP` | optional | | `true` only if the site sits behind Cloudflare's proxy |
| `BREVO_SMTP_KEY` | local only | **yes** | Used only by `supabase config push`; never needed by the website or Netlify |

---

## 6. Deployment

### Live setup (current)
The site runs on **Netlify's free plan** at <https://gods-plan-foundation.netlify.app>. Netlify is linked to the GitHub repository and **rebuilds automatically on every push to `main`**. The repository is **public** because Netlify's free plan blocked builds from a private repository ("Unrecognized Git contributor"). Never commit secrets: they live only in `.env.local` and in Netlify's environment variables. Environment variables were copied from `.env.local` with `node scripts/netlify-setup.mjs` (run in a terminal where `netlify login` was done; it never prints values). Building locally with `netlify deploy --build` fails on Windows, so let Netlify build from GitHub.

The options below are kept for reference.

### Option A: Vercel (simplest for Next.js)
1. Push this folder to a private GitHub repository.
2. Import it at <https://vercel.com/new>. The framework is detected automatically.
3. Add every environment variable from section 5 under *Settings → Environment Variables*.
4. Deploy, then point the Paystack webhook and the Supabase Site URL at the deployed URL.

> **Cost note:** Vercel's free *Hobby* plan is meant for non-commercial personal use. Read Vercel's current terms; an organisation that takes donations may need the *Pro* plan (paid, per seat per month). **Netlify's free tier** also runs Next.js and is a good no-cost alternative: connect the repository and add the same environment variables.

### Connecting `godsplanfoundation.com`
**Status (December 2026): `godsplanfoundation.com` is registered by someone else** (at Hostinger), so it cannot be bought. The foundation chose to stay on the free `netlify.app` address for now; `godsplanfoundation.org` was unregistered at the time of checking. If a domain is bought later, in Netlify use *Domain management → Add a domain*, then:
1. In your host's dashboard (Vercel: *Settings → Domains*), add `godsplanfoundation.com` and `www.godsplanfoundation.com`.
2. At the registrar, add the DNS records the host shows you (usually an `A` record for the bare domain and a `CNAME` for `www`). HTTPS is issued automatically.
3. Set `www` as the primary domain and have the bare domain redirect to it.
4. Update `NEXT_PUBLIC_SITE_URL`, the Supabase **Site URL** and **Redirect URLs**, and the Paystack **webhook URL** to the new domain, then redeploy.

### Unavoidable or likely costs
| Item | Cost |
|---|---|
| Domain name | ~US$10–15 / year |
| Paystack | Per-transaction fee on each online donation (see Paystack's Ghana pricing page). No monthly fee |
| Supabase | Free tier to start. **Free projects pause after about a week with no activity**; a busy site stays active, but the Pro plan (paid monthly) removes pausing and adds daily backups. Recommended once the site is live |
| Hosting | Free tier on Netlify; Vercel Pro may be needed (see above) |
| Email (SMTP) | Free tiers available (Resend, Brevo) |

---

## 7. Security summary
- **Authentication:** Supabase Auth with server-side sessions in HTTP-only cookies. Every admin page, action and export checks the session (`getUser()` validates the token) and the user's role. The `/admin` proxy is only a first barrier.
- **Authorisation:** RLS on every table plus role-checked database functions. Finance data is hidden from content and outreach staff.
- **Payments:** server-side verification only, matching amount/currency/reference checks, signed webhooks, idempotent updates, and a sanitised transaction log with no card data.
- **Input:** zod validation on every form, control characters stripped, length limits, no raw HTML rendering anywhere, CSV exports protected against formula injection.
- **Spam and abuse:** honeypot field, minimum fill time, optional Turnstile, and database-backed rate limits keyed on a salted IP hash. Raw IPs are never stored.
- **Uploads:** file type checked from the file's bytes (SVG and HTML are rejected), 5 MB cap, random file names, receipts kept in a private bucket.
- **Headers:** CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, a strict Referrer-Policy and a Permissions-Policy.
- **Errors:** users only ever see friendly messages. Raw database errors are never shown, except the plain-language finance rule messages.
- **Privacy:** donor data is never published, page-view analytics use no cookies and record only page addresses, and Do-Not-Track is respected.

Known trade-off: the CSP allows `'unsafe-inline'` scripts, because Next.js needs it unless a nonce-based CSP is set up. It's a reasonable future hardening step.

---

## 8. Information still needed from the foundation

Each item below has a secure place in the admin dashboard. **Nothing has been invented.**

- [ ] Official contact email, phone, WhatsApp, address and office hours (*Settings*)
- [ ] Social media links (*Settings*)
- [ ] Registration status and number, once confirmed (*Settings*). The site makes no registration claims until then
- [ ] Bank account and Mobile Money details in the foundation's name (*Settings → Manual donation details*, Treasurer)
- [ ] Supabase project keys (section 3) and the first Super Admin's email
- [ ] Paystack account and keys (section 4)
- [ ] Team photos and biographies, approved by each person (*Team*)
- [ ] General Secretary appointment (*Team*, currently shown as "Pending appointment")
- [ ] Consented photographs for the gallery and project covers
- [ ] Verified impact figures and reports, once programmes have run (*Impact*)
- [ ] A legal review of the Privacy Policy and Terms (written as sound templates referencing Ghana's Data Protection Act, 2012 (Act 843), but not legal advice)
- [ ] The domain purchase (section 6)

---

## 9. Project structure
```
src/
  app/(site)/          public pages + actions.ts (forms, donation start, status lookup)
  app/admin/           login, password reset, (panel)/ dashboard pages, _actions/, export/
  app/api/             paystack/webhook, pv (privacy-friendly page counter)
  app/auth/confirm/    invite & password-reset link handler
  components/site|forms|admin/
  lib/                 auth, roles, data (public queries + fallback), donations, paystack,
                       security (rate limit, spam), validation, upload, csv, content
  proxy.ts             session refresh + /admin gate
supabase/migrations/   schema, RLS, finance functions, official content
scripts/test-migrations.mjs   database test-suite (PGlite)
tests/                 unit tests
```
.
