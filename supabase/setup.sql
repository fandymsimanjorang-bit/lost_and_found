-- ===========================================================================
-- Campus Lost and Found USU — SETUP LENGKAP
-- ===========================================================================
-- Cara pakai (proyek Supabase cloud):
--   1. Buka Supabase Dashboard > SQL Editor > New query.
--   2. Salin seluruh isi file ini, lalu Run.
--   3. Buat akun admin di Authentication > Users.
--   4. Jalankan: update public.profiles set role = 'ADMIN'
--      where id = (select id from auth.users where email = 'admin@usu.ac.id');
--   5. Isi frontend/.env dengan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.
--
-- File ini adalah gabungan migrations/0001..0006 + seed.sql.
-- ===========================================================================

-- ===========================================================================
-- FILE: 20261216000100_init_schema.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” 0001 â€” Skema inti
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

-- ===========================================================================
-- FILE: 20261216000200_rls_and_views.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” 0002 â€” View publik, RLS, dan hak akses
-- ===========================================================================
-- Prinsip:
--   * Publik hanya membaca `public_reports` (tanpa kolom kontak).
--   * Tabel `reports`/`claims`/`inquiries` hanya bisa dibaca admin.
--   * Semua penulisan lewat RPC security definer (lihat 0003).
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- View publik: hanya laporan yang sudah lolos verifikasi & belum dihapus.
-- Tidak ada contact_phone / contact_email / reporter_id di sini.
-- ---------------------------------------------------------------------------
create or replace view public.public_reports
with (security_invoker = false) as
select
  r.id,
  r.type,
  r.name,
  r.category,
  r.location,
  r.event_date,
  r.description,
  r.status,
  r.photo_path,
  r.reporter_name,
  r.reporter_nim,
  r.reporter_faculty,
  r.reported_at,
  r.verified_at,
  r.returned_at,
  coalesce(c.claim_count, 0) as claim_count,
  c.latest_claim_status,
  c.latest_claim_id
from public.reports r
left join lateral (
  select
    count(*)::integer as claim_count,
    (array_agg(cl.status order by cl.created_at desc))[1] as latest_claim_status,
    (array_agg(cl.id order by cl.created_at desc))[1] as latest_claim_id
  from public.claims cl
  where cl.report_id = r.id
) c on true
where r.deleted_at is null
  and r.status in ('TERVERIFIKASI', 'DALAM_PROSES_KLAIM', 'BARANG_DIKEMBALIKAN');

grant select on public.public_reports to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Aktifkan RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.claims enable row level security;
alter table public.inquiries enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- ---------------------------------------------------------------------------
-- Profil: pengguna boleh membaca/mengubah profilnya sendiri; admin boleh baca.
-- Perubahan role dijaga trigger di 0004.
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_self_or_admin on public.profiles;
create policy profiles_select_self_or_admin
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- Laporan: hanya admin yang boleh membaca langsung (publik lewat view).
-- Tidak ada policy insert/update/delete â†’ penulisan hanya lewat RPC.
-- ---------------------------------------------------------------------------
drop policy if exists reports_admin_select on public.reports;
create policy reports_admin_select
  on public.reports for select
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Klaim & info penemuan: hanya admin.
-- ---------------------------------------------------------------------------
drop policy if exists claims_admin_select on public.claims;
create policy claims_admin_select
  on public.claims for select
  using (public.is_admin());

drop policy if exists inquiries_admin_select on public.inquiries;
create policy inquiries_admin_select
  on public.inquiries for select
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Notifikasi: pengguna hanya melihat miliknya; admin melihat audiens ADMIN.
-- ---------------------------------------------------------------------------
drop policy if exists notifications_select_own_or_admin on public.notifications;
create policy notifications_select_own_or_admin
  on public.notifications for select
  using (
    (audience = 'USER' and user_id = auth.uid())
    or (audience = 'ADMIN' and public.is_admin())
  );

drop policy if exists notifications_update_own_or_admin on public.notifications;
create policy notifications_update_own_or_admin
  on public.notifications for update
  using (
    (audience = 'USER' and user_id = auth.uid())
    or (audience = 'ADMIN' and public.is_admin())
  )
  with check (
    (audience = 'USER' and user_id = auth.uid())
    or (audience = 'ADMIN' and public.is_admin())
  );

-- ---------------------------------------------------------------------------
-- Audit log: hanya admin.
-- ---------------------------------------------------------------------------
drop policy if exists audit_logs_admin_select on public.audit_logs;
create policy audit_logs_admin_select
  on public.audit_logs for select
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Hak akses tabel.
-- Semua penulisan data inti dicabut dari anon/authenticated; RPC yang menulis.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.reports to authenticated;
grant select on public.claims to authenticated;
grant select on public.inquiries to authenticated;
grant select on public.audit_logs to authenticated;
grant select, update on public.profiles to authenticated;
grant select, update on public.notifications to authenticated;

revoke insert, update, delete on public.reports from anon, authenticated;
revoke insert, update, delete on public.claims from anon, authenticated;
revoke insert, update, delete on public.inquiries from anon, authenticated;
revoke insert, update, delete on public.audit_logs from anon, authenticated;
revoke insert, delete on public.profiles from anon, authenticated;
revoke insert, delete on public.notifications from anon, authenticated;

-- ===========================================================================
-- FILE: 20261216000300_functions.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” 0003 â€” RPC (security definer)
-- ===========================================================================
-- Semua penulisan data inti lewat fungsi di bawah ini. Fungsi memvalidasi
-- input, menulis audit log, dan membuat notifikasi. Kontak pelapor tidak
-- pernah dikembalikan oleh fungsi publik.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Bentuk JSON lengkap untuk admin (termasuk kontak, klaim, info penemuan).
-- Hanya dipanggil oleh RPC admin; execute dicabut dari anon.
-- ---------------------------------------------------------------------------
create or replace function public.report_admin_json(r public.reports)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', r.id,
    'type', r.type,
    'name', r.name,
    'category', r.category,
    'location', r.location,
    'event_date', r.event_date,
    'description', r.description,
    'status', r.status,
    'rejection_reason', r.rejection_reason,
    'photo_path', r.photo_path,
    'reporter', jsonb_build_object(
      'name', r.reporter_name,
      'nim', r.reporter_nim,
      'faculty', r.reporter_faculty
    ),
    'contact', jsonb_build_object(
      'phone', r.contact_phone,
      'email', r.contact_email
    ),
    'reported_at', r.reported_at,
    'verified_at', r.verified_at,
    'returned_at', r.returned_at,
    'claims', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'nim', c.nim,
        'phone', c.phone,
        'proof', c.proof,
        'status', c.status,
        'created_at', c.created_at
      ) order by c.created_at)
      from public.claims c
      where c.report_id = r.id
    ), '[]'::jsonb),
    'inquiries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id,
        'name', i.name,
        'nim', i.nim,
        'phone', i.phone,
        'note', i.note,
        'photo_path', i.photo_path,
        'created_at', i.created_at
      ) order by i.created_at)
      from public.inquiries i
      where i.report_id = r.id
    ), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------------------
-- Publik: kirim laporan baru (status awal selalu MENUNGGU_VERIFIKASI)
-- ---------------------------------------------------------------------------
create or replace function public.submit_report(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_id text := nullif(trim(coalesce(p_payload ->> 'id', '')), '');
  v_type_text text := coalesce(p_payload ->> 'type', '');
  v_type public.report_type;
  v_name text := trim(coalesce(p_payload ->> 'name', ''));
  v_category text := trim(coalesce(p_payload ->> 'category', ''));
  v_location text := trim(coalesce(p_payload ->> 'location', ''));
  v_event_date date;
  v_description text := trim(coalesce(p_payload ->> 'description', ''));
  v_photo_path text := nullif(trim(coalesce(p_payload ->> 'photo_path', '')), '');
  v_reporter_name text := trim(coalesce(p_payload ->> 'reporter_name', ''));
  v_reporter_nim text := nullif(trim(coalesce(p_payload ->> 'reporter_nim', '')), '');
  v_reporter_faculty text := coalesce(
    nullif(trim(coalesce(p_payload ->> 'reporter_faculty', '')), ''),
    'Civitas USU'
  );
  v_contact_phone text := regexp_replace(
    coalesce(p_payload ->> 'contact_phone', ''),
    '[^0-9+]',
    '',
    'g'
  );
  v_contact_email text := nullif(trim(coalesce(p_payload ->> 'contact_email', '')), '');
  v_status public.report_status := 'MENUNGGU_VERIFIKASI';
begin
  if v_type_text not in ('hilang', 'ditemukan') then
    raise exception 'Tipe laporan tidak valid.' using errcode = '22023';
  end if;
  v_type := v_type_text::public.report_type;

  if length(v_name) < 3 then
    raise exception 'Nama barang minimal 3 karakter.' using errcode = '22023';
  end if;
  if v_category = '' or v_location = '' then
    raise exception 'Kategori dan lokasi wajib diisi.' using errcode = '22023';
  end if;
  if length(v_description) < 10 then
    raise exception 'Deskripsi barang minimal 10 karakter.' using errcode = '22023';
  end if;
  if v_reporter_name = '' then
    raise exception 'Nama pelapor wajib diisi.' using errcode = '22023';
  end if;
  if length(v_contact_phone) < 8 then
    raise exception 'Nomor WhatsApp tidak valid.' using errcode = '22023';
  end if;

  begin
    v_event_date := coalesce(
      nullif(p_payload ->> 'event_date', '')::date,
      current_date
    );
  exception when others then
    raise exception 'Tanggal kejadian tidak valid.' using errcode = '22023';
  end;

  -- Jangan pernah menyimpan data URL base64 ke database.
  if v_photo_path like 'data:%' then
    v_photo_path := null;
  end if;
  if v_reporter_nim = 'â€”' then
    v_reporter_nim := null;
  end if;
  if v_contact_email = 'â€”' then
    v_contact_email := null;
  end if;

  -- Pakai ID dari klien bila valid & belum dipakai; jika tidak, generate.
  if v_id is null
     or v_id !~ '^CLF-[0-9]{4}-[0-9]{4}$'
     or exists (select 1 from public.reports where id = v_id) then
    v_id := public.generate_report_code();
  end if;

  insert into public.reports (
    id, type, name, category, location, event_date, description, status,
    photo_path, reporter_id, reporter_name, reporter_nim, reporter_faculty,
    contact_phone, contact_email, reported_at
  ) values (
    v_id, v_type, v_name, v_category, v_location, v_event_date, v_description, v_status,
    v_photo_path, v_uid, v_reporter_name, v_reporter_nim, v_reporter_faculty,
    v_contact_phone, v_contact_email, now()
  );

  insert into public.notifications (audience, user_id, title, message, tone, link)
  values (
    'ADMIN', null,
    'Laporan baru menunggu verifikasi',
    v_reporter_name || ' mengirim laporan "' || v_name || '".',
    'warning', '/admin'
  );

  if v_uid is not null then
    insert into public.notifications (audience, user_id, title, message, tone, link)
    values (
      'USER', v_uid,
      'Laporan menunggu verifikasi',
      'Laporan "' || v_name || '" akan ditinjau admin dalam 1Ã—24 jam.',
      'warning', '/barang/' || v_id
    );
  end if;

  insert into public.audit_logs (actor_id, action, report_id, details)
  values (
    v_uid, 'REPORT_CREATED', v_id,
    jsonb_build_object('type', v_type, 'status', v_status)
  );

  return jsonb_build_object(
    'id', v_id,
    'status', v_status,
    'reported_at', now()
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Publik: ajukan klaim untuk barang ditemukan
-- ---------------------------------------------------------------------------
create or replace function public.submit_claim(p_report_id text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports%rowtype;
  v_id text;
  v_name text := trim(coalesce(p_payload ->> 'name', ''));
  v_nim text := nullif(trim(coalesce(p_payload ->> 'nim', '')), '');
  v_phone text := regexp_replace(coalesce(p_payload ->> 'phone', ''), '[^0-9+]', '', 'g');
  v_proof text := trim(coalesce(p_payload ->> 'proof', p_payload ->> 'note', ''));
  v_proof_path text := nullif(trim(coalesce(p_payload ->> 'proof_path', '')), '');
begin
  select * into v_report
    from public.reports
   where id = p_report_id
     and deleted_at is null
   for update;

  if not found then
    raise exception 'Laporan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v_report.type <> 'ditemukan' then
    raise exception 'Klaim hanya berlaku untuk laporan barang ditemukan.' using errcode = '22023';
  end if;
  if v_report.status not in ('TERVERIFIKASI', 'DALAM_PROSES_KLAIM') then
    raise exception 'Klaim hanya dapat diajukan untuk laporan terverifikasi.' using errcode = '22023';
  end if;
  if v_name = '' or length(v_phone) < 8 or length(v_proof) < 10 then
    raise exception 'Data klaim belum lengkap.' using errcode = '22023';
  end if;
  if v_nim = 'â€”' then
    v_nim := null;
  end if;
  if v_proof_path like 'data:%' then
    v_proof_path := null;
  end if;

  v_id := public.generate_claim_code();

  insert into public.claims (
    id, report_id, user_id, name, nim, phone, proof, proof_path, status
  ) values (
    v_id, p_report_id, v_uid, v_name, v_nim, v_phone, v_proof, v_proof_path,
    'MENUNGGU_VERIFIKASI'
  );

  if v_report.status = 'TERVERIFIKASI' then
    update public.reports
       set status = 'DALAM_PROSES_KLAIM'
     where id = p_report_id;
  end if;

  if v_report.reporter_id is not null then
    insert into public.notifications (audience, user_id, title, message, tone, link)
    values (
      'USER', v_report.reporter_id,
      'Klaim baru diajukan',
      'Ada klaim untuk laporan "' || v_report.name || '". Admin akan memverifikasi.',
      'info', '/barang/' || p_report_id
    );
  end if;

  insert into public.notifications (audience, user_id, title, message, tone, link)
  values (
    'ADMIN', null,
    'Klaim baru diajukan',
    v_name || ' mengajukan klaim untuk "' || v_report.name || '".',
    'info', '/admin'
  );

  insert into public.audit_logs (actor_id, action, report_id, details)
  values (
    v_uid, 'CLAIM_CREATED', p_report_id,
    jsonb_build_object('claim_id', v_id)
  );

  return jsonb_build_object(
    'id', v_id,
    'status', 'MENUNGGU_VERIFIKASI',
    'created_at', now()
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Publik: kirim info penemuan untuk laporan barang hilang
-- ---------------------------------------------------------------------------
create or replace function public.submit_inquiry(p_report_id text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_report public.reports%rowtype;
  v_id text;
  v_name text := trim(coalesce(p_payload ->> 'name', ''));
  v_nim text := nullif(trim(coalesce(p_payload ->> 'nim', '')), '');
  v_phone text := regexp_replace(coalesce(p_payload ->> 'phone', ''), '[^0-9+]', '', 'g');
  v_note text := trim(coalesce(p_payload ->> 'note', p_payload ->> 'proof', ''));
  v_photo_path text := nullif(trim(coalesce(p_payload ->> 'photo_path', '')), '');
begin
  select * into v_report
    from public.reports
   where id = p_report_id
     and deleted_at is null
   for update;

  if not found then
    raise exception 'Laporan tidak ditemukan.' using errcode = 'P0002';
  end if;
  if v_report.type <> 'hilang' then
    raise exception 'Info penemuan hanya berlaku untuk laporan barang hilang.' using errcode = '22023';
  end if;
  if v_report.status not in ('TERVERIFIKASI', 'DALAM_PROSES_KLAIM') then
    raise exception 'Laporan ini belum dapat menerima info penemuan.' using errcode = '22023';
  end if;
  if v_name = '' or length(v_phone) < 8 or length(v_note) < 10 then
    raise exception 'Data info penemuan belum lengkap.' using errcode = '22023';
  end if;
  if v_nim = 'â€”' then
    v_nim := null;
  end if;
  if v_photo_path like 'data:%' then
    v_photo_path := null;
  end if;

  v_id := public.generate_inquiry_code();

  insert into public.inquiries (
    id, report_id, user_id, name, nim, phone, note, photo_path
  ) values (
    v_id, p_report_id, v_uid, v_name, v_nim, v_phone, v_note, v_photo_path
  );

  if v_report.reporter_id is not null then
    insert into public.notifications (audience, user_id, title, message, tone, link)
    values (
      'USER', v_report.reporter_id,
      'Info penemuan baru',
      'Seseorang melaporkan menemukan "' || v_report.name || '". Admin akan menghubungkan kalian.',
      'info', '/barang/' || p_report_id
    );
  end if;

  insert into public.notifications (audience, user_id, title, message, tone, link)
  values (
    'ADMIN', null,
    'Info penemuan baru',
    v_name || ' melaporkan menemukan "' || v_report.name || '".',
    'info', '/admin'
  );

  insert into public.audit_logs (actor_id, action, report_id, details)
  values (
    v_uid, 'INQUIRY_CREATED', p_report_id,
    jsonb_build_object('inquiry_id', v_id)
  );

  return jsonb_build_object(
    'id', v_id,
    'created_at', now()
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: ubah status laporan (dengan aturan transisi)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_status(
  p_report_id text,
  p_status text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.reports%rowtype;
  v_new public.report_status;
  v_allowed public.report_status[];
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_title text;
  v_message text;
  v_tone text;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in (
    'MENUNGGU_VERIFIKASI',
    'TERVERIFIKASI',
    'DALAM_PROSES_KLAIM',
    'BARANG_DIKEMBALIKAN',
    'DITOLAK'
  ) then
    raise exception 'Status tidak valid.' using errcode = '22023';
  end if;
  v_new := p_status::public.report_status;

  select * into v_report
    from public.reports
   where id = p_report_id
     and deleted_at is null
   for update;

  if not found then
    raise exception 'Laporan tidak ditemukan.' using errcode = 'P0002';
  end if;

  v_allowed := case v_report.status
    when 'MENUNGGU_VERIFIKASI' then array['TERVERIFIKASI', 'DITOLAK']::public.report_status[]
    when 'TERVERIFIKASI' then array['DALAM_PROSES_KLAIM', 'BARANG_DIKEMBALIKAN', 'DITOLAK']::public.report_status[]
    when 'DALAM_PROSES_KLAIM' then array['BARANG_DIKEMBALIKAN', 'DITOLAK']::public.report_status[]
    when 'BARANG_DIKEMBALIKAN' then array[]::public.report_status[]
    when 'DITOLAK' then array['MENUNGGU_VERIFIKASI']::public.report_status[]
    else array[]::public.report_status[]
  end;

  if not (v_new = any (v_allowed)) then
    raise exception 'Transisi status tidak valid.' using errcode = '22023';
  end if;
  if v_new = 'DITOLAK' and v_reason is null then
    raise exception 'Alasan penolakan wajib diisi.' using errcode = '22023';
  end if;

  update public.reports
     set status = v_new,
         rejection_reason = case when v_new = 'DITOLAK' then v_reason else null end,
         verified_at = case when v_new = 'TERVERIFIKASI' then now() else verified_at end,
         returned_at = case when v_new = 'BARANG_DIKEMBALIKAN' then now() else returned_at end
   where id = p_report_id;

  if v_new = 'BARANG_DIKEMBALIKAN' then
    update public.claims
       set status = 'DISETUJUI'
     where report_id = p_report_id
       and status <> 'DISETUJUI';
  end if;

  v_title := case v_new
    when 'TERVERIFIKASI' then 'Laporan diverifikasi'
    when 'DALAM_PROSES_KLAIM' then 'Klaim sedang diproses'
    when 'BARANG_DIKEMBALIKAN' then 'Barang telah dikembalikan'
    when 'DITOLAK' then 'Laporan ditolak'
    else 'Status laporan diperbarui'
  end;

  v_message := case v_new
    when 'TERVERIFIKASI' then 'Laporan "' || v_report.name || '" sudah tayang dan dapat dilihat publik.'
    when 'DALAM_PROSES_KLAIM' then 'Klaim untuk "' || v_report.name || '" sedang ditinjau admin.'
    when 'BARANG_DIKEMBALIKAN' then 'Laporan "' || v_report.name || '" ditandai selesai. Terima kasih!'
    when 'DITOLAK' then 'Laporan "' || v_report.name || '" belum dapat dipublikasikan.'
    else 'Status laporan "' || v_report.name || '" diperbarui.'
  end;

  v_tone := case v_new
    when 'DITOLAK' then 'danger'
    when 'MENUNGGU_VERIFIKASI' then 'warning'
    when 'DALAM_PROSES_KLAIM' then 'info'
    else 'success'
  end;

  if v_report.reporter_id is not null then
    insert into public.notifications (audience, user_id, title, message, tone, link)
    values (
      'USER', v_report.reporter_id,
      v_title, v_message, v_tone, '/barang/' || p_report_id
    );
  end if;

  insert into public.audit_logs (actor_id, action, report_id, details)
  values (
    auth.uid(), 'STATUS_CHANGED', p_report_id,
    jsonb_build_object('from', v_report.status, 'to', v_new, 'reason', v_reason)
  );

  return jsonb_build_object(
    'id', p_report_id,
    'status', v_new,
    'rejection_reason', case when v_new = 'DITOLAK' then v_reason else null end
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: hapus manual (soft delete) untuk spam/duplikat/tidak valid
-- ---------------------------------------------------------------------------
create or replace function public.admin_delete_report(p_report_id text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rows integer;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;

  update public.reports
     set deleted_at = now()
   where id = p_report_id
     and deleted_at is null;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return false;
  end if;

  insert into public.audit_logs (actor_id, action, report_id, details)
  values (auth.uid(), 'REPORT_SOFT_DELETED', p_report_id, '{}'::jsonb);

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: daftar semua laporan (termasuk kontak, klaim, info penemuan)
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_reports()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(public.report_admin_json(r) order by r.reported_at desc)
    from public.reports r
    where r.deleted_at is null
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: detail satu laporan
-- ---------------------------------------------------------------------------
create or replace function public.admin_get_report(p_report_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;

  return (
    select public.report_admin_json(r)
    from public.reports r
    where r.id = p_report_id
      and r.deleted_at is null
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: reset data demo (hapus semua laporan lalu impor ulang)
-- ---------------------------------------------------------------------------
create or replace function public.admin_reset_demo(p_reports jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item jsonb;
  v_claim jsonb;
  v_count integer := 0;
  v_id text;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;

  delete from public.claims;
  delete from public.inquiries;
  delete from public.reports;
  delete from public.notifications where audience = 'ADMIN';

  for v_item in
    select * from jsonb_array_elements(coalesce(p_reports, '[]'::jsonb))
  loop
    v_id := coalesce(nullif(v_item ->> 'id', ''), public.generate_report_code());

    insert into public.reports (
      id, type, name, category, location, event_date, description, status,
      rejection_reason, photo_path, reporter_id, reporter_name, reporter_nim,
      reporter_faculty, contact_phone, contact_email, reported_at, verified_at,
      returned_at
    ) values (
      v_id,
      coalesce(nullif(v_item ->> 'type', ''), 'ditemukan')::public.report_type,
      coalesce(v_item ->> 'name', 'Tanpa nama'),
      coalesce(v_item ->> 'category', 'Lainnya'),
      coalesce(v_item ->> 'location', 'Kampus USU'),
      coalesce(nullif(v_item ->> 'date', '')::date, current_date),
      coalesce(v_item ->> 'description', ''),
      coalesce(nullif(v_item ->> 'status', ''), 'MENUNGGU_VERIFIKASI')::public.report_status,
      nullif(v_item ->> 'rejectionReason', ''),
      null,
      null,
      coalesce(v_item -> 'reporter' ->> 'name', 'Pengguna USU'),
      nullif(v_item -> 'reporter' ->> 'nim', ''),
      nullif(v_item -> 'reporter' ->> 'faculty', ''),
      coalesce(
        nullif(regexp_replace(coalesce(v_item -> 'contact' ->> 'phone', ''), '[^0-9+]', '', 'g'), ''),
        '-'
      ),
      nullif(v_item -> 'contact' ->> 'email', ''),
      coalesce(nullif(v_item ->> 'reportedAt', '')::timestamptz, now()),
      nullif(v_item ->> 'verifiedAt', '')::timestamptz,
      nullif(v_item ->> 'returnedAt', '')::timestamptz
    );

    for v_claim in
      select * from jsonb_array_elements(coalesce(v_item -> 'claims', '[]'::jsonb))
    loop
      insert into public.claims (
        id, report_id, name, nim, phone, proof, status, created_at
      ) values (
        coalesce(nullif(v_claim ->> 'id', ''), public.generate_claim_code()),
        v_id,
        coalesce(v_claim ->> 'name', 'Pengguna USU'),
        nullif(v_claim ->> 'nim', ''),
        coalesce(
          nullif(regexp_replace(coalesce(v_claim ->> 'phone', ''), '[^0-9+]', '', 'g'), ''),
          '-'
        ),
        coalesce(v_claim ->> 'proof', '-'),
        coalesce(nullif(v_claim ->> 'status', ''), 'MENUNGGU_VERIFIKASI')::public.claim_status,
        coalesce(nullif(v_claim ->> 'createdAt', '')::timestamptz, now())
      ) on conflict (id) do nothing;
    end loop;

    v_count := v_count + 1;
  end loop;

  insert into public.notifications (audience, title, message, tone, link)
  values (
    'ADMIN', 'Data demo direset',
    v_count || ' laporan demo dimuat ulang.', 'info', '/admin'
  );

  insert into public.audit_logs (actor_id, action, details)
  values (
    auth.uid(), 'DEMO_RESET',
    jsonb_build_object('reports', v_count)
  );

  return jsonb_build_object('reports', v_count);
end;
$$;

-- ---------------------------------------------------------------------------
-- Notifikasi: tandai dibaca
-- ---------------------------------------------------------------------------
create or replace function public.mark_notification_read(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.notifications
     set read_at = coalesce(read_at, now())
   where id = p_id
     and (
       (audience = 'USER' and user_id = auth.uid())
       or (audience = 'ADMIN' and public.is_admin())
     );
end;
$$;

create or replace function public.mark_all_notifications_read(p_audience text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_audience = 'ADMIN' then
    if not public.is_admin() then
      raise exception 'Akses ditolak.' using errcode = '42501';
    end if;
    update public.notifications
       set read_at = coalesce(read_at, now())
     where audience = 'ADMIN'
       and read_at is null;
  else
    update public.notifications
       set read_at = coalesce(read_at, now())
     where audience = 'USER'
       and user_id = auth.uid()
       and read_at is null;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Publik: laporan milik pengguna saat ini (termasuk pending & ditolak)
-- Dipakai agar pengirim tetap bisa memantau status laporannya, tanpa
-- membocorkan kontak ke publik. Kontak & reporter_id tidak dikembalikan.
-- ---------------------------------------------------------------------------
create or replace function public.my_reports()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return '[]'::jsonb;
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'type', r.type,
        'name', r.name,
        'category', r.category,
        'location', r.location,
        'event_date', r.event_date,
        'description', r.description,
        'status', r.status,
        'rejection_reason', r.rejection_reason,
        'photo_path', r.photo_path,
        'reporter_name', r.reporter_name,
        'reporter_nim', r.reporter_nim,
        'reporter_faculty', r.reporter_faculty,
        'reported_at', r.reported_at,
        'verified_at', r.verified_at,
        'returned_at', r.returned_at,
        'claim_count', coalesce((
          select count(*)::integer from public.claims c where c.report_id = r.id
        ), 0),
        'latest_claim_status', (
          select c.status from public.claims c
          where c.report_id = r.id
          order by c.created_at desc
          limit 1
        ),
        'latest_claim_id', (
          select c.id from public.claims c
          where c.report_id = r.id
          order by c.created_at desc
          limit 1
        )
      ) order by r.reported_at desc
    )
    from public.reports r
    where r.reporter_id = v_uid
      and r.deleted_at is null
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak eksekusi fungsi
-- ---------------------------------------------------------------------------
grant execute on function public.is_admin() to anon, authenticated;

grant execute on function public.submit_report(jsonb) to anon, authenticated;
grant execute on function public.submit_claim(text, jsonb) to anon, authenticated;
grant execute on function public.submit_inquiry(text, jsonb) to anon, authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
grant execute on function public.mark_all_notifications_read(text) to authenticated;

revoke execute on function public.my_reports() from public, anon;
grant execute on function public.my_reports() to authenticated;

revoke execute on function public.report_admin_json(public.reports) from public, anon;
grant execute on function public.report_admin_json(public.reports) to authenticated;

revoke execute on function public.admin_set_status(text, text, text) from public, anon;
grant execute on function public.admin_set_status(text, text, text) to authenticated;

revoke execute on function public.admin_delete_report(text) from public, anon;
grant execute on function public.admin_delete_report(text) to authenticated;

revoke execute on function public.admin_list_reports() from public, anon;
grant execute on function public.admin_list_reports() to authenticated;

revoke execute on function public.admin_get_report(text) from public, anon;
grant execute on function public.admin_get_report(text) to authenticated;

revoke execute on function public.admin_reset_demo(jsonb) from public, anon;
grant execute on function public.admin_reset_demo(jsonb) to authenticated;

-- ===========================================================================
-- FILE: 20261216000400_triggers.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” 0004 â€” Trigger auth & proteksi role
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Setiap auth.users baru otomatis mendapat profil.
-- Role selalu USER; admin dipromosikan manual lewat SQL (lihat README).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, nim, phone, faculty)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      'Pengguna USU'
    ),
    nullif(new.raw_user_meta_data ->> 'nim', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'faculty', ''), 'Civitas USU')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Pengguna tidak boleh menaikkan role dirinya sendiri lewat update profil.
-- Admin dan service_role tetap boleh.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role then
    if not (public.is_admin() or auth.role() = 'service_role') then
      raise exception 'Role tidak dapat diubah sendiri.' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ===========================================================================
-- FILE: 20261216000500_storage.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” 0005 â€” Storage buckets & policies
-- ===========================================================================
-- report-photos  : foto barang, bisa diakses publik lewat signed URL.
-- claim-proofs   : bukti klaim, hanya admin.
-- inquiry-photos : foto info penemuan, hanya admin.
-- ===========================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('report-photos', 'report-photos', false, 2097152,
   array['image/jpeg', 'image/png', 'image/webp']),
  ('claim-proofs', 'claim-proofs', false, 2097152,
   array['image/jpeg', 'image/png', 'image/webp']),
  ('inquiry-photos', 'inquiry-photos', false, 2097152,
   array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- report-photos
-- ---------------------------------------------------------------------------
drop policy if exists "report_photos_read" on storage.objects;
create policy "report_photos_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'report-photos');

drop policy if exists "report_photos_insert" on storage.objects;
create policy "report_photos_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'report-photos');

drop policy if exists "report_photos_admin_delete" on storage.objects;
create policy "report_photos_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'report-photos' and public.is_admin());

-- ---------------------------------------------------------------------------
-- claim-proofs (hanya admin yang boleh membaca)
-- ---------------------------------------------------------------------------
drop policy if exists "claim_proofs_insert" on storage.objects;
create policy "claim_proofs_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'claim-proofs');

drop policy if exists "claim_proofs_admin_read" on storage.objects;
create policy "claim_proofs_admin_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'claim-proofs' and public.is_admin());

drop policy if exists "claim_proofs_admin_delete" on storage.objects;
create policy "claim_proofs_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'claim-proofs' and public.is_admin());

-- ---------------------------------------------------------------------------
-- inquiry-photos (hanya admin yang boleh membaca)
-- ---------------------------------------------------------------------------
drop policy if exists "inquiry_photos_insert" on storage.objects;
create policy "inquiry_photos_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'inquiry-photos');

drop policy if exists "inquiry_photos_admin_read" on storage.objects;
create policy "inquiry_photos_admin_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'inquiry-photos' and public.is_admin());

drop policy if exists "inquiry_photos_admin_delete" on storage.objects;
create policy "inquiry_photos_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'inquiry-photos' and public.is_admin());

-- ===========================================================================
-- FILE: 20261216000600_realtime.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” 0006 â€” Realtime
-- ===========================================================================
-- Tambahkan tabel ke publication `supabase_realtime` bila belum ada.
-- RLS tetap berlaku: publik hanya menerima notifikasi miliknya, admin
-- menerima perubahan laporan/klaim/info penemuan.
-- ===========================================================================

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'reports'
    ) then
      execute 'alter publication supabase_realtime add table public.reports';
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'claims'
    ) then
      execute 'alter publication supabase_realtime add table public.claims';
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'inquiries'
    ) then
      execute 'alter publication supabase_realtime add table public.inquiries';
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    ) then
      execute 'alter publication supabase_realtime add table public.notifications';
    end if;
  end if;
end;
$$;

-- ===========================================================================
-- FILE: seed.sql
-- ===========================================================================
-- ===========================================================================
-- Campus Lost and Found USU â€” Seed data demo
-- ===========================================================================
-- 12 laporan awal, 2 klaim, 2 info penemuan, dan 3 notifikasi admin.
-- Aman dijalankan berulang (ON CONFLICT DO NOTHING).
-- ===========================================================================

insert into public.reports (
  id, type, name, category, location, event_date, description, status,
  rejection_reason, reporter_name, reporter_nim, reporter_faculty,
  contact_phone, contact_email, reported_at, verified_at, returned_at
) values
(
  'CLF-2026-0012', 'ditemukan', 'Dompet Kulit Hitam', 'Dompet & Tas',
  'Perpustakaan USU', '2026-11-28',
  'Ditemukan dompet kulit hitam berisi KTM, kartu ATM BCA, dan uang tunai sekitar Rp150.000 di meja lantai 2 perpustakaan dekat rak ekonomi. Ada gantungan kunci kecil berbentuk kucing. Saat ini disimpan oleh petugas perpustakaan.',
  'DALAM_PROSES_KLAIM', null,
  'Rani Siregar', '220901077', 'FISIP',
  '081263774512', 'rani.siregar@students.usu.ac.id',
  '2026-11-28T09:20:00+07:00', '2026-11-28T14:05:00+07:00', null
),
(
  'CLF-2026-0011', 'ditemukan', 'iPhone 13 Biru', 'Elektronik',
  'Kantin Fakultas Teknik', '2026-11-30',
  'Ditemukan iPhone 13 warna biru dengan case transparan di meja kantin Fakultas Teknik. Layar terkunci, kondisi fisik baik. Saat ini disimpan oleh petugas kantin untuk diserahkan kepada pemilik yang dapat membuktikan kepemilikan.',
  'TERVERIFIKASI', null,
  'Bagas Pratama', '210401122', 'Fakultas Teknik',
  '081377889900', 'bagas.pratama@students.usu.ac.id',
  '2026-11-30T12:40:00+07:00', '2026-11-30T15:20:00+07:00', null
),
(
  'CLF-2026-0010', 'ditemukan', 'Kunci Motor Honda', 'Kunci',
  'Parkiran Kampus', '2026-11-27',
  'Kunci motor Honda dengan gantungan kunci berbentuk huruf "R" ditemukan di area parkiran dekat Gelanggang Mahasiswa. Sudah diserahkan kepada pemilik setelah verifikasi ciri-ciri.',
  'BARANG_DIKEMBALIKAN', null,
  'Dimas Sitorus', '200311044', 'Fakultas Teknik',
  '082166770011', 'dimas.sitorus@students.usu.ac.id',
  '2026-11-27T17:10:00+07:00', '2026-11-27T18:00:00+07:00', '2026-11-28T10:30:00+07:00'
),
(
  'CLF-2026-0009', 'hilang', 'Laptop Asus ROG', 'Elektronik',
  'Fasilkom-TI', '2026-11-29',
  'Laptop Asus ROG Zephyrus berwarna abu-abu gelap dengan stiker "Himpunan" di bagian punggung layar. Terakhir digunakan di Lab Jaringan lantai 3. Mohon bantuan jika menemukan.',
  'MENUNGGU_VERIFIKASI', null,
  'Fahri Lubis', '231401077', 'Fasilkom-TI',
  '081955443322', 'fahri.lubis@students.usu.ac.id',
  '2026-11-29T20:15:00+07:00', null, null
),
(
  'CLF-2026-0008', 'ditemukan', 'KTM atas nama Rizky', 'Dokumen',
  'Auditorium USU', '2026-11-26',
  'Kartu Tanda Mahasiswa atas nama Rizky Ananda ditemukan di kursi auditorium setelah acara seminar. Kartu dalam kondisi baik dan saat ini disimpan di sekretariat acara.',
  'TERVERIFIKASI', null,
  'Siti Maharani', '220901033', 'FISIP',
  '081234567890', 'siti.maharani@students.usu.ac.id',
  '2026-11-26T11:05:00+07:00', '2026-11-26T13:45:00+07:00', null
),
(
  'CLF-2026-0007', 'hilang', 'Tumbler Corkcicle Hijau', 'Lainnya',
  'Perpustakaan USU', '2026-11-24',
  'Tumbler Corkcicle warna hijau sage dengan stiker nama "Nabila" di bagian bawah. Tertinggal di meja baca lantai 3. Alhamdulillah sudah ditemukan dan dikembalikan oleh petugas perpustakaan.',
  'BARANG_DIKEMBALIKAN', null,
  'Nabila Azzahra', '221201055', 'Fakultas Kedokteran',
  '081122334455', 'nabila.azzahra@students.usu.ac.id',
  '2026-11-24T10:00:00+07:00', '2026-11-24T12:20:00+07:00', '2026-11-25T09:10:00+07:00'
),
(
  'CLF-2026-0006', 'hilang', 'Headphone Sony WH-1000XM4', 'Elektronik',
  'Fakultas Kedokteran', '2026-11-25',
  'Headphone Sony WH-1000XM4 warna hitam dengan case abu-abu. Terakhir dipakai di ruang tunggu gedung pendidikan Fakultas Kedokteran. Ada nama "J. Simbolon" kecil di bagian dalam headband.',
  'TERVERIFIKASI', null,
  'Joshua Simbolon', '210101099', 'Fakultas Kedokteran',
  '081366554433', 'joshua.simbolon@students.usu.ac.id',
  '2026-11-25T16:30:00+07:00', '2026-11-25T18:10:00+07:00', null
),
(
  'CLF-2026-0005', 'ditemukan', 'Jaket Himpunan Teknik', 'Pakaian',
  'Lapangan Rektorat', '2026-11-23',
  'Jaket himpunan berwarna navy dengan bordir nama angkatan di lengan kiri. Ditemukan di tribun lapangan setelah kegiatan olahraga. Ukuran L, kondisi bersih.',
  'TERVERIFIKASI', null,
  'Muhammad Arif', '220501022', 'Fakultas Teknik',
  '081299887766', 'muhammad.arif@students.usu.ac.id',
  '2026-11-23T19:45:00+07:00', '2026-11-24T08:30:00+07:00', null
),
(
  'CLF-2026-0004', 'hilang', 'Tas Ransel Eiger', 'Dompet & Tas',
  'Halte Bus Kampus', '2026-11-22',
  'Tas ransel Eiger warna hitam tertinggal di halte bus kampus. Laporan ditolak karena deskripsi barang terlalu umum dan tidak ada ciri khusus yang dapat diverifikasi.',
  'DITOLAK',
  'Deskripsi barang terlalu umum dan tidak menyertakan ciri khusus. Silakan buat laporan baru dengan detail yang lebih lengkap.',
  'Anonim', 'â€”', 'â€”',
  '081200000000', 'anonim@students.usu.ac.id',
  '2026-11-22T07:50:00+07:00', null, null
),
(
  'CLF-2026-0003', 'ditemukan', 'Kacamata Minus', 'Aksesori',
  'Fakultas FISIP', '2026-11-21',
  'Kacamata minus dengan frame bulat tipis warna emas, ditemukan di ruang baca FISIP lantai 2. Ada kain microfiber di dalam case berwarna cokelat.',
  'TERVERIFIKASI', null,
  'Putri Lestari', '210902044', 'FISIP',
  '081355667788', 'putri.lestari@students.usu.ac.id',
  '2026-11-21T13:25:00+07:00', '2026-11-21T15:00:00+07:00', null
),
(
  'CLF-2026-0002', 'hilang', 'Kalkulator Casio FX-991', 'Elektronik',
  'Fasilkom-TI', '2026-11-30',
  'Kalkulator Casio FX-991EX warna hitam dengan nama "Tegar" tertulis di bagian belakang menggunakan spidol. Tertinggal di ruang C302 setelah kelas kalkulus.',
  'MENUNGGU_VERIFIKASI', null,
  'Tegar Pangestu', '231402011', 'Fasilkom-TI',
  '082188776655', 'tegar.pangestu@students.usu.ac.id',
  '2026-11-30T21:10:00+07:00', null, null
),
(
  'CLF-2026-0001', 'ditemukan', 'Dompet BCA Cokelat', 'Dompet & Tas',
  'Kantin Pusat', '2026-11-19',
  'Dompet BCA warna cokelat berisi kartu mahasiswa dan kartu debit. Ditemukan di bangku kantin pusat dan sudah diserahkan kepada pemilik setelah mencocokkan identitas.',
  'BARANG_DIKEMBALIKAN', null,
  'Hana Siregar', '221301066', 'Fakultas Ekonomi',
  '081266778899', 'hana.siregar@students.usu.ac.id',
  '2026-11-19T12:00:00+07:00', '2026-11-19T13:15:00+07:00', '2026-11-20T11:00:00+07:00'
)
on conflict (id) do nothing;

insert into public.claims (
  id, report_id, name, nim, phone, proof, status, created_at
) values
(
  'CLM-0091', 'CLF-2026-0012', 'Aulia Rahmadani', '221402045', '081263774512',
  'Dompet memiliki gantungan kunci kucing dan di dalamnya terdapat KTM atas nama saya.',
  'MENUNGGU_VERIFIKASI', '2026-11-29T08:12:00+07:00'
),
(
  'CLM-0088', 'CLF-2026-0010', 'Rizky Ananda', '221401088', '085277665544',
  'Gantungan kunci huruf R dan ada stiker kecil di kunci cadangan.',
  'DISETUJUI', '2026-11-27T19:30:00+07:00'
)
on conflict (id) do nothing;

insert into public.inquiries (
  id, report_id, name, nim, phone, note, created_at
) values
(
  'FIN-0001', 'CLF-2026-0006', 'Rizky Ananda', '221401088', '085277665544',
  'Saya menemukan headphone hitam dengan case abu-abu di ruang tunggu FK. Ada nama J. Simbolon di bagian dalam headband.',
  '2026-11-26T09:15:00+07:00'
),
(
  'FIN-0002', 'CLF-2026-0009', 'Petugas Lab Jaringan', null, '081377001122',
  'Ada laptop Asus ROG tertinggal di Lab Jaringan lantai 3. Silakan hubungi admin untuk verifikasi.',
  '2026-11-30T08:05:00+07:00'
)
on conflict (id) do nothing;

insert into public.notifications (
  id, audience, title, message, tone, link, read_at, created_at
) values
(
  '00000000-0000-4000-8000-000000000001', 'ADMIN',
  '2 laporan menunggu verifikasi',
  'Tinjau laporan baru agar dapat tayang di pencarian publik.',
  'warning', '/admin', null, '2026-12-01T09:10:00+07:00'
),
(
  '00000000-0000-4000-8000-000000000002', 'ADMIN',
  'Klaim baru diajukan',
  'Aulia Rahmadani mengajukan klaim untuk "Dompet Kulit Hitam".',
  'info', '/admin', null, '2026-11-29T08:12:00+07:00'
),
(
  '00000000-0000-4000-8000-000000000003', 'ADMIN',
  'Laporan baru masuk',
  'Kalkulator Casio FX-991 menunggu pemeriksaan admin.',
  'info', '/admin', '2026-11-30T10:22:00+07:00', '2026-11-30T10:22:00+07:00'
)
on conflict (id) do nothing;
