# Campus Lost and Found — USU

Platform pelaporan dan pengembalian barang hilang/ditemukan untuk civitas Universitas Sumatera Utara.

**Status: Stage 2 — Backend Supabase + integrasi frontend.**
Frontend React tetap bisa berjalan tanpa backend (mode demo `localStorage`), tetapi jika `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` diisi, data laporan, klaim, info penemuan, notifikasi, dan autentikasi admin memakai Supabase (PostgreSQL + Auth + Storage + Realtime + RPC).

> Panduan backend lengkap ada di [`supabase/README.md`](./supabase/README.md).
> Pembagian tugas dan rencana lanjutan ada di [`TASKS.md`](./TASKS.md).

---

## 1. Teknologi

| Bagian | Teknologi |
| --- | --- |
| UI | React 18 + Vite 6 |
| Routing | React Router 6 |
| Ikon | lucide-react |
| Styling | CSS murni (design system sendiri, tanpa Tailwind) |
| State | React Context; `localStorage` sebagai fallback demo |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime, RPC) |
| Keamanan data | RLS, view publik tanpa kontak, RPC `security definer`, soft delete, audit log |
| Font | Plus Jakarta Sans |

Tidak ada server Express terpisah. Frontend memanggil Supabase langsung dengan **anon key**; operasi sensitif dibatasi RLS dan RPC.

---

## 2. Halaman

| Route | Halaman | Keterangan |
| --- | --- | --- |
| `/` | Landing Page | Hero, pencarian cepat, statistik, barang terbaru, alur kerja, kategori, CTA. |
| `/barang` | Daftar Barang | Pencarian, filter tipe/kategori/lokasi/status, urutan, grid kartu, pagination "muat lebih banyak". |
| `/barang/:id` | Detail Barang | Foto/ilustrasi, deskripsi, info pelapor, status, tombol klaim / info penemuan, barang terkait. |
| `/lapor` | Form Laporan | Pilih tipe hilang/ditemukan, detail barang, unggah foto (opsional), data pelapor, validasi, halaman sukses. |
| `/tentang` | Tentang | Penjelasan platform, alur, aturan, dan komitmen privasi. |
| `/masuk` | Login Pengguna | Portal akun pengguna (mode demo lokal) untuk menyimpan data pelapor. |
| `/daftar` | Daftar Pengguna | Registrasi akun pengguna (mode demo lokal). |
| `/admin/login` | Login Admin | Login admin via Supabase Auth (atau kredensial demo jika env kosong). |
| `/admin` | Dashboard Admin | Statistik, tabel laporan, filter status, verifikasi/tolak/hapus/tandai kembali, detail + klaim, chart kategori, antrean verifikasi, aktivitas. |
| `*` | 404 | Halaman tidak ditemukan. |

Halaman publik dibungkus `Layout` (navbar + footer + toast). Halaman admin memakai layout sendiri tanpa navbar publik. Route admin dilindungi `ProtectedRoute` dan menunggu pemeriksaan sesi Supabase.

---

## 3. Fitur

### Publik
- **Lapor barang hilang / ditemukan** dengan validasi frontend (nama, kategori, lokasi, tanggal, deskripsi minimal, NIM, nomor WhatsApp, email kampus).
- **Upload foto** (opsional) — dikompres di browser, diunggah ke bucket privat `report-photos`, lalu ditampilkan lewat signed URL.
- **Pencarian** nama/deskripsi/lokasi dan **filter** tipe, kategori, lokasi, status, serta pengurutan.
- **Detail barang** lengkap dengan status dan ringkasan klaim.
- **Ajukan klaim** (khusus barang ditemukan berstatus Terverifikasi): nama, NIM, WhatsApp, bukti kepemilikan. Status otomatis berubah menjadi *Dalam Proses Klaim*.
- **Saya Menemukan Barang Ini** (khusus laporan barang hilang): pengguna mengirim nama, NIM, WhatsApp, dan lokasi penemuan. Data masuk ke admin, bukan ditampilkan ke publik.
- **Kontak sepenuhnya privat**: nomor telepon/email pelapor **tidak pernah** dirender di halaman publik. View `public_reports` tidak memiliki kolom kontak. Admin yang mencocokkan data lalu menghubungkan kedua pihak.
- **Notifikasi pengguna** in-app (lonceng di navbar) untuk perubahan status laporan dan klaim.
- **Salin tautan** laporan, breadcrumb, dan tampilan responsif desktop/mobile.

### Admin
- **Login admin** memakai Supabase Auth email/password; role `ADMIN` dibaca dari tabel `profiles` (bukan `user_metadata`).
- **Statistik**: total laporan, menunggu verifikasi, dalam proses klaim, barang dikembalikan.
- **Tabel laporan** dengan pencarian, filter tipe, dan tab status (Semua, Menunggu Verifikasi, Terverifikasi, Dalam Proses Klaim, Barang Dikembalikan, Ditolak).
- **Aksi**: lihat detail, verifikasi, tolak (dengan alasan), hapus, tandai barang dikembalikan.
- Saat barang ditandai dikembalikan, seluruh klaim pada laporan otomatis berstatus **Disetujui**.
- **Laporan selesai tidak dihapus otomatis.** Laporan tetap tersimpan sebagai arsip dengan status *Barang Dikembalikan*. Hapus manual (soft delete) hanya untuk laporan spam/duplikat/tidak valid.
- **Modal detail** berisi data pelapor, kontak (khusus admin, untuk verifikasi), daftar klaim, dan info penemuan dari pengguna. Admin bisa menghubungi pelapor/penemu lewat tombol WhatsApp atau Gmail.
- **Notifikasi admin terpisah** (lonceng di header dashboard): laporan baru masuk, klaim baru, dan info penemuan. Tidak tercampur dengan notifikasi pengguna.
- **Mode admin** ditandai jelas: saat login, situs publik menampilkan strip "Mode Admin aktif" dengan tautan ke dashboard.
- **Chart distribusi kategori**, **antrean verifikasi**, dan **aktivitas terbaru**.
- **Reset data demo** untuk mengembalikan 12 laporan awal (juga mereset data di Supabase).
- Tampilan mobile berubah menjadi daftar kartu (bukan tabel).

### Status laporan
1. `MENUNGGU_VERIFIKASI` — Menunggu Verifikasi
2. `TERVERIFIKASI` — Terverifikasi (tampil di publik)
3. `DALAM_PROSES_KLAIM` — Dalam Proses Klaim
4. `BARANG_DIKEMBALIKAN` — Barang Dikembalikan
5. `DITOLAK` — Ditolak

Laporan baru selalu masuk sebagai *Menunggu Verifikasi*. Laporan berstatus Menunggu Verifikasi dan Ditolak tidak muncul di daftar publik, tetapi tetap terlihat oleh admin.

---

## 4. Alur Aplikasi

### Pelapor
1. Buka `/lapor`, pilih **Barang Hilang** atau **Barang Ditemukan**.
2. Isi detail barang, lokasi, tanggal, deskripsi, dan foto (opsional).
3. Isi data pelapor (nama, NIM, WhatsApp, email kampus).
4. Kirim → laporan tersimpan dengan status **Menunggu Verifikasi** dan mendapat ID `CLF-YYYY-XXXX`.
5. Halaman sukses menampilkan ID laporan. Laporan yang belum terverifikasi tetap bisa dibuka oleh pengirimnya selama sesi perangkatnya masih aktif (RPC `my_reports()`), tetapi tidak muncul di pencarian publik.

### Pencari barang
1. Buka `/barang`, cari/filter barang.
2. Buka detail → baca deskripsi dan status.
3. Jika barang ditemukan dan terverifikasi: **Ajukan Klaim**.
   Jika kamu menemukan barang orang lain: **Saya Menemukan Barang Ini** (datanya masuk ke admin).
4. Jika laporan berstatus Dalam Proses Klaim, pantau notifikasi sampai admin menandai barang dikembalikan.

### Admin
1. Login di `/admin/login` dengan akun Supabase yang sudah ber-role `ADMIN`.
2. Buka tab **Menunggu Verifikasi**, tinjau detail dan kontak pelapor.
3. **Verifikasi** → laporan tampil di publik dan notifikasi dibuat.
   **Tolak** → isi alasan; laporan tidak tampil di publik.
4. Setelah klaim masuk, admin mencocokkan bukti, lalu menandai **Barang Dikembalikan**.
5. Laporan selesai tetap menjadi arsip. Admin hanya menghapus manual jika laporan terbukti spam, duplikat, atau tidak valid.

---

## 5. Struktur Folder

```
lost_and_found/
├─ README.md
├─ TASKS.md
├─ supabase/
│  ├─ README.md                 # Panduan backend
│  ├─ config.toml
│  ├─ setup.sql                 # Semua migrasi + seed untuk SQL Editor
│  ├─ seed.sql
│  └─ migrations/
│     ├─ 20261216000100_init_schema.sql
│     ├─ 20261216000200_rls_and_views.sql
│     ├─ 20261216000300_functions.sql
│     ├─ 20261216000400_triggers.sql
│     ├─ 20261216000500_storage.sql
│     └─ 20261216000600_realtime.sql
└─ frontend/
   ├─ index.html
   ├─ package.json
   ├─ vite.config.js
   ├─ .env.example
   └─ src/
      ├─ main.jsx                 # Entry: provider + import semua CSS
      ├─ App.jsx                  # Definisi route
      ├─ lib/
      │  ├─ supabaseClient.js     # Klien Supabase (null jika env kosong)
      │  └─ api.js                # Semua query/RPC/storage/notifikasi
      ├─ components/
      │  ├─ Layout.jsx            # Navbar + footer + outlet
      │  ├─ Navbar.jsx            # Navigasi publik + notifikasi
      │  ├─ Footer.jsx
      │  ├─ Logo.jsx
      │  ├─ ItemCard.jsx          # Kartu barang
      │  ├─ ItemPhoto.jsx         # Foto / ilustrasi kategori
      │  ├─ Badges.jsx            # Badge status & tipe
      │  ├─ NotificationBell.jsx  # Dropdown notifikasi
      │  ├─ Modal.jsx             # Modal reusable (ESC, backdrop)
      │  ├─ ToastStack.jsx        # Toast global
      │  ├─ EmptyState.jsx
      │  └─ ProtectedRoute.jsx    # Guard route admin + tunggu sesi
      ├─ context/
      │  └─ AppContext.jsx        # State laporan, klaim, auth, notifikasi, toast
      ├─ data/
      │  └─ mockData.js           # Kategori, lokasi, status, 12 laporan dummy
      ├─ pages/
      │  ├─ LandingPage.jsx
      │  ├─ ItemsPage.jsx
      │  ├─ ItemDetailPage.jsx
      │  ├─ ReportPage.jsx
      │  ├─ AboutPage.jsx
      │  ├─ UserLoginPage.jsx
      │  ├─ UserRegisterPage.jsx
      │  ├─ AdminLoginPage.jsx
      │  ├─ AdminDashboardPage.jsx
      │  └─ NotFoundPage.jsx
      ├─ styles/
      │  ├─ theme.css             # Token warna, tipografi, tombol, form, modal, toast
      │  ├─ layout.css            # Navbar, footer, kartu, foto barang
      │  ├─ pages.css             # Gaya halaman publik
      │  └─ admin.css             # Login & dashboard admin
      └─ utils/
         └─ helpers.js            # Format tanggal, status, validasi, dsb.
```

---

## 6. Cara Menjalankan

Prasyarat: **Node.js 18+** dan npm.

### Mode demo (tanpa Supabase)
```bash
cd frontend
npm install
npm run dev
```
Buka `http://localhost:5173`. Data disimpan di `localStorage`; login admin demo:
- Email: `admin@usu.ac.id`
- Password: `admin123`

### Mode Supabase
1. Pasang backend: ikuti [`supabase/README.md`](./supabase/README.md) (jalankan `setup.sql`, buat akun admin, aktifkan Anonymous Sign-Ins).
2. Salin `frontend/.env.example` menjadi `frontend/.env`, isi:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
3. Jalankan:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Build produksi:
```bash
npm run build
npm run preview
```

Jika `npm install` memunculkan peringatan postinstall esbuild, jalankan `npm rebuild esbuild`.

### Akun admin Supabase
Buat user di **Authentication → Users**, lalu jalankan di SQL Editor:
```sql
update public.profiles
set role = 'ADMIN'
where id = (select id from auth.users where email = 'admin@usu.ac.id');
```

---

## 7. Peran: Pengguna vs Admin

| | Pengguna (publik) | Admin |
| --- | --- | --- |
| Akses | `/`, `/barang`, `/lapor`, `/tentang` | `/admin/login` → `/admin` |
| Identitas | Anonymous Auth Supabase (tanpa akun) | Supabase Auth + role `ADMIN` |
| Melihat kontak pelapor | Tidak pernah | Ya, di modal detail (untuk verifikasi) |
| Menghubungi pihak lain | Lewat klaim / info penemuan | Menghubungkan kedua pihak setelah verifikasi |
| Notifikasi | Lonceng "Notifikasi pengguna" | Lonceng "Notifikasi admin" |
| Mengubah status | Tidak | Ya |

Saat admin login dan membuka situs publik, muncul strip **"Mode Admin aktif"** agar tidak tertukar dengan tampilan pengguna.

---

## 8. Catatan Keamanan & Privasi

Yang sudah diterapkan:
- Nomor telepon/email pelapor **tidak pernah** dikirim ke publik; view `public_reports` tidak memiliki kolom kontak.
- RLS: publik tidak bisa `SELECT` tabel `reports`, `claims`, `inquiries`, atau `audit_logs` secara langsung.
- Semua penulisan lewat RPC `security definer` yang memvalidasi input dan status.
- Role admin disimpan di `profiles`, bukan `user_metadata`; trigger mencegah pengguna menaikkan role sendiri.
- Foto barang di bucket privat dan ditampilkan lewat signed URL; bukti klaim/info penemuan hanya bisa dibaca admin.
- Soft delete (`deleted_at`) + audit log untuk aksi admin.
- Notifikasi pengguna dan admin dipisah per audiens.
- Validasi form di sisi klien; validasi utama tetap di RPC/database.

Yang masih bisa ditingkatkan:
- Rate limiting di level edge function / Cloudflare.
- Captcha pada form laporan publik.
- Migrasi akun pengguna dari `localStorage` ke Supabase Auth penuh.
- Penghapusan objek storage saat laporan di-soft-delete.
- Pengujian otomatis (SQL test + Playwright) dan CI.

---

## 9. Roadmap

| Tahap | Fokus |
| --- | --- |
| **Stage 1 (selesai)** | Mockup frontend, data dummy, alur lengkap, dashboard admin. |
| **Stage 2 (selesai sebagian besar)** | Supabase: skema, RLS, RPC, storage, realtime, integrasi frontend, auth admin. |
| Stage 3 | QA end-to-end, rate limiting, captcha, notifikasi email/WhatsApp, hardening. |
| Stage 4 | Deploy frontend (Vercel/Netlify) + Supabase production, monitoring, dokumentasi akhir. |

---

## 10. Deploy (Vercel / Netlify)

Repo sudah menyertakan konfigurasi SPA (`frontend/vercel.json` dan `netlify.toml`) supaya rute React Router seperti `/barang/CLF-2026-0001` tetap terbuka saat di-refresh, tidak 404.

Nilai environment yang dibutuhkan sama dengan `frontend/.env`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (anon/publishable key — aman dipakai di frontend)

### Vercel

1. **Add New → Project**, import repo GitHub ini.
2. **Root Directory**: `frontend` (repo root tidak punya `package.json`).
3. Framework terdeteksi **Vite**; build `npm run build`, output `dist`.
4. **Environment Variables**: tambahkan dua variabel di atas.
5. **Deploy**, lalu tes `/`, `/barang`, `/lapor`, `/admin/login`, dan refresh di halaman detail.

### Netlify

1. **Add new site → Import an existing project**, pilih repo ini.
2. Biarkan base directory mengikuti `netlify.toml` (sudah diarahkan ke `frontend`).
3. **Site configuration → Environment variables**: tambahkan dua variabel di atas.
4. **Deploy**, lalu tes rute yang sama.

Catatan: `.env` tidak ikut ter-commit. Setelah mengubah environment variable di dashboard, lakukan **redeploy** karena Vite menanam nilainya saat build.

---

Dibuat untuk kebutuhan prototipe tugas — Campus Lost and Found USU.
