# Supabase Backend — Campus Lost and Found USU

Folder ini berisi seluruh backend: skema PostgreSQL, RLS, RPC, trigger, storage,
realtime, dan seed data demo. Tidak ada server Express terpisah; frontend
memanggil Supabase langsung dengan anon key.

---

## 1. Isi folder

```
supabase/
├─ config.toml                  # Konfigurasi Supabase lokal/CLI
├─ setup.sql                    # Gabungan semua migrasi + seed (untuk SQL Editor)
├─ seed.sql                     # 12 laporan, 2 klaim, 2 info penemuan
├─ README.md
└─ migrations/
   ├─ 20261216000100_init_schema.sql
   ├─ 20261216000200_rls_and_views.sql
   ├─ 20261216000300_functions.sql
   ├─ 20261216000400_triggers.sql
   ├─ 20261216000500_storage.sql
   └─ 20261216000600_realtime.sql
```

---

## 2. Cara memasang (proyek Supabase cloud)

1. Buat proyek di [supabase.com](https://supabase.com).
2. Buka **SQL Editor → New query**.
3. Salin seluruh isi **`setup.sql`**, lalu klik **Run**.
   Script ini membuat tabel, enum, RLS, view publik, RPC, trigger, bucket
   storage, dan seed 12 laporan.
4. Buka **Authentication → Providers → Email** dan aktifkan
   **Anonymous Sign-Ins** (dipakai pengunjung untuk mengirim laporan).
5. Buat akun admin di **Authentication → Users → Add user**
   (mis. `admin@usu.ac.id`). Jika email confirmation aktif, konfirmasi dulu.
6. Promosikan akun tersebut menjadi admin lewat SQL Editor:

```sql
update public.profiles
set role = 'ADMIN'
where id = (select id from auth.users where email = 'admin@usu.ac.id');
```

7. Salin **Project URL** dan **anon public key** dari
   **Project Settings → API** ke `frontend/.env`:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

8. Jalankan frontend:

```bash
cd frontend
npm install
npm run dev
```

> Jangan pernah menaruh **service_role key** di frontend atau repository.
> Frontend hanya memakai anon key; semua operasi sensitif lewat RPC/RLS.

---

## 3. Cara memasang (Supabase CLI lokal)

Prasyarat: Docker + Supabase CLI.

```bash
supabase start
supabase db reset        # menjalankan migrations + seed
```

Untuk proyek cloud:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

`config.toml` sudah mengaktifkan anonymous sign-in dan email confirmation
dimatikan untuk pengembangan lokal.

---

## 4. Model keamanan

| Objek | Akses publik | Akses admin | Catatan |
| --- | --- | --- | --- |
| `public.public_reports` (view) | SELECT | SELECT | Tanpa `contact_phone`/`contact_email`/`reporter_id` |
| `public.reports` | Tidak ada | SELECT | Kontak hanya untuk admin |
| `public.claims` | Tidak ada | SELECT | Data pemohon klaim hanya admin |
| `public.inquiries` | Tidak ada | SELECT | Info penemuan hanya admin |
| `public.notifications` | Hanya milik sendiri | Audiens `ADMIN` | Dipisah per audiens |
| `public.audit_logs` | Tidak ada | SELECT | Audit aksi admin |
| `public.profiles` | Profil sendiri | Semua | Role tidak bisa dinaikkan sendiri |

- **Semua penulisan** laporan/klaim/info penemuan lewat RPC `security definer`
  (`submit_report`, `submit_claim`, `submit_inquiry`).
- **Semua perubahan status** lewat `admin_set_status`; transisi tidak valid
  ditolak.
- **Hapus laporan** adalah soft delete (`deleted_at`), bukan hapus permanen.
- **Storage**:
  - `report-photos` — privat, dibaca lewat signed URL (1 jam).
  - `claim-proofs` — privat, hanya admin.
  - `inquiry-photos` — privat, hanya admin.
  - Maksimal 2 MB; JPG/PNG/WEBP.

### RPC utama

| Fungsi | Pemanggil | Kegunaan |
| --- | --- | --- |
| `submit_report(p_payload jsonb)` | anon/authenticated | Kirim laporan baru (status pending) |
| `submit_claim(p_report_id, p_payload)` | anon/authenticated | Ajukan klaim barang ditemukan |
| `submit_inquiry(p_report_id, p_payload)` | anon/authenticated | Kirim info penemuan |
| `my_reports()` | authenticated | Laporan milik sesi ini, termasuk pending/ditolak (tanpa kontak) |
| `admin_list_reports()` | admin | Semua laporan + kontak + klaim |
| `admin_get_report(p_report_id)` | admin | Detail satu laporan |
| `admin_set_status(p_report_id, p_status, p_reason)` | admin | Verifikasi/tolak/kembalikan |
| `admin_delete_report(p_report_id)` | admin | Soft delete |
| `admin_reset_demo(p_reports jsonb)` | admin | Reset 12 laporan demo |
| `mark_notification_read(p_id)` | authenticated | Tandai satu notifikasi |
| `mark_all_notifications_read(p_audience)` | authenticated | Tandai semua |

---

## 5. Alur status

```
MENUNGGU_VERIFIKASI ──► TERVERIFIKASI ──► DALAM_PROSES_KLAIM ──► BARANG_DIKEMBALIKAN
        │                    │                    │
        └────► DITOLAK ◄─────┴────────────────────┘
                 │
                 └────► MENUNGGU_VERIFIKASI (tinjau ulang)
```

- Laporan baru selalu `MENUNGGU_VERIFIKASI`.
- Hanya `TERVERIFIKASI`, `DALAM_PROSES_KLAIM`, dan `BARANG_DIKEMBALIKAN` yang
  muncul di `public_reports`.
- Saat status menjadi `BARANG_DIKEMBALIKAN`, semua klaim otomatis `DISETUJUI`.

---

## 6. Troubleshooting

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| `permission denied for table reports` | Frontend masih SELECT langsung | Gunakan `public_reports`/RPC (sudah dilakukan di `api.js`) |
| Laporan tidak muncul di publik | Status masih pending/ditolak | Verifikasi lewat dashboard admin |
| Upload foto gagal | Anonymous sign-in mati / bucket belum ada | Aktifkan Anonymous Sign-Ins, jalankan ulang `setup.sql` |
| Login admin selalu gagal | Role belum `ADMIN` | Jalankan `update profiles set role='ADMIN' ...` |
| `new row violates row-level security` | Menulis langsung ke tabel | Gunakan RPC yang tersedia |
| Notifikasi tidak realtime | Tabel belum masuk publication | Jalankan migrasi `0006_realtime.sql` |

---

## 7. Reset data demo

Dari dashboard admin, tombol **Reset data demo** memanggil
`admin_reset_demo(mockReports)`; data lama dihapus dan 12 laporan awal dimuat
ulang. Dari SQL Editor:

```sql
select public.admin_reset_demo(null);
```

Atau jalankan ulang `seed.sql` (idempotent, `on conflict do nothing`).
