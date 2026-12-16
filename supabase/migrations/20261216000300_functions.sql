-- ===========================================================================
-- Campus Lost and Found USU — 0003 — RPC (security definer)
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
  if v_reporter_nim = '—' then
    v_reporter_nim := null;
  end if;
  if v_contact_email = '—' then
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
      'Laporan "' || v_name || '" akan ditinjau admin dalam 1×24 jam.',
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
  if v_nim = '—' then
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
  if v_nim = '—' then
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
