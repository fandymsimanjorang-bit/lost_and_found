-- ===========================================================================
-- Campus Lost and Found USU — 0002 — View publik, RLS, dan hak akses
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
-- Tidak ada policy insert/update/delete → penulisan hanya lewat RPC.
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
