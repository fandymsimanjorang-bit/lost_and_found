# Campus Lost and Found — USU

Platform pelaporan dan pengembalian barang hilang/ditemukan untuk civitas Universitas Sumatera Utara.

**Status: Stage 1 — Frontend Mockup / Prototype.**
Seluruh data masih berupa data dummy dan disimpan di `localStorage` browser. Belum ada backend, database, maupun autentikasi produksi. Tujuannya agar alur dan tampilan aplikasi bisa dipresentasikan lebih dulu sebelum masuk ke tahap API + PostgreSQL.

> Pembagian tugas dan rencana tahap berikutnya ada di [`TASKS.md`](./TASKS.md).
> Skrip presentasi (Bimo, Natan, Alfandi) ada di [`PRESENTASI.md`](./PRESENTASI.md).

---

## 1. Teknologi

| Bagian | Teknologi |
| --- | --- |
| UI | React 18 + Vite 6 |
| Routing | React Router 6 |
| Ikon | lucide-react |
| Styling | CSS murni (design system sendiri, tanpa Tailwind) |
| State | React Context + `localStorage` |
| Font | Plus Jakarta Sans |

Alasan memakai CSS murni: build lebih sederhana, tidak perlu konfigurasi tambahan, dan tetap mudah dipindahkan ke Tailwind/komponen lain di tahap berikutnya.

---

## 2. Halaman

| Route | Halaman | Keterangan |
| --- | --- | --- |
| `/` | Landing Page | Hero, pencarian cepat, statistik, barang terbaru, alur kerja, kategori, CTA. |
| `/barang` | Daftar Barang | Pencarian, filter tipe/kategori/lokasi/status, urutan, grid kartu, pagination "muat lebih banyak". |
| `/barang/:id` | Detail Barang | Foto/ilustrasi, deskripsi, info pelapor, status, tombol klaim / info penemuan, barang terkait. |
| `/lapor` | Form Laporan | Pilih tipe hilang/ditemukan, detail barang, unggah foto (opsional), data pelapor, validasi, halaman sukses. |
| `/tentang` | Tentang | Penjelasan platform, alur, aturan, dan komitmen privasi. |
| `/admin/login` | Login Admin | Form login demo + tombol isi otomatis kredensial. |
| `/admin` | Dashboard Admin | Statistik, tabel laporan, filter status, verifikasi/tolak/hapus/tandai kembali, detail + klaim, chart kategori, antrean verifikasi, aktivitas. |
| `*` | 404 | Halaman tidak ditemukan. |

Halaman publik dibungkus `Layout` (navbar + footer + toast). Halaman admin memakai layout sendiri tanpa navbar publik.

---

## 3. Fitur

### Publik
- **Lapor barang hilang / ditemukan** dengan validasi frontend (nama, kategori, lokasi, tanggal, deskripsi minimal, NIM, nomor WhatsApp, email kampus).
- **Upload foto** (opsional) — dibaca via `FileReader` menjadi data URL. Jika tidak ada foto, kartu memakai ilustrasi ikon per kategori agar tampilan tetap konsisten (rasio 4:3).
- **Pencarian** nama/deskripsi/lokasi dan **filter** tipe, kategori, lokasi, status, serta pengurutan.
- **Detail barang** lengkap dengan status dan riwayat klaim.
- **Ajukan klaim** (khusus barang ditemukan berstatus Terverifikasi): nama, NIM, WhatsApp, bukti kepemilikan. Status otomatis berubah menjadi *Dalam Proses Klaim*.
- **Saya Menemukan Barang Ini** (khusus laporan barang hilang): pengguna mengirim nama, NIM, WhatsApp, dan lokasi penemuan. Data masuk ke admin, bukan ditampilkan ke publik.
- **Kontak sepenuhnya privat**: nomor telepon/email pelapor **tidak pernah** dirender di halaman publik. Tidak ada tombol "tampilkan kontak". Pengguna hanya bisa mengajukan klaim/info penemuan; admin yang mencocokkan data lalu menghubungkan kedua pihak.
- **Notifikasi pengguna** in-app (lonceng di navbar) untuk perubahan status laporan dan klaim, tersimpan di `localStorage`.
- **Salin tautan** laporan, breadcrumb, dan tampilan responsif desktop/mobile.

### Admin
- **Login demo** dengan proteksi route (`ProtectedRoute`); sesi disimpan di `localStorage`.
- **Statistik**: total laporan, menunggu verifikasi, dalam proses klaim, barang dikembalikan.
- **Tabel laporan** dengan pencarian, filter tipe, dan tab status (Semua, Menunggu Verifikasi, Terverifikasi, Dalam Proses Klaim, Barang Dikembalikan, Ditolak).
- **Aksi**: lihat detail, verifikasi, tolak (dengan alasan), hapus, tandai barang dikembalikan (dari status Terverifikasi maupun Dalam Proses Klaim).
- Saat barang ditandai dikembalikan, seluruh klaim pada laporan otomatis berstatus **Disetujui**.
- **Laporan selesai tidak dihapus otomatis.** Laporan tetap tersimpan sebagai arsip dengan status *Barang Dikembalikan* (bukti riwayat + statistik). Hapus manual hanya untuk laporan spam/duplikat/tidak valid.
- **Modal detail** berisi data pelapor, kontak (khusus admin, untuk verifikasi), daftar klaim, dan info penemuan dari pengguna. Admin bisa menghubungi pelapor/penemu lewat tombol WhatsApp atau Gmail.
- **Notifikasi admin terpisah** (lonceng di header dashboard): laporan baru masuk, klaim baru, dan info penemuan. Tidak tercampur dengan notifikasi pengguna.
- **Mode admin** ditandai jelas: saat login, situs publik menampilkan strip "Mode Admin aktif" dengan tautan ke dashboard.
- **Chart distribusi kategori**, **antrean verifikasi**, dan **aktivitas terbaru**.
- **Reset data demo** untuk mengembalikan data awal.
- Tampilan mobile berubah menjadi daftar kartu (bukan tabel).

### Status laporan
1. `MENUNGGU_VERIFIKASI` — Menunggu Verifikasi
2. `TERVERIFIKASI` — Terverifikasi (tampil di publik)
3. `DALAM_PROSES_KLAIM` — Dalam Proses Klaim
4. `DIKEMBALIKAN` — Barang Dikembalikan
5. `DITOLAK` — Ditolak

Laporan baru selalu masuk sebagai *Menunggu Verifikasi*. Laporan berstatus Menunggu Verifikasi dan Ditolak tidak muncul di daftar publik, tetapi tetap terlihat oleh admin.

---

## 4. Alur Aplikasi

### Pelapor
1. Buka `/lapor`, pilih **Barang Hilang** atau **Barang Ditemukan**.
2. Isi detail barang, lokasi, tanggal, deskripsi, dan foto (opsional).
3. Isi data pelapor (nama, NIM, WhatsApp, email kampus).
4. Kirim → laporan tersimpan dengan status **Menunggu Verifikasi** dan mendapat ID `CLF-YYYY-XXXX`.
5. Halaman sukses menampilkan ID laporan dan tautan ke detail.

### Pencari barang
1. Buka `/barang`, cari/filter barang.
2. Buka detail → baca deskripsi dan status.
3. Jika barang ditemukan dan terverifikasi: **Ajukan Klaim**.
   Jika kamu menemukan barang orang lain: **Saya Menemukan Barang Ini** (datanya masuk ke admin).
4. Jika laporan berstatus Dalam Proses Klaim, pantau notifikasi sampai admin menandai barang dikembalikan.

### Admin
1. Login di `/admin/login` (demo: `admin@usu.ac.id` / `admin123`).
2. Buka tab **Menunggu Verifikasi**, tinjau detail dan kontak pelapor.
3. **Verifikasi** → laporan tampil di publik dan notifikasi dibuat.
   **Tolak** → isi alasan; laporan tidak tampil di publik.
4. Setelah klaim masuk, admin mencocokkan bukti, lalu menandai **Barang Dikembalikan**.
5. Laporan yang selesai tetap menjadi arsip dan tidak dihapus otomatis. Admin hanya menghapus manual jika laporan terbukti spam, duplikat, atau tidak valid.

---

## 5. Struktur Folder

```
lost_and_found/
├─ README.md
└─ frontend/
   ├─ index.html
   ├─ package.json
   ├─ vite.config.js
   └─ src/
      ├─ main.jsx                 # Entry: provider + import semua CSS
      ├─ App.jsx                  # Definisi route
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
      │  └─ ProtectedRoute.jsx    # Guard route admin
      ├─ context/
      │  └─ AppContext.jsx        # State laporan, klaim, auth, notifikasi, toast
      ├─ data/
      │  └─ mockData.js           # Kategori, lokasi, status, 12 laporan dummy, kredensial admin
      ├─ pages/
      │  ├─ LandingPage.jsx
      │  ├─ ItemsPage.jsx
      │  ├─ ItemDetailPage.jsx
      │  ├─ ReportPage.jsx
      │  ├─ AboutPage.jsx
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

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`.

Build produksi:

```bash
npm run build
npm run preview
```

Jika `npm install` memunculkan peringatan postinstall esbuild (kebijakan npm baru), jalankan:

```bash
npm rebuild esbuild
```

### Kredensial admin (demo)
- Email: `admin@usu.ac.id`
- Password: `admin123`

Tersedia tombol **Isi otomatis** di halaman login.

### Data demo
- Tersimpan di `localStorage` dengan key `clf:reports:v1`, `clf:notifications:v1`, `clf:admin-notifications:v1`, `clf:admin:v1`.
- Gunakan **Reset data demo** di dashboard admin untuk mengembalikan 12 laporan awal.
- Menghapus data situs di browser juga akan mengembalikan kondisi awal.

---

## 7. Peran: Pengguna vs Admin

| | Pengguna (publik) | Admin |
| --- | --- | --- |
| Akses | `/`, `/barang`, `/lapor`, `/tentang` | `/admin/login` → `/admin` |
| Melihat kontak pelapor | Tidak pernah | Ya, di modal detail (untuk verifikasi) |
| Menghubungi pihak lain | Lewat klaim / info penemuan | Menghubungkan kedua pihak setelah verifikasi |
| Notifikasi | Lonceng "Notifikasi pengguna" di navbar | Lonceng "Notifikasi admin" di header dashboard |
| Mengubah status | Tidak | Ya |

Saat admin login dan membuka situs publik, muncul strip **"Mode Admin aktif"** agar tidak tertukar dengan tampilan pengguna.

---

## 8. Catatan Keamanan & Privasi (penting untuk tahap backend)

Yang sudah disimulasikan di frontend:
- Nomor telepon/email pelapor **tidak pernah** dirender di halaman publik.
- Pengguna hanya bisa mengirim klaim atau info penemuan; datanya masuk ke admin.
- Kontak pelapor dan kontak pengirim hanya tampil di panel admin.
- Notifikasi pengguna dan admin disimpan terpisah.
- Validasi form di sisi klien (format email kampus, nomor WhatsApp, panjang deskripsi).
- Route admin diproteksi dan sesi disimpan lokal.

Yang **belum** ada dan wajib dibuat di Stage 2:
- Backend Express + PostgreSQL, hash password (bcrypt/argon2), JWT/session httpOnly.
- Validasi ulang seluruh input di server (jangan percaya validasi klien).
- Otorisasi per-role, rate limiting, audit log akses kontak.
- Penyimpanan file upload di storage (bukan data URL di localStorage).
- Endpoint notifikasi real-time dan mekanisme klaim yang tersimpan permanen.

---

## 9. Roadmap

| Tahap | Fokus |
| --- | --- |
| **Stage 1 (selesai)** | Mockup frontend, data dummy, alur lengkap, dashboard admin. |
| Stage 2 | REST API Express, PostgreSQL, auth admin + user, upload file, validasi server. |
| Stage 3 | Klaim terverifikasi, notifikasi email/WhatsApp, audit log, moderasi. |
| Stage 4 | Deployment, pengujian, dokumentasi API, hardening keamanan. |

---

Dibuat untuk kebutuhan prototipe tugas — Campus Lost and Found USU.
