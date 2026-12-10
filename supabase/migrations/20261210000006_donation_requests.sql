-- Donors who prefer to receive the foundation's payment details privately
-- (bank transfer / Mobile Money) submit a request; finance officers reply.
-- A request is NOT a donation: money is only recorded through
-- record_manual_donation + Treasurer verification once it actually arrives.

create table public.donation_requests (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null check (char_length(full_name) between 2 and 120),
  email             text not null check (char_length(email) <= 200),
  phone             text check (char_length(phone) <= 30),
  preferred_method  text not null check (preferred_method in ('bank_transfer', 'mobile_money', 'either')),
  amount_minor      bigint check (amount_minor > 0),
  currency          text not null default 'GHS' check (currency ~ '^[A-Z]{3}$'),
  project_id        uuid references public.projects (id) on delete set null,
  message           text check (char_length(message) <= 2000),
  consent           boolean not null check (consent),
  status            public.enquiry_status not null default 'new',
  internal_notes    text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index idx_donation_requests_status on public.donation_requests (status, created_at desc);
create trigger trg_donation_requests_updated before update on public.donation_requests
  for each row execute function public.set_updated_at();

alter table public.donation_requests enable row level security;

-- Finance officers handle requests; the auditor can see them; only the Super Admin
-- deletes (data-subject deletion requests). Inserts come from the server (service role).
create policy "finance reads donation requests" on public.donation_requests for select to authenticated
  using (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary', 'auditor']::public.admin_role[]));
create policy "finance updates donation requests" on public.donation_requests for update to authenticated
  using (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary']::public.admin_role[]))
  with check (public.has_any_role(array['super_admin', 'treasurer', 'financial_secretary']::public.admin_role[]));
create policy "super admin deletes donation requests" on public.donation_requests for delete to authenticated
  using (public.has_any_role(array['super_admin']::public.admin_role[]));

-- Explicit grants (migration 5 removed default API access for new tables).
grant select, update, delete on public.donation_requests to authenticated;
grant all on public.donation_requests to service_role;
