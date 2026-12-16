-- ===========================================================================
-- Campus Lost and Found USU — Seed data demo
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
  'Anonim', '—', '—',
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
