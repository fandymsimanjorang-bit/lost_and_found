# Rencana & Pembagian Tugas — Campus Lost and Found USU

Dokumen ini merangkum **apa yang sudah selesai** dan **apa yang harus dikerjakan selanjutnya**, termasuk pembagian tugas untuk dua rekan tim.

Status saat ini: **Stage 2 — backend Supabase + integrasi frontend sudah berjalan.**
Target berikutnya: **QA end-to-end, hardening, dan deploy.**

> Panduan teknis backend: [`supabase/README.md`](./supabase/README.md).

---

## 1. Ringkasan Peran

| Peran | Fokus utama | Wilayah kerja |
| --- | --- | --- |
| **Kamu (ketua/frontend lead)** | Arah produk, UI/UX, halaman publik & admin, review | `frontend/src/pages`, `components`, `styles` |
| **Teman 1 — Backend & Database** | Skema Supabase, RLS, RPC, storage, seed, audit | `supabase/**` |
| **Teman 2 — Integrasi & QA/Deploy** | Menyambung frontend ke Supabase, testing, deployment | `frontend/src/lib`, `context`, QA, CI/CD |

> Boleh ditukar sesuai minat, tetapi **jangan dua orang mengerjakan file yang sama bersamaan**. Pembagian di atas dibuat supaya konflik Git minim.

---

## 2. Tugas yang Sudah Selesai

### 2.1 Fondasi proyek
- [x] Inisialisasi React 18 + Vite 6, React Router 6, `lucide-react`.
- [x] Struktur folder rapi: `components`, `pages`, `context`, `data`, `styles`, `utils`, `lib`.
- [x] Design system CSS: warna hijau USU + gold, tipografi Plus Jakarta Sans, tombol, form, modal, toast.
- [x] Layout responsif desktop/mobile (navbar, footer, mobile menu).
- [x] Halaman 404 dan mode gelap.

### 2.2 Halaman pengguna
- [x] **Landing page**: hero + kartu preview laporan, statistik, barang terbaru, alur, kategori, CTA.
- [x] **Daftar barang**: pencarian, filter tipe/kategori/lokasi/status, urutan, load more, empty state.
- [x] **Detail barang**: foto/ilustrasi, deskripsi, timeline status, barang terkait, salin tautan.
- [x] **Form laporan** hilang/ditemukan: validasi lengkap, upload foto (dikompres otomatis), halaman sukses + ID laporan.
- [x] **Tentang**: penjelasan platform, alur, aturan, komitmen privasi, FAQ.
- [x] **Portal pengguna**: login & daftar akun (masih lokal) untuk menyimpan data pelapor.

### 2.3 Admin
- [x] Login admin + proteksi route (`ProtectedRoute`), sesi tersimpan.
- [x] Dashboard: statistik, tabel laporan, pencarian, filter tipe, tab status.
- [x] Aksi: verifikasi, tolak + alasan, tandai barang dikembalikan, hapus manual.
- [x] Modal detail: data pelapor, kontak (khusus admin), daftar klaim, info penemuan.
- [x] Chart kategori, antrean verifikasi, aktivitas admin, reset data demo.
- [x] Tampilan mobile berupa kartu (bukan tabel).
- [x] Laporan selesai **diarsipkan**, tidak dihapus otomatis; klaim otomatis disetujui saat barang kembali.
- [x] Tombol kontak WhatsApp dan Gmail untuk pelapor/penemu.

### 2.4 Data, privasi, dan notifikasi
- [x] Data dummy 12 laporan + penyimpanan `localStorage` sebagai fallback.
- [x] Aturan status: Menunggu Verifikasi → Terverifikasi → Dalam Proses Klaim → Barang Dikembalikan / Ditolak.
- [x] Klaim barang ditemukan & form "Saya Menemukan Barang Ini" untuk barang hilang.
- [x] **Kontak pelapor tidak pernah tampil di publik**; admin yang menghubungkan kedua pihak.
- [x] **Notifikasi pengguna dan admin dipisah** (lonceng berbeda).
- [x] Sinkronisasi antar-tab untuk mode demo.
- [x] Mode admin ditandai jelas di situs publik.

### 2.5 Backend Supabase
- [x] Skema PostgreSQL: `profiles`, `reports`, `claims`, `inquiries`, `notifications`, `audit_logs`.
- [x] Enum tipe laporan, status laporan, status klaim, audiens notifikasi, role.
- [x] View publik `public_reports` tanpa kolom kontak.
- [x] RLS + grant: publik hanya baca view; admin baca tabel; tulis hanya lewat RPC.
- [x] RPC: `submit_report`, `submit_claim`, `submit_inquiry`, `admin_set_status`, `admin_delete_report`, `admin_list_reports`, `admin_get_report`, `admin_reset_demo`, mark-read.
- [x] Trigger: profil otomatis dari `auth.users`, proteksi perubahan role, `updated_at`.
- [x] Storage: `report-photos`, `claim-proofs`, `inquiry-photos` (privat, 2 MB, JPG/PNG/WEBP).
- [x] Realtime: publication untuk laporan, klaim, info penemuan, notifikasi.
- [x] Seed 12 laporan + 2 klaim + 2 info penemuan + 3 notifikasi admin.
- [x] `setup.sql` untuk sekali jalan di SQL Editor.
- [x] Integrasi frontend: `src/lib/api.js`, `AppContext` memakai view/RPC, auth admin Supabase, signed URL foto.
- [x] Fallback mode demo tetap berjalan tanpa env Supabase.

### 2.6 Dokumentasi & repo
- [x] `README.md`: halaman, fitur, alur, struktur folder, cara menjalankan, keamanan, roadmap.
- [x] `TASKS.md`: rencana dan pembagian tugas.
- [x] `supabase/README.md`: panduan backend, RPC, keamanan, troubleshooting.
- [x] `frontend/.env.example`.
- [x] Repo GitHub + riwayat commit yang jelas.
- [x] Build produksi (`npm run build`) lolos tanpa error.

---

## 3. Tugas Selanjutnya — Teman 1 (Backend & Database)

**Tujuan:** backend siap produksi, aman, dan mudah dioperasikan.

### Fase 3.1 — Verifikasi & hardening
- [ ] Jalankan `setup.sql` di proyek Supabase staging; pastikan tidak ada error.
- [ ] Uji RLS: anon tidak bisa `select * from reports`; admin bisa.
- [ ] Uji transisi status tidak valid (mis. `BARANG_DIKEMBALIKAN` → `DITOLAK`) ditolak rapi.
- [ ] Uji upload foto >2 MB dan mime type salah ditolak storage.
- [ ] Pastikan `report-photos` tidak bisa di-list sembarangan (pertimbangkan kebijakan tambahan).
- [ ] Tambah rate limiting/captcha untuk `submit_report` (edge function atau Cloudflare Turnstile).
- [ ] Audit log: pastikan setiap aksi admin tercatat.
- [ ] Bersihkan anonymous users lama secara berkala (opsional, cron).

### Fase 3.2 — Pengujian database
- [ ] Buat `supabase/tests/` (pgTAP) untuk RPC dan RLS.
- [ ] Tes: laporan baru selalu pending; publik tidak melihat pending/ditolak.
- [ ] Tes: klaim mengubah status ke `DALAM_PROSES_KLAIM`.
- [ ] Tes: kembali mengubah semua klaim menjadi `DISETUJUI`.
- [ ] Tes: soft delete menyembunyikan laporan dari publik & admin list.
- [ ] Tes: notifikasi hanya terlihat oleh pemilik/audiens yang tepat.

### Fase 3.3 — Operasional
- [ ] Dokumentasikan cara backup/restore database.
- [ ] Siapkan kebijakan retensi foto & anonymous users.
- [ ] Siapkan migrasi baru lewat CLI (`supabase migration new`) untuk perubahan berikutnya.
- [ ] Jangan pernah commit service_role key / database password.

### Kriteria selesai
- [ ] Semua RPC & RLS lolos tes.
- [ ] Tidak ada data sensitif yang bocor di response publik.
- [ ] `setup.sql` bisa dijalankan dari database kosong tanpa error.
- [ ] Ada catatan troubleshooting untuk tim.

---

## 4. Tugas Selanjutnya — Teman 2 (Integrasi, QA & Deploy)

**Tujuan:** frontend memakai Supabase dengan mulus, teruji, dan online.

### Fase 4.1 — Integrasi lanjutan
- [x] `src/lib/supabaseClient.js` + `src/lib/api.js`.
- [x] Ganti baca/tulis `AppContext` dari tabel langsung ke view/RPC.
- [x] Auth admin Supabase + cek role `ADMIN`.
- [x] Upload foto ke storage + signed URL.
- [ ] Migrasi akun pengguna lokal ke Supabase Auth penuh (opsional).
- [ ] Tambahkan state `loading`, `error`, dan tombol retry di daftar/detail/admin.
- [ ] Pagination server-side di daftar barang dan tabel admin.
- [ ] Filter/pencarian dikirim sebagai query param (bukan filter di memori).
- [ ] Notifikasi: tampilkan indikator koneksi realtime + fallback polling.
- [ ] Tampilkan pesan ramah saat Supabase mati/timeout.

### Fase 4.2 — QA
- [ ] Checklist manual: landing, cari/filter, detail, lapor (foto & tanpa foto), klaim, info penemuan, login, verifikasi, tolak, kembalikan, hapus, reset.
- [ ] Uji peran: pengguna tidak bisa melihat kontak; admin bisa.
- [ ] Uji transisi status tidak valid dari UI.
- [ ] Uji mobile 390px dan desktop 1440px.
- [ ] Uji dua tab: laporan baru muncul di dashboard tanpa refresh.
- [ ] Uji mode demo (tanpa `.env`) tetap berjalan.
- [ ] Catat bug di GitHub Issues dengan langkah reproduksi.

### Fase 4.3 — Deploy & CI
- [ ] Deploy frontend (Vercel/Netlify), set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`, rewrites SPA.
- [ ] Atur domain & HTTPS.
- [ ] GitHub Actions: `npm ci` + `npm run build`.
- [ ] Siapkan akun & data demo bersih untuk penguji.
- [ ] Tulis panduan deploy singkat di README.

### Kriteria selesai
- [ ] Aplikasi online bisa dipakai end-to-end dengan Supabase.
- [ ] Tidak ada error console di halaman utama.
- [ ] Semua checklist QA lulus atau tercatat sebagai issue.
- [ ] Screenshot + akun demo disiapkan untuk presentasi.

---

## 5. Tugas Bersama (Kamu + Keduanya)

- [ ] Review PR satu sama lain (minimal 1 approval).
- [ ] Jaga kontrak RPC: perubahan parameter harus disepakati backend + integrasi.
- [ ] Susun skrip demo presentasi (alur 5 menit).
- [ ] Update `README.md` setiap ada perubahan cara menjalankan.
- [ ] Pastikan tidak ada secret yang masuk repository.

---

## 6. Urutan Pengerjaan & Milestone

| Minggu | Teman 1 (Backend) | Teman 2 (Integrasi/QA) | Kamu |
| --- | --- | --- | --- |
| 1 | Verifikasi setup.sql, RLS, RPC | Rapikan api.js, loading/error state | Finalisasi UI, review |
| 2 | pgTAP, rate limit, audit | Migrasi akun pengguna (opsional), realtime | Perbaikan UI, bantu QA |
| 3 | Hardening storage, backup | QA menyeluruh, perbaikan bug, CI | Review, rapikan copy & tampilan |
| 4 | Supabase production | Deploy frontend + QA online | Demo, dokumentasi akhir |

---

## 7. Aturan Kolaborasi Git

- Branch: `feat/supabase-*`, `feat/integrasi-*`, `fix/nama-bug`.
- Commit kecil dan jelas: `feat: ...`, `fix: ...`, `docs: ...`.
- Selalu `git pull --rebase origin main` sebelum push.
- Jangan commit `node_modules`, `dist`, `.env`, atau file log.
- Satu PR = satu fitur; sertakan screenshot bila mengubah UI.

---

## 8. Definition of Done (umum)

Sebuah tugas dianggap selesai jika:
1. Berjalan tanpa error di lokal (mode demo dan mode Supabase).
2. Build/lint lolos.
3. Sudah diuji untuk desktop dan mobile.
4. Tidak membocorkan kontak pelapor ke publik.
5. Di-review minimal satu anggota lain.
6. Dokumentasi/README diperbarui bila perlu.
