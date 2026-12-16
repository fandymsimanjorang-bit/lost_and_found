-- ===========================================================================
-- Campus Lost and Found USU — 0005 — Storage buckets & policies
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
