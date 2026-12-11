# Rencana & Pembagian Tugas — Campus Lost and Found USU

Dokumen ini merangkum **apa yang sudah selesai** dan **apa yang harus dikerjakan selanjutnya**, termasuk pembagian tugas untuk dua rekan tim.

Status saat ini: **Stage 1 (frontend mockup) selesai** — React + Vite, data dummy di `localStorage`, dashboard admin berfungsi, sudah di-push ke GitHub.
Target berikutnya: **Stage 2 (backend + integrasi + deploy)**.

---

## 1. Ringkasan Peran

| Peran | Fokus utama | Wilayah kerja |
| --- | --- | --- |
| **Kamu (ketua/frontend lead)** | Arah produk, UI/UX, halaman publik & admin, review | `frontend/src/pages`, `components`, `styles` |
| **Teman 1 — Backend & Database** | API Express, PostgreSQL, auth, upload, aturan status | `backend/**`, `database/**` |
| **Teman 2 — Integrasi & QA/Deploy** | Menyambung frontend ke API, testing, deployment | `frontend/src/services`, `context`, QA, CI/CD |

> Boleh ditukar sesuai minat, tetapi **jangan dua orang mengerjakan file yang sama bersamaan**. Pembagian di atas dibuat supaya konflik Git minim.

---

## 2. Tugas yang Sudah Selesai

### 2.1 Fondasi proyek
- [x] Inisialisasi React 18 + Vite 6, React Router 6, `lucide-react`.
- [x] Struktur folder rapi: `components`, `pages`, `context`, `data`, `styles`, `utils`.
- [x] Design system CSS: warna hijau USU + gold, tipografi Plus Jakarta Sans, tombol, form, modal, toast.
- [x] Layout responsif desktop/mobile (navbar, footer, mobile menu).
- [x] Halaman 404.

### 2.2 Halaman pengguna
- [x] **Landing page**: hero + kartu preview laporan, statistik, barang terbaru, alur, kategori, CTA.
- [x] **Daftar barang**: pencarian, filter tipe/kategori/lokasi/status, urutan, load more, empty state.
- [x] **Detail barang**: foto/ilustrasi, deskripsi, timeline status, barang terkait, salin tautan.
- [x] **Form laporan** hilang/ditemukan: validasi lengkap, upload foto (dikompres otomatis), halaman sukses + ID laporan.
- [x] **Tentang**: penjelasan platform, alur, aturan, komitmen privasi, FAQ.

### 2.3 Admin
- [x] Login admin demo + proteksi route (`ProtectedRoute`), sesi tersimpan.
- [x] Dashboard: statistik, tabel laporan, pencarian, filter tipe, tab status.
- [x] Aksi: verifikasi, tolak + alasan, tandai barang dikembalikan, hapus manual.
- [x] Modal detail: data pelapor, kontak (khusus admin), daftar klaim, info penemuan.
- [x] Chart kategori, antrean verifikasi, aktivitas admin, reset data demo.
- [x] Tampilan mobile berupa kartu (bukan tabel).
- [x] Laporan selesai **diarsipkan**, tidak dihapus otomatis; klaim otomatis disetujui saat barang kembali.

### 2.4 Data, privasi, dan notifikasi
- [x] Data dummy 12 laporan + penyimpanan `localStorage`.
- [x] Aturan status: Menunggu Verifikasi → Terverifikasi → Dalam Proses Klaim → Dikembalikan / Ditolak.
- [x] Klaim barang ditemukan & form "Saya Menemukan Barang Ini" untuk barang hilang.
- [x] **Kontak pelapor tidak pernah tampil di publik**; admin yang menghubungkan kedua pihak.
- [x] **Notifikasi pengguna dan admin dipisah** (lonceng berbeda, storage berbeda).
- [x] Sinkronisasi antar-tab (laporan baru langsung muncul di dashboard admin).
- [x] Mode admin ditandai jelas di situs publik.

### 2.5 Dokumentasi & repo
- [x] `README.md`: halaman, fitur, alur, struktur folder, cara menjalankan, roadmap.
- [x] Repo GitHub + riwayat commit yang jelas.
- [x] Build produksi (`npm run build`) lolos tanpa error.

### 2.6 Kontribusi rekan yang sudah masuk
- [x] Mode gelap, tombol scroll, dan tips laporan (commit `a1bb312`).

---

## 3. Tugas Selanjutnya — Teman 1 (Backend & Database)

**Tujuan:** menyediakan REST API + PostgreSQL yang siap dipakai frontend.

### Fase 3.1 — Fondasi backend
- [ ] Buat folder `backend/` (Express, `dotenv`, `cors`, `helmet`, `morgan`).
- [ ] Struktur: `src/routes`, `src/controllers`, `src/services`, `src/middleware`, `src/db`, `src/validators`.
- [ ] Koneksi PostgreSQL (pakai `pg` / Prisma / Drizzle — pilih satu, konsisten).
- [ ] `.env.example`: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `UPLOAD_DIR`.
- [ ] Script `npm run dev`, `npm run migrate`, `npm run seed`.

### Fase 3.2 — Skema database & seed
- [ ] Tabel `admins` (id, email unik, password_hash, name, created_at).
- [ ] Tabel `reports` (id `CLF-YYYY-XXXX`, type, name, category, location, date, description, photo_url, status, reporter_name, reporter_nim, reporter_phone, reporter_email, rejection_reason, verified_at, returned_at, created_at).
- [ ] Tabel `claims` (id, report_id, name, nim, phone, proof, status, created_at).
- [ ] Tabel `inquiries` (id, report_id, name, nim, phone, note, created_at) — untuk "Saya Menemukan Barang Ini".
- [ ] Tabel `notifications` (id, audience `USER|ADMIN`, title, message, tone, link, read_at, created_at).
- [ ] Index: `reports.status`, `reports.created_at`, `claims.report_id`.
- [ ] Seed 12 laporan awal + 1 akun admin.

### Fase 3.3 — Autentikasi admin
- [ ] `POST /api/auth/login` → verifikasi bcrypt, set JWT di **cookie httpOnly**.
- [ ] `POST /api/auth/logout`, `GET /api/auth/me`.
- [ ] Middleware `requireAdmin` untuk semua route admin.
- [ ] Rate limit login (mis. 5 percobaan/menit).

### Fase 3.4 — Endpoint laporan
- [ ] `GET /api/reports` — publik, hanya status terverifikasi/klaim/dikembalikan; pagination + filter (q, type, category, location, status, sort).
- [ ] `GET /api/reports/:id` — publik; sembunyikan kontak pelapor.
- [ ] `POST /api/reports` — publik; validasi server, status awal `MENUNGGU_VERIFIKASI`.
- [ ] `PATCH /api/admin/reports/:id/status` — verify/reject/return; tolak transisi tidak valid.
- [ ] `DELETE /api/admin/reports/:id` — hanya admin.
- [ ] `GET /api/admin/reports` — semua status + pencarian.
- [ ] `POST /api/reports/:id/claims` — publik.
- [ ] `POST /api/reports/:id/inquiries` — publik.
- [ ] `PATCH /api/admin/claims/:id` — setujui/tolak klaim.

### Fase 3.5 — Upload & keamanan
- [ ] Upload foto via `multer` (maks. 2 MB, JPG/PNG/WEBP), simpan ke storage, kembalikan URL.
- [ ] Validasi semua input dengan `zod`/`joi` (termasuk format WhatsApp, email kampus, panjang deskripsi).
- [ ] CORS hanya untuk domain frontend.
- [ ] Jangan pernah kirim `phone`/`email` pelapor pada endpoint publik.
- [ ] Audit log sederhana untuk akses kontak oleh admin (opsional tetapi disarankan).

### Kriteria selesai (Definition of Done)
- [ ] Semua endpoint diuji dengan Postman/Thunder Client dan `supertest` (minimal 5 test).
- [ ] `docs/api-contract.md` berisi contoh request/response tiap endpoint.
- [ ] Tidak ada data sensitif yang bocor di response publik.
- [ ] Seed bisa dijalankan ulang dari database kosong.

---

## 4. Tugas Selanjutnya — Teman 2 (Integrasi, QA & Deploy)

**Tujuan:** frontend memakai API sungguhan, teruji, dan bisa diakses online.

### Fase 4.1 — Klien API
- [ ] Buat `src/services/api.js` (fetch wrapper, `credentials: 'include'`, handling error 401/403/500).
- [ ] `src/services/reports.js`, `auth.js`, `claims.js`, `notifications.js`.
- [ ] `.env` frontend: `VITE_API_URL`.
- [ ] Ganti `AppContext` dari `localStorage` ke API (bertahap: reports → auth → claims → notifications).
- [ ] Tambahkan state `loading`, `error`, dan tombol retry di daftar/detail/admin.

### Fase 4.2 — Menyesuaikan UI dengan backend
- [ ] Login admin memakai cookie/JWT (bukan kredensial hardcoded), redirect jika sesi habis.
- [ ] Upload foto memakai `FormData` (bukan base64).
- [ ] Pagination server-side di daftar barang dan tabel admin.
- [ ] Filter/pencarian dikirim sebagai query param (bukan filter di memori).
- [ ] Notifikasi: polling 30 detik atau SSE; tandai dibaca lewat API.
- [ ] Tampilkan pesan ramah saat server mati/timeout.

### Fase 4.3 — QA
- [ ] Checklist manual: landing, cari/filter, detail, lapor (foto & tanpa foto), klaim, info penemuan, login, verifikasi, tolak, kembalikan, hapus, reset.
- [ ] Uji peran: pengguna tidak bisa melihat kontak; admin bisa.
- [ ] Uji transisi status tidak valid (mis. tolak laporan yang sudah dikembalikan) → ditolak rapi.
- [ ] Uji mobile 390px dan desktop 1440px.
- [ ] Uji dua tab: laporan baru muncul di dashboard tanpa refresh.
- [ ] Catat bug di GitHub Issues dengan langkah reproduksi.

### Fase 4.4 — Deploy & CI
- [ ] Deploy backend (Render/Railway/Fly.io) + PostgreSQL managed.
- [ ] Deploy frontend (Vercel/Netlify), set `VITE_API_URL`, rewrites SPA.
- [ ] Atur CORS, cookie `Secure` + `SameSite`, dan HTTPS.
- [ ] GitHub Actions: `npm ci` + `npm run build` untuk frontend, lint/test untuk backend.
- [ ] Tulis panduan deploy singkat di README.

### Kriteria selesai
- [ ] Aplikasi online bisa dipakai end-to-end tanpa data dummy.
- [ ] Tidak ada error console di halaman utama.
- [ ] Semua checklist QA lulus atau tercatat sebagai issue.
- [ ] Screenshot + akun demo disiapkan untuk presentasi.

---

## 5. Tugas Bersama (Kamu + Keduanya)

- [ ] **Sepakati API contract lebih dulu** (`docs/api-contract.md`) sebelum coding — ini mencegah rework.
- [ ] Tentukan format response standar: `{ data, meta }` dan `{ error: { message, code } }`.
- [ ] Review PR satu sama lain (minimal 1 approval).
- [ ] Susun skrip demo presentasi (alur 5 menit).
- [ ] Siapkan akun & data demo yang bersih untuk penguji.
- [ ] Update `README.md` setiap ada perubahan cara menjalankan.

---

## 6. Urutan Pengerjaan & Milestone

| Minggu | Teman 1 (Backend) | Teman 2 (Integrasi/QA) | Kamu |
| --- | --- | --- | --- |
| 1 | Skeleton Express, DB, auth, CRUD laporan | API client, ganti auth + daftar laporan | Finalisasi UI, review kontrak API |
| 2 | Klaim, inquiries, notifikasi, upload, validasi | Integrasi klaim/info penemuan, notifikasi, loading/error | Perbaikan UI, bantu QA |
| 3 | Test API, seed, dokumentasi endpoint | QA menyeluruh, perbaikan bug, CI | Review, rapikan copy & tampilan |
| 4 | Deploy backend + DB | Deploy frontend + QA online | Demo, dokumentasi akhir |

---

## 7. Aturan Kolaborasi Git

- Branch: `feat/backend-auth`, `feat/integrasi-api`, `fix/nama-bug`.
- Commit kecil dan jelas: `feat: ...`, `fix: ...`, `docs: ...`.
- Selalu `git pull --rebase origin main` sebelum push.
- Jangan commit `node_modules`, `dist`, `.env`, atau file log.
- Satu PR = satu fitur; sertakan screenshot bila mengubah UI.

---

## 8. Definition of Done (umum)

Sebuah tugas dianggap selesai jika:
1. Berjalan tanpa error di lokal.
2. Build/lint lolos.
3. Sudah diuji untuk desktop dan mobile.
4. Tidak membocorkan kontak pelapor ke publik.
5. Di-review minimal satu anggota lain.
6. Dokumentasi/README diperbarui bila perlu.
