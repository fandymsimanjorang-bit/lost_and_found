-- ===========================================================================
-- Campus Lost and Found USU — 0001 — Skema inti
-- ===========================================================================
-- Tabel utama, enum, indeks, dan helper `is_admin()`.
-- Semua nama kolom dibuat konsisten dengan bentuk data yang dipakai frontend.
-- ===========================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enum
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('USER', 'ADMIN');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_type as enum ('hilang', 'ditemukan');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum (
    'MENUNGGU_VERIFIKASI',
    'TERVERIFIKASI',
    'DALAM_PROSES_KLAIM',
    'BARANG_DIKEMBALIKAN',
    'DITOLAK'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.claim_status as enum ('MENUNGGU_VERIFIKASI', 'DISETUJUI', 'DITOLAK');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_audience as enum ('USER', 'ADMIN');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Profil pengguna (1:1 dengan auth.users)
-- Role disimpan di sini, BUKAN di user_metadata, agar tidak bisa diubah klien.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Pengguna USU',
  nim text,
  phone text,
  faculty text default 'Civitas USU',
  role public.user_role not null default 'USER',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Laporan barang
-- Kontak pelapor berada di kolom terpisah dan TIDAK pernah masuk public view.
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id text primary key,
  type public.report_type not null,
  name text not null,
  category text not null,
  location text not null,
  event_date date not null,
  description text not null,
  status public.report_status not null default 'MENUNGGU_VERIFIKASI',
  rejection_reason text,
  photo_path text,
  reporter_id uuid references public.profiles (id) on delete set null,
  reporter_name text not null,
  reporter_nim text,
  reporter_faculty text,
  contact_phone text not null,
  contact_email text,
  reported_at timestamptz not null default now(),
  verified_at timestamptz,
  returned_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Klaim barang ditemukan
-- ---------------------------------------------------------------------------
create table if not exists public.claims (
  id text primary key,
  report_id text not null references public.reports (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  nim text,
  phone text not null,
  proof text not null,
  proof_path text,
  status public.claim_status not null default 'MENUNGGU_VERIFIKASI',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Info penemuan untuk laporan barang hilang ("Saya Menemukan Barang Ini")
-- ---------------------------------------------------------------------------
create table if not exists public.inquiries (
  id text primary key,
  report_id text not null references public.reports (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  nim text,
  phone text not null,
  note text not null,
  photo_path text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Notifikasi in-app, dipisah per audiens
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  audience public.notification_audience not null default 'USER',
  user_id uuid references public.profiles (id) on delete cascade,
  title text not null,
  message text not null,
  tone text not null default 'info',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_audience_target check (
    (audience = 'ADMIN' and user_id is null)
    or (audience = 'USER' and user_id is not null)
  )
);

-- ---------------------------------------------------------------------------
-- Audit log sederhana (akses/aksi penting admin)
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  report_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indeks
-- ---------------------------------------------------------------------------
create index if not exists reports_status_idx on public.reports (status);
create index if not exists reports_reported_at_idx on public.reports (reported_at desc);
create index if not exists reports_public_idx
  on public.reports (status, reported_at desc)
  where deleted_at is null;
create index if not exists reports_reporter_id_idx on public.reports (reporter_id);
create index if not exists claims_report_id_idx on public.claims (report_id);
create index if not exists inquiries_report_id_idx on public.inquiries (report_id);
create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_admin_idx
  on public.notifications (audience, created_at desc)
  where audience = 'ADMIN';
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- Helper: apakah pengguna saat ini admin?
-- Security definer agar bisa dipakai di RLS/policy tanpa rekursi.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'ADMIN'
  );
$$;

-- ---------------------------------------------------------------------------
-- Generator kode laporan: CLF-YYYY-XXXX
-- ---------------------------------------------------------------------------
create or replace function public.generate_report_code()
returns text
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_year text := to_char(now() at time zone 'Asia/Jakarta', 'YYYY');
  v_next integer;
begin
  perform pg_advisory_xact_lock(hashtext('clf_report_code'));
  select coalesce(
           max((regexp_match(id, '^CLF-' || v_year || '-([0-9]+)$'))[1]::integer),
           0
         ) + 1
    into v_next
    from public.reports
   where id like 'CLF-' || v_year || '-%';

  return 'CLF-' || v_year || '-' || lpad(v_next::text, 4, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Generator kode klaim: CLM-XXXX
-- ---------------------------------------------------------------------------
create or replace function public.generate_claim_code()
returns text
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_next integer;
begin
  perform pg_advisory_xact_lock(hashtext('clf_claim_code'));
  select coalesce(max((regexp_match(id, '^CLM-([0-9]+)$'))[1]::integer), 0) + 1
    into v_next
    from public.claims
   where id like 'CLM-%';

  return 'CLM-' || lpad(v_next::text, 4, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Generator kode info penemuan: FIN-XXXX
-- ---------------------------------------------------------------------------
create or replace function public.generate_inquiry_code()
returns text
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_next integer;
begin
  perform pg_advisory_xact_lock(hashtext('clf_inquiry_code'));
  select coalesce(max((regexp_match(id, '^FIN-([0-9]+)$'))[1]::integer), 0) + 1
    into v_next
    from public.inquiries
   where id like 'FIN-%';

  return 'FIN-' || lpad(v_next::text, 4, '0');
end;
$$;

-- Default kode dipasang setelah fungsi generator tersedia.
alter table public.reports alter column id set default public.generate_report_code();
alter table public.claims alter column id set default public.generate_claim_code();
alter table public.inquiries alter column id set default public.generate_inquiry_code();

-- ---------------------------------------------------------------------------
-- Trigger updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

drop trigger if exists claims_set_updated_at on public.claims;
create trigger claims_set_updated_at
  before update on public.claims
  for each row execute function public.set_updated_at();
