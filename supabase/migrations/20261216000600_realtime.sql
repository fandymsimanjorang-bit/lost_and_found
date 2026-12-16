-- ===========================================================================
-- Campus Lost and Found USU — 0006 — Realtime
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
