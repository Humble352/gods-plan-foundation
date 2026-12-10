-- =====================================================================
-- GODS PLAN FOUNDATION — initial schema
-- Postgres / Supabase. Row Level Security is enabled on EVERY table.
-- Finance writes go through SECURITY DEFINER functions that enforce
-- separation of duties (the recorder can never also be the approver).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.admin_role as enum (
  'super_admin',          -- President / Executive Director level oversight, user management
  'content_manager',      -- website content, projects, news, gallery, team, impact reports
  'outreach_manager',     -- volunteers, partnerships, contact enquiries
  'treasurer',            -- budgets, approves expenditures, verifies manual donations, financial reports
  'financial_secretary',  -- records contributions and transactions, submits expenditures
  'auditor'               -- read-only finance access, approves financial reports
);

create type public.project_status as enum ('planned', 'active', 'paused', 'completed');
create type public.donation_status as enum ('pending', 'successful', 'failed', 'abandoned', 'rejected', 'refunded');
create type public.donation_provider as enum ('paystack', 'manual');
create type public.expenditure_status as enum ('submitted', 'approved', 'rejected', 'paid');
create type public.budget_status as enum ('draft', 'approved', 'closed');
create type public.enquiry_status as enum ('new', 'in_review', 'contacted', 'active', 'closed', 'archived');

-- ---------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Admin users & roles
-- ---------------------------------------------------------------------
create table public.admin_profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 2 and 120),
  email       text not null,
  role        public.admin_role not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger trg_admin_profiles_updated before update on public.admin_profiles
  for each row execute function public.set_updated_at();

-- Role helpers. SECURITY DEFINER so policies can call them without recursion.
create or replace function public.current_admin_role() returns public.admin_role
language sql stable security definer set search_path = public as $$
  select role from public.admin_profiles where user_id = auth.uid() and is_active
$$;

create or replace function public.has_any_role(roles public.admin_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_admin_role() = any (roles), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.current_admin_role() is not null
$$;

-- Never allow the last active super_admin to be removed / demoted / deactivated.
create or replace function public.protect_last_super_admin() returns trigger
language plpgsql security definer set search_path = public as $$
declare remaining int;
begin
  if (tg_op = 'DELETE' and old.role = 'super_admin' and old.is_active)
     or (tg_op = 'UPDATE' and old.role = 'super_admin' and old.is_active
         and (new.role <> 'super_admin' or not new.is_active)) then
    select count(*) into remaining from public.admin_profiles
      where role = 'super_admin' and is_active and user_id <> old.user_id;
    if remaining = 0 then
      raise exception 'At least one active super_admin must remain';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger trg_protect_last_super_admin before update or delete on public.admin_profiles
  for each row execute function public.protect_last_super_admin();

-- ---------------------------------------------------------------------
-- Audit log (append-only; written only by triggers)
-- ---------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  table_name  text not null,
  record_id   text,
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz not null default now()
);
create index idx_audit_log_table on public.audit_log (table_name, created_at desc);

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, action, table_name, record_id, old_data, new_data)
  values (
    auth.uid(), tg_op, tg_table_name,
    coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id'), (to_jsonb(new) ->> 'key'),
             (to_jsonb(old) ->> 'key'), (to_jsonb(new) ->> 'user_id'), (to_jsonb(old) ->> 'user_id')),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

create trigger trg_audit_admin_profiles after insert or update or delete on public.admin_profiles
  for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------
-- Website settings (key/value). Keys starting with "finance." are managed
-- by finance roles; everything else by content managers.
-- ---------------------------------------------------------------------
create table public.site_settings (
  key         text primary key check (key ~ '^[a-z0-9_.]+$'),
  value       jsonb not null default '{}'::jsonb,
  is_public   boolean not null default false,
  updated_by  uuid references auth.users (id) on delete set null,
  updated_at  timestamptz not null default now()
);
create trigger trg_site_settings_updated before update on public.site_settings
  for each row execute function public.set_updated_at();
create trigger trg_audit_site_settings after insert or update or delete on public.site_settings
  for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------
-- Team
-- ---------------------------------------------------------------------
create table public.team_members (
  id                uuid primary key default gen_random_uuid(),
  name              text,                       -- null while a position is vacant
  position          text not null,
  responsibilities  text,
  bio               text,
  photo_url         text,
  public_email      text,
  sort_order        int not null default 0,
  is_published      boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index idx_team_sort on public.team_members (sort_order);
create trigger trg_team_updated before update on public.team_members
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Projects
-- ---------------------------------------------------------------------
create table public.projects (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title              text not null,
  subtitle           text,
  category           text,
  summary            text not null,
  description        text,
  activities         text[] not null default '{}',
  frequency          text,
  status             public.project_status not null default 'planned',
  cover_image_url    text,
  accepts_donations  boolean not null default true,
  is_featured        boolean not null default false,
  is_published       boolean not null default true,
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index idx_projects_published on public.projects (is_published, sort_order);
create trigger trg_projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- News
-- ---------------------------------------------------------------------
create table public.news_posts (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null,
  excerpt          text,
  body             text not null default '',
  cover_image_url  text,
  is_published     boolean not null default false,
  published_at     timestamptz,
  author_id        uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint news_published_has_date check (not is_published or published_at is not null)
);
create index idx_news_published on public.news_posts (is_published, published_at desc);
create trigger trg_news_updated before update on public.news_posts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Gallery — with safeguarding controls for images of children
-- ---------------------------------------------------------------------
create table public.gallery_items (
  id                         uuid primary key default gen_random_uuid(),
  title                      text not null,
  caption                    text,
  image_path                 text not null,
  image_url                  text not null,
  project_id                 uuid references public.projects (id) on delete set null,
  taken_on                   date,
  contains_minors            boolean not null default false,
  consent_confirmed          boolean not null default false,
  safeguarding_approved_by   uuid references auth.users (id) on delete set null,
  safeguarding_approved_at   timestamptz,
  is_published               boolean not null default false,
  created_by                 uuid references auth.users (id) on delete set null,
  created_at                 timestamptz not null default now(),
  constraint gallery_publish_requires_consent check (not is_published or consent_confirmed),
  constraint gallery_minors_require_safeguarding check (
    not (is_published and contains_minors and safeguarding_approved_by is null)
  )
);
create index idx_gallery_published on public.gallery_items (is_published, created_at desc);

-- ---------------------------------------------------------------------
-- Impact reports (narrative). Figures appear only when entered by admins.
-- ---------------------------------------------------------------------
create table public.impact_reports (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null,
  period_label  text,
  summary       text,
  body          text,
  metrics       jsonb not null default '[]'::jsonb,  -- [{ "label": "...", "value": "..." }]
  file_url      text,
  project_id    uuid references public.projects (id) on delete set null,
  is_published  boolean not null default false,
  published_at  timestamptz,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger trg_impact_updated before update on public.impact_reports
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Donations & payment transactions
-- amount_minor is in the currency's smallest unit (GHS pesewas).
-- ---------------------------------------------------------------------
create table public.donations (
  id                       uuid primary key default gen_random_uuid(),
  reference                text not null unique,
  provider                 public.donation_provider not null,
  method                   text,             -- card, mobile_money, bank_transfer, cash, cheque…
  status                   public.donation_status not null default 'pending',
  amount_minor             bigint not null check (amount_minor > 0 and amount_minor <= 100000000000),
  currency                 text not null default 'GHS' check (currency ~ '^[A-Z]{3}$'),
  project_id               uuid references public.projects (id) on delete set null,
  donor_name               text not null,
  donor_email              text,
  donor_phone              text,
  is_anonymous             boolean not null default false,
  donor_message            text,
  consent_updates          boolean not null default false,
  provider_transaction_id  text,
  channel                  text,
  paid_at                  timestamptz,
  received_on              date,             -- manual donations
  notes                    text,             -- internal
  recorded_by              uuid references auth.users (id) on delete set null,
  verified_by              uuid references auth.users (id) on delete set null,
  verified_at              timestamptz,
  review_note              text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint donations_manual_four_eyes check (
    provider <> 'manual' or verified_by is null or verified_by <> recorded_by
  )
);
create index idx_donations_status on public.donations (status, created_at desc);
create index idx_donations_project on public.donations (project_id);
create index idx_donations_email on public.donations (lower(donor_email));
create trigger trg_donations_updated before update on public.donations
  for each row execute function public.set_updated_at();
create trigger trg_audit_donations after insert or update or delete on public.donations
  for each row execute function public.audit_trigger();

-- Raw, append-only log of every provider event (webhooks + verification calls).
create table public.payment_transactions (
  id            bigint generated always as identity primary key,
  donation_id   uuid references public.donations (id) on delete set null,
  provider      public.donation_provider not null default 'paystack',
  reference     text not null,
  event         text not null,             -- verify, charge.success, …
  status        text,
  amount_minor  bigint,
  currency      text,
  payload       jsonb,                      -- sanitized provider response
  created_at    timestamptz not null default now()
);
create index idx_payment_tx_reference on public.payment_transactions (reference);

-- ---------------------------------------------------------------------
-- Budgets & expenditures
-- ---------------------------------------------------------------------
create table public.budgets (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references public.projects (id) on delete restrict,
  title         text not null,
  period_start  date,
  period_end    date,
  amount_minor  bigint not null check (amount_minor > 0),
  currency      text not null default 'GHS',
  status        public.budget_status not null default 'draft',
  notes         text,
  created_by    uuid references auth.users (id) on delete set null,
  approved_by   uuid references auth.users (id) on delete set null,
  approved_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint budgets_period check (period_end is null or period_start is null or period_end >= period_start),
  constraint budgets_four_eyes check (approved_by is null or approved_by <> created_by)
);
create index idx_budgets_project on public.budgets (project_id);
create trigger trg_budgets_updated before update on public.budgets
  for each row execute function public.set_updated_at();
create trigger trg_audit_budgets after insert or update or delete on public.budgets
  for each row execute function public.audit_trigger();

create table public.expenditures (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references public.projects (id) on delete restrict,
  budget_id     uuid references public.budgets (id) on delete set null,
  description   text not null,
  category      text,
  payee         text,
  amount_minor  bigint not null check (amount_minor > 0),
  currency      text not null default 'GHS',
  spent_on      date,
  receipt_path  text,                       -- private "receipts" storage bucket
  status        public.expenditure_status not null default 'submitted',
  submitted_by  uuid references auth.users (id) on delete set null,
  reviewed_by   uuid references auth.users (id) on delete set null,
  reviewed_at   timestamptz,
  review_note   text,
  paid_by       uuid references auth.users (id) on delete set null,
  paid_at       timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint expenditures_four_eyes check (reviewed_by is null or reviewed_by <> submitted_by)
);
create index idx_expenditures_project on public.expenditures (project_id, status);
create trigger trg_expenditures_updated before update on public.expenditures
  for each row execute function public.set_updated_at();
create trigger trg_audit_expenditures after insert or update or delete on public.expenditures
  for each row execute function public.audit_trigger();

-- Financial reports: a snapshot of aggregates (no donor data), prepared by one
-- person and approved by a different person before it can be published.
create table public.financial_reports (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  period_start  date not null,
  period_end    date not null,
  snapshot      jsonb not null,
  notes         text,
  prepared_by   uuid references auth.users (id) on delete set null,
  approved_by   uuid references auth.users (id) on delete set null,
  approved_at   timestamptz,
  is_published  boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint fin_reports_period check (period_end >= period_start),
  constraint fin_reports_four_eyes check (approved_by is null or approved_by <> prepared_by),
  constraint fin_reports_publish_requires_approval check (not is_published or approved_by is not null)
);
create trigger trg_audit_financial_reports after insert or update or delete on public.financial_reports
  for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------
-- Public submissions
-- ---------------------------------------------------------------------
create table public.volunteers (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null,
  email         text not null,
  phone         text,
  location      text,
  skills        text,
  interests     text[] not null default '{}',
  availability  text,
  motivation    text,
  consent       boolean not null check (consent),
  status        public.enquiry_status not null default 'new',
  internal_notes text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index idx_volunteers_status on public.volunteers (status, created_at desc);
create trigger trg_volunteers_updated before update on public.volunteers
  for each row execute function public.set_updated_at();

create table public.partnership_enquiries (
  id                uuid primary key default gen_random_uuid(),
  organization      text not null,
  contact_person    text not null,
  email             text not null,
  phone             text,
  partnership_type  text not null,
  message           text not null,
  consent           boolean not null check (consent),
  status            public.enquiry_status not null default 'new',
  internal_notes    text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index idx_partnerships_status on public.partnership_enquiries (status, created_at desc);
create trigger trg_partnerships_updated before update on public.partnership_enquiries
  for each row execute function public.set_updated_at();

create table public.contact_messages (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text not null,
  phone           text,
  subject         text not null,
  message         text not null,
  consent         boolean not null check (consent),
  status          public.enquiry_status not null default 'new',
  internal_notes  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index idx_contact_status on public.contact_messages (status, created_at desc);
create trigger trg_contact_updated before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Rate limiting & privacy-friendly analytics (service role only)
-- ---------------------------------------------------------------------
create table public.rate_limits (
  key           text primary key,   -- e.g. "contact:<sha256(ip+salt)>"
  window_start  timestamptz not null default now(),
  hits          int not null default 0
);

create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare r public.rate_limits;
begin
  insert into public.rate_limits as rl (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rl.hits + 1 end,
    window_start = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then now() else rl.window_start end
  returning * into r;
  -- opportunistic cleanup
  delete from public.rate_limits where window_start < now() - interval '1 day';
  return r.hits <= p_max;
end $$;

create table public.page_views (
  day    date not null default current_date,
  path   text not null check (char_length(path) <= 200),
  views  int not null default 0,
  primary key (day, path)
);

create or replace function public.increment_page_view(p_path text) returns void
language sql security definer set search_path = public as $$
  insert into public.page_views (day, path, views) values (current_date, left(p_path, 200), 1)
  on conflict (day, path) do update set views = public.page_views.views + 1
$$;

-- =====================================================================
-- FINANCE FUNCTIONS (the only way authenticated users can write finance data)
-- =====================================================================
create or replace function public.gen_reference(prefix text) returns text
language sql volatile as $$
  select prefix || '-' || to_char(now(), 'YYYYMMDD') || '-' ||
         upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
$$;

-- Financial Secretary (or Treasurer) records a manual contribution → pending.
create or replace function public.record_manual_donation(
  p_donor_name text, p_donor_email text, p_donor_phone text, p_project_id uuid,
  p_amount_minor bigint, p_currency text, p_method text, p_received_on date,
  p_notes text, p_is_anonymous boolean
) returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not public.has_any_role(array['financial_secretary', 'treasurer']::public.admin_role[]) then
    raise exception 'Not authorised to record donations' using errcode = '42501';
  end if;
  insert into public.donations (reference, provider, method, status, amount_minor, currency, project_id,
    donor_name, donor_email, donor_phone, is_anonymous, received_on, notes, recorded_by)
  values (public.gen_reference('MAN'), 'manual', p_method, 'pending', p_amount_minor,
    coalesce(nullif(p_currency, ''), 'GHS'), p_project_id, p_donor_name, nullif(p_donor_email, ''),
    nullif(p_donor_phone, ''), coalesce(p_is_anonymous, false), p_received_on, p_notes, auth.uid())
  returning id into new_id;
  return new_id;
end $$;

-- Treasurer (or super_admin) confirms the money was received — must be a different person.
create or replace function public.review_manual_donation(p_id uuid, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare d public.donations;
begin
  if not public.has_any_role(array['treasurer', 'super_admin']::public.admin_role[]) then
    raise exception 'Not authorised to verify donations' using errcode = '42501';
  end if;
  select * into d from public.donations where id = p_id for update;
  if not found then raise exception 'Donation not found'; end if;
  if d.provider <> 'manual' then raise exception 'Online donations are verified automatically with the payment provider'; end if;
  if d.status <> 'pending' then raise exception 'Donation has already been reviewed'; end if;
  if d.recorded_by = auth.uid() then
    raise exception 'Separation of duties: the person who recorded a donation cannot verify it';
  end if;
  update public.donations set
    status = case when p_approve then 'successful'::public.donation_status else 'rejected'::public.donation_status end,
    verified_by = auth.uid(), verified_at = now(), review_note = p_note,
    paid_at = case when p_approve then coalesce(received_on::timestamptz, now()) end
  where id = p_id;
end $$;

create or replace function public.create_budget(
  p_project_id uuid, p_title text, p_amount_minor bigint, p_currency text,
  p_period_start date, p_period_end date, p_notes text
) returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not public.has_any_role(array['treasurer', 'financial_secretary']::public.admin_role[]) then
    raise exception 'Not authorised to create budgets' using errcode = '42501';
  end if;
  insert into public.budgets (project_id, title, amount_minor, currency, period_start, period_end, notes, created_by)
  values (p_project_id, p_title, p_amount_minor, coalesce(nullif(p_currency, ''), 'GHS'), p_period_start, p_period_end, p_notes, auth.uid())
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.approve_budget(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b public.budgets;
begin
  if not public.has_any_role(array['treasurer', 'super_admin']::public.admin_role[]) then
    raise exception 'Not authorised to approve budgets' using errcode = '42501';
  end if;
  select * into b from public.budgets where id = p_id for update;
  if not found then raise exception 'Budget not found'; end if;
  if b.status <> 'draft' then raise exception 'Only draft budgets can be approved'; end if;
  if b.created_by = auth.uid() then
    raise exception 'Separation of duties: the person who created a budget cannot approve it';
  end if;
  update public.budgets set status = 'approved', approved_by = auth.uid(), approved_at = now() where id = p_id;
end $$;

create or replace function public.submit_expenditure(
  p_project_id uuid, p_budget_id uuid, p_description text, p_category text, p_payee text,
  p_amount_minor bigint, p_currency text, p_spent_on date, p_receipt_path text
) returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not public.has_any_role(array['treasurer', 'financial_secretary']::public.admin_role[]) then
    raise exception 'Not authorised to submit expenditures' using errcode = '42501';
  end if;
  insert into public.expenditures (project_id, budget_id, description, category, payee, amount_minor,
    currency, spent_on, receipt_path, submitted_by)
  values (p_project_id, p_budget_id, p_description, p_category, p_payee, p_amount_minor,
    coalesce(nullif(p_currency, ''), 'GHS'), p_spent_on, p_receipt_path, auth.uid())
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.review_expenditure(p_id uuid, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare e public.expenditures;
begin
  if not public.has_any_role(array['treasurer', 'super_admin']::public.admin_role[]) then
    raise exception 'Not authorised to review expenditures' using errcode = '42501';
  end if;
  select * into e from public.expenditures where id = p_id for update;
  if not found then raise exception 'Expenditure not found'; end if;
  if e.status <> 'submitted' then raise exception 'Expenditure has already been reviewed'; end if;
  if e.submitted_by = auth.uid() then
    raise exception 'Separation of duties: the person who submitted an expenditure cannot approve it';
  end if;
  update public.expenditures set
    status = case when p_approve then 'approved'::public.expenditure_status else 'rejected'::public.expenditure_status end,
    reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note
  where id = p_id;
end $$;

create or replace function public.mark_expenditure_paid(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare e public.expenditures;
begin
  if not public.has_any_role(array['treasurer', 'financial_secretary']::public.admin_role[]) then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  select * into e from public.expenditures where id = p_id for update;
  if not found then raise exception 'Expenditure not found'; end if;
  if e.status <> 'approved' then raise exception 'Only approved expenditures can be marked as paid'; end if;
  update public.expenditures set status = 'paid', paid_by = auth.uid(), paid_at = now() where id = p_id;
end $$;

-- Aggregates only — never donor-identifying information.
create or replace function public.compute_financial_snapshot(p_start date, p_end date) returns jsonb
language sql stable security definer set search_path = public as $$
  with d as (
    select project_id, currency, sum(amount_minor) total, count(*) n
    from public.donations
    where status = 'successful' and coalesce(paid_at, created_at)::date between p_start and p_end
    group by project_id, currency
  ), e as (
    select project_id, currency, sum(amount_minor) total, count(*) n
    from public.expenditures
    where status = 'paid' and coalesce(spent_on, paid_at::date) between p_start and p_end
    group by project_id, currency
  )
  select jsonb_build_object(
    'period_start', p_start, 'period_end', p_end, 'generated_at', now(),
    'donations_total_minor', coalesce((select sum(total) from d), 0),
    'donations_count', coalesce((select sum(n) from d), 0),
    'expenditure_total_minor', coalesce((select sum(total) from e), 0),
    'expenditure_count', coalesce((select sum(n) from e), 0),
    'by_project', coalesce((
      select jsonb_agg(jsonb_build_object(
        'project', coalesce(p.title, 'General fund'),
        'donations_minor', coalesce(dd.total, 0),
        'expenditure_minor', coalesce(ee.total, 0)))
      from (select project_id from d union select project_id from e) ids
      left join public.projects p on p.id = ids.project_id
      left join (select project_id, sum(total) total from d group by project_id) dd on dd.project_id is not distinct from ids.project_id
      left join (select project_id, sum(total) total from e group by project_id) ee on ee.project_id is not distinct from ids.project_id
    ), '[]'::jsonb)
  )
$$;

create or replace function public.prepare_financial_report(p_title text, p_start date, p_end date, p_notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if not public.has_any_role(array['treasurer', 'financial_secretary']::public.admin_role[]) then
    raise exception 'Not authorised to prepare financial reports' using errcode = '42501';
  end if;
  insert into public.financial_reports (title, period_start, period_end, snapshot, notes, prepared_by)
  values (p_title, p_start, p_end, public.compute_financial_snapshot(p_start, p_end), p_notes, auth.uid())
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.approve_financial_report(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r public.financial_reports;
begin
  if not public.has_any_role(array['super_admin', 'auditor', 'treasurer']::public.admin_role[]) then
    raise exception 'Not authorised to approve financial reports' using errcode = '42501';
  end if;
  select * into r from public.financial_reports where id = p_id for update;
  if not found then raise exception 'Report not found'; end if;
  if r.approved_by is not null then raise exception 'Report already approved'; end if;
  if r.prepared_by = auth.uid() then
    raise exception 'Separation of duties: the person who prepared a report cannot approve it';
  end if;
  update public.financial_reports set approved_by = auth.uid(), approved_at = now() where id = p_id;
end $$;

create or replace function public.set_financial_report_published(p_id uuid, p_published boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_any_role(array['super_admin', 'treasurer']::public.admin_role[]) then
    raise exception 'Not authorised to publish financial reports' using errcode = '42501';
  end if;
  update public.financial_reports
    set is_published = p_published, published_at = case when p_published then now() end
  where id = p_id;
  if not found then raise exception 'Report not found'; end if;
end $$;

-- Per-project balances (respects caller's RLS via security_invoker).
create view public.project_financials with (security_invoker = true) as
select
  p.id as project_id, p.title,
  coalesce((select sum(amount_minor) from public.budgets b where b.project_id = p.id and b.status in ('approved', 'closed')), 0) as budget_minor,
  coalesce((select sum(amount_minor) from public.donations d where d.project_id = p.id and d.status = 'successful'), 0) as donations_minor,
  coalesce((select sum(amount_minor) from public.expenditures e where e.project_id = p.id and e.status = 'paid'), 0) as spent_minor,
  coalesce((select sum(amount_minor) from public.expenditures e where e.project_id = p.id and e.status = 'approved'), 0) as committed_minor
from public.projects p;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.admin_profiles        enable row level security;
alter table public.audit_log             enable row level security;
alter table public.site_settings         enable row level security;
alter table public.team_members          enable row level security;
alter table public.projects              enable row level security;
alter table public.news_posts            enable row level security;
alter table public.gallery_items         enable row level security;
alter table public.impact_reports        enable row level security;
alter table public.donations             enable row level security;
alter table public.payment_transactions  enable row level security;
alter table public.budgets               enable row level security;
alter table public.expenditures          enable row level security;
alter table public.financial_reports     enable row level security;
alter table public.volunteers            enable row level security;
alter table public.partnership_enquiries enable row level security;
alter table public.contact_messages      enable row level security;
alter table public.rate_limits           enable row level security;
alter table public.page_views            enable row level security;

-- admin_profiles
create policy "admins read own profile" on public.admin_profiles for select to authenticated
  using (user_id = auth.uid() or public.has_any_role(array['super_admin']::public.admin_role[]));
create policy "super admins manage profiles" on public.admin_profiles for all to authenticated
  using (public.has_any_role(array['super_admin']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin']::public.admin_role[]));

-- audit log: read for super_admin + auditor; no writes except triggers
create policy "audit readers" on public.audit_log for select to authenticated
  using (public.has_any_role(array['super_admin', 'auditor']::public.admin_role[]));

-- site settings
create policy "public settings readable" on public.site_settings for select to anon, authenticated
  using (is_public or public.is_admin());
create policy "content settings managed" on public.site_settings for all to authenticated
  using (
    public.has_any_role(array['super_admin']::public.admin_role[])
    or (key not like 'finance.%' and public.has_any_role(array['content_manager']::public.admin_role[]))
    or (key like 'finance.%' and public.has_any_role(array['treasurer']::public.admin_role[]))
  )
  with check (
    public.has_any_role(array['super_admin']::public.admin_role[])
    or (key not like 'finance.%' and public.has_any_role(array['content_manager']::public.admin_role[]))
    or (key like 'finance.%' and public.has_any_role(array['treasurer']::public.admin_role[]))
  );

-- public content tables: published rows readable by everyone; content managers manage all
create policy "published team readable" on public.team_members for select to anon, authenticated
  using (is_published or public.is_admin());
create policy "content managers manage team" on public.team_members for all to authenticated
  using (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]));

create policy "published projects readable" on public.projects for select to anon, authenticated
  using (is_published or public.is_admin());
create policy "content managers manage projects" on public.projects for all to authenticated
  using (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]));

create policy "published news readable" on public.news_posts for select to anon, authenticated
  using ((is_published and published_at <= now()) or public.is_admin());
create policy "content managers manage news" on public.news_posts for all to authenticated
  using (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]));

create policy "published gallery readable" on public.gallery_items for select to anon, authenticated
  using (is_published or public.is_admin());
create policy "content managers manage gallery" on public.gallery_items for all to authenticated
  using (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]));

create policy "published impact readable" on public.impact_reports for select to anon, authenticated
  using (is_published or public.is_admin());
create policy "content managers manage impact" on public.impact_reports for all to authenticated
  using (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'content_manager']::public.admin_role[]));

-- finance: READ only via RLS; all writes go through the functions above (or the
-- service role for verified Paystack payments).
create policy "finance roles read donations" on public.donations for select to authenticated
  using (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary', 'auditor']::public.admin_role[]));
create policy "finance roles read transactions" on public.payment_transactions for select to authenticated
  using (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary', 'auditor']::public.admin_role[]));
create policy "finance roles read budgets" on public.budgets for select to authenticated
  using (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary', 'auditor']::public.admin_role[]));
create policy "finance roles read expenditures" on public.expenditures for select to authenticated
  using (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary', 'auditor']::public.admin_role[]));
create policy "published financial reports readable" on public.financial_reports for select to anon, authenticated
  using (is_published or public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary', 'auditor']::public.admin_role[]));

-- submissions: inserted by the server (service role) after validation + spam checks.
create policy "outreach reads volunteers" on public.volunteers for select to authenticated
  using (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]));
create policy "outreach updates volunteers" on public.volunteers for update to authenticated
  using (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]));
create policy "super admin deletes volunteers" on public.volunteers for delete to authenticated
  using (public.has_any_role(array['super_admin']::public.admin_role[]));

create policy "outreach reads partnerships" on public.partnership_enquiries for select to authenticated
  using (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]));
create policy "outreach updates partnerships" on public.partnership_enquiries for update to authenticated
  using (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]));
create policy "super admin deletes partnerships" on public.partnership_enquiries for delete to authenticated
  using (public.has_any_role(array['super_admin']::public.admin_role[]));

create policy "outreach reads messages" on public.contact_messages for select to authenticated
  using (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]));
create policy "outreach updates messages" on public.contact_messages for update to authenticated
  using (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'outreach_manager']::public.admin_role[]));
create policy "super admin deletes messages" on public.contact_messages for delete to authenticated
  using (public.has_any_role(array['super_admin']::public.admin_role[]));

-- analytics readable by any active admin; rate_limits has no policies (service role only)
create policy "admins read page views" on public.page_views for select to authenticated
  using (public.is_admin());

-- =====================================================================
-- FUNCTION PRIVILEGES
-- =====================================================================
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to service_role;
grant execute on function public.current_admin_role(), public.has_any_role(public.admin_role[]), public.is_admin()
  to anon, authenticated;
grant execute on function
  public.record_manual_donation(text, text, text, uuid, bigint, text, text, date, text, boolean),
  public.review_manual_donation(uuid, boolean, text),
  public.create_budget(uuid, text, bigint, text, date, date, text),
  public.approve_budget(uuid),
  public.submit_expenditure(uuid, uuid, text, text, text, bigint, text, date, text),
  public.review_expenditure(uuid, boolean, text),
  public.mark_expenditure_paid(uuid),
  public.prepare_financial_report(text, date, date, text),
  public.approve_financial_report(uuid),
  public.set_financial_report_published(uuid, boolean)
  to authenticated;
revoke execute on function public.check_rate_limit(text, int, int), public.increment_page_view(text),
  public.compute_financial_snapshot(date, date) from authenticated;
grant execute on function public.check_rate_limit(text, int, int), public.increment_page_view(text),
  public.compute_financial_snapshot(date, date) to service_role;

-- =====================================================================
-- STORAGE BUCKETS
-- media: public website images (uploads go through the server after a role check)
-- receipts: PRIVATE expenditure receipts (served via short-lived signed URLs)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- =====================================================================
-- TABLE PRIVILEGES (RLS above decides which rows each role can touch)
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;
grant select on public.site_settings, public.team_members, public.projects, public.news_posts,
  public.gallery_items, public.impact_reports, public.financial_reports to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke all on public.project_financials from anon;
revoke insert, update, delete on public.audit_log, public.donations, public.payment_transactions,
  public.budgets, public.expenditures, public.financial_reports, public.rate_limits, public.page_views
  from authenticated;
