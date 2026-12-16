-- ===========================================================================
-- Campus Lost and Found USU — 0004 — Trigger auth & proteksi role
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
