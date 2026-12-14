# Skrip Presentasi — Campus Lost and Found USU

**Total durasi:** ±9 menit 30 detik + tanya jawab
**Pembagian:**

| Bagian | Pembicara | Durasi | Waktu |
| --- | --- | --- | --- |
| 1. Pembukaan & gambaran proyek | **Bimo** | 2,5 menit | 0:00 – 2:30 |
| 2. Halaman pengguna | **Natan** | 3 menit | 2:30 – 5:30 |
| 3. Halaman admin | **Alfandi** | 3,5 menit | 5:30 – 9:00 |
| Penutup | **Bimo** | 30 detik | 9:00 – 9:30 |

> Skrip ini panduan, bukan hafalan. Bagian bercetak **tebal** adalah poin yang wajib disebut; kalimat dalam tanda kutip boleh diubah sesuai gaya bicara masing-masing.

---

## 0. Persiapan Sebelum Tampil (5 menit sebelum maju)

### A. Jalankan aplikasi

```powershell
cd frontend
npm run dev
```

Buka `http://localhost:5173`.

### B. Bersihkan data demo

1. Buka `/admin/login`, login `admin@usu.ac.id` / `admin123`.
2. Klik **Reset data demo** → konfirmasi. Data kembali ke 12 laporan awal.
3. **Logout** dari admin supaya presentasi dimulai sebagai pengguna biasa.

> Catatan: status login admin tersinkron antar-tab. Kalau admin login di satu tab, tab publik juga menampilkan strip "Mode Admin aktif". Jadi **login admin baru dilakukan di bagian Alfandi**.

### C. Siapkan tab browser (urutan klik dari kiri ke kanan)

1. `/` — Landing
2. `/barang` — Daftar barang
3. `/barang/CLF-2026-0011` — detail **barang ditemukan** (iPhone 13 Biru)
4. `/barang/CLF-2026-0006` — detail **barang hilang** (Headphone Sony)
5. `/lapor?tipe=hilang` — form laporan
6. `/admin/login` — login admin (belum diisi)

### D. Teknis

- Fullscreen (`F11`), zoom 100–110%, tutup tab lain dan notifikasi Windows.
- Ukuran jendela minimal 1280×720 agar tabel admin tidak terpotong.
- Siapkan **screenshot cadangan** tiap halaman. Kalau server mati atau data kacau: pindah ke screenshot, tetap lanjut bicara. Jangan debug di depan penguji.
- Latihan sekali pakai timer. Target selesai di bawah 9:30.

### E. Kalau mau alur yang menyambung

Saat Natan mendemokan form laporan, **kirim satu laporan sungguhan** (contoh: "Dompet Coklat Hilang"). Nanti Alfandi memverifikasi laporan yang sama. Ini alur paling meyakinkan: pengguna melapor → admin memproses → laporan tayang.

Kalau waktu mepet, lewati pembuatan laporan dan langsung pakai laporan dummy yang berstatus *Menunggu Verifikasi*.

---

## 1. Bimo — Pembukaan & Gambaran Proyek (±2,5 menit)

### 1.1 Salam & perkenalan (20 detik)

> "Selamat pagi/siang, kami dari kelompok [nomor kelompok]. Saya **Bimo**, dan bersama saya **Natan** dan **Alfandi**.
>
> Hari ini kami mempresentasikan **Campus Lost and Found USU**, sebuah platform pelaporan dan pengembalian barang hilang atau ditemukan untuk civitas Universitas Sumatera Utara."

**[LAYAR: Landing page `/`]**

### 1.2 Latar belakang masalah (40 detik)

> "Barang hilang di kampus itu kejadian sehari-hari: dompet tertinggal di kantin, tumbler di perpustakaan, headphone di ruang kelas.
>
> Masalahnya, informasi penemuan hari ini tersebar di banyak grup WhatsApp dan Instagram. Akibatnya:
>
> - **informasi cepat tenggelam** dan sulit dicari lagi,
> - **tidak ada verifikasi** — siapa pun bisa mengaku pemilik,
> - dan **kontak pribadi disebar terbuka**, sehingga rawan penipuan dan penyalahgunaan.
>
> Dari situ muncul ide: satu tempat terpusat yang **terverifikasi** dan **menjaga privasi**."

### 1.3 Solusi & nilai utama (40 detik)

> "Campus Lost and Found menyatukan semuanya dalam satu situs:
>
> 1. Pengguna bisa **melaporkan barang hilang atau barang ditemukan** dalam satu form.
> 2. Barang yang ditemukan bisa **diklaim dengan bukti kepemilikan**.
> 3. Setiap laporan **diverifikasi admin** sebelum tayang, jadi tidak asal tayang.
> 4. **Kontak pelapor tidak pernah ditampilkan ke publik.** Admin yang menghubungkan kedua pihak.
>
> Jadi bukan sekadar papan pengumuman — ada alur verifikasi dan perlindungan data di dalamnya."

### 1.4 Teknologi & batasan tahap ini (30 detik)

> "Untuk tahap ini kami membangun **prototipe frontend** dengan **React 18 + Vite 6**, **React Router 6** untuk navigasi, ikon **lucide-react**, dan **CSS murni** dengan design system sendiri — warna hijau USU dan gold, font Plus Jakarta Sans.
>
> Seluruh data masih **data dummy** yang disimpan di **localStorage** browser. Belum ada backend maupun database. Tujuannya agar alur dan tampilan bisa diuji dan dipresentasikan dulu. Backend Express + PostgreSQL masuk ke tahap berikutnya, dan rencana pembagian tugasnya sudah kami susun."

### 1.5 Alur besar & pembagian demo (20 detik)

> "Alurnya singkat: **pengguna melapor → admin memverifikasi → laporan tayang → pemilik mengklaim → admin menyerahkan → status barang dikembalikan.**
>
> Natan akan menunjukkan pengalaman dari sisi pengguna, lalu Alfandi dari sisi admin.
>
> Natan, silakan."

**Transisi:** tepuk tangan singkat / angguk ke Natan, lalu duduk.

---

## 2. Natan — Halaman Pengguna (±3 menit)

### 2.1 Landing page (30 detik)

**[LAYAR: `/`]**

> "Terima kasih Bimo. Saya Natan, saya akan menunjukkan halaman yang dipakai pengguna.
>
> Ini **landing page**. Tujuannya langsung menjawab tiga hal: ini situs apa, ada barang apa, dan bagaimana cara melapor.
>
> Di atas ada **pencarian cepat**; di sini **statistik** jumlah laporan dan barang yang sudah kembali; lalu **barang terbaru**, **alur kerja** tiga langkah, **kategori**, dan tombol utama **Laporkan Barang**.
>
> Pengunjung tidak perlu login untuk mencari. Hambatan masuknya sengaja dibuat rendah."

### 2.2 Daftar barang: cari & filter (40 detik)

**[LAYAR: `/barang`]**

> "Ini halaman **Daftar Barang**. Semua laporan terverifikasi bisa dicari di sini.
>
> Saya bisa **mencari** berdasarkan nama atau lokasi — misalnya 'dompet' — lalu **memfilter** tipe: barang hilang atau ditemukan, kategori, lokasi, dan status. Ada juga **pengurutan** dan tombol **muat lebih banyak**.
>
> Satu aturan penting: laporan berstatus **Menunggu Verifikasi** dan **Ditolak** tidak muncul di sini. Jadi pengguna hanya melihat laporan yang sudah lolos pemeriksaan admin."

### 2.3 Detail barang: dua skenario (50 detik)

**[LAYAR: `/barang/CLF-2026-0011` — barang ditemukan]**

> "Ini **detail barang**. Ada foto atau ilustrasi per kategori, deskripsi, lokasi, tanggal, dan **timeline status** — dari terverifikasi hingga barang dikembalikan.
>
> Perhatikan bagian pelapor: yang tampil hanya **catatan privasi**. Nomor telepon dan email **tidak dirender sama sekali** di halaman publik. Tidak ada tombol 'tampilkan kontak'.
>
> Karena ini barang **ditemukan** dan sudah terverifikasi, pemilik asli bisa menekan **Ajukan Klaim Barang**, lalu mengisi nama, NIM, WhatsApp, dan bukti kepemilikan. Klaim masuk ke admin untuk dicocokkan."

**[LAYAR: `/barang/CLF-2026-0006` — barang hilang]**

> "Kalau yang hilang adalah barang orang lain dan saya menemukannya, saya pakai tombol **Saya Menemukan Barang Ini**. Isinya nama, NIM, WhatsApp, dan lokasi penemuan.
>
> Datanya **hanya masuk ke admin**, tidak ditampilkan ke publik. Jadi kedua pihak tetap terlindungi, dan admin yang menghubungkan mereka."

### 2.4 Form laporan + validasi (50 detik)

**[LAYAR: `/lapor`]**

> "Di sini pengguna membuat laporan. Pilih **Barang Hilang** atau **Barang Ditemukan**. Isi nama barang, kategori, lokasi, tanggal, dan deskripsi. Foto **opsional** — kalau tidak ada, sistem memakai ilustrasi sesuai kategori.
>
> Validasinya berlapis: NIM harus angka, nomor WhatsApp harus format Indonesia yang benar, deskripsi minimal, dan email harus email kampus.
>
> Saya coba kirim kosong dulu… *(klik Kirim)*… nah, semua kesalahan muncul di dekat kolomnya. Setelah lengkap, laporan dikirim dan mendapat **ID unik** `CLF-tahun-nomor`, lalu masuk status **Menunggu Verifikasi** — belum tayang sampai admin memeriksa."

*Kalau memakai alur menyambung: isi satu laporan sederhana sampai sukses, lalu catat ID-nya untuk Alfandi.*

### 2.5 Notifikasi pengguna & aksesibilitas (20 detik)

**[LAYAR: klik lonceng notifikasi kanan atas]**

> "Pengguna punya **lonceng notifikasi** sendiri: perubahan status laporan, klaim diterima, atau barang sudah dikembalikan. Ini **terpisah** dari notifikasi admin.
>
> Ada juga mode gelap dan tombol kembali ke atas, dan seluruh halaman responsif di layar ponsel."

### 2.6 Penutup segmen (10 detik)

> "Jadi dari sisi pengguna, alurnya sederhana: cari, baca detail, klaim atau kirim info penemuan, lalu pantau status lewat notifikasi.
>
> Laporan yang tadi saya kirim masih **Menunggu Verifikasi**. Sekarang Alfandi akan menunjukkan bagaimana admin memprosesnya."

**Transisi:** duduk, geser ke tab admin.

---

## 3. Alfandi — Halaman Admin (±3,5 menit)

### 3.1 Login & proteksi route (25 detik)

**[LAYAR: `/admin/login`]**

> "Terima kasih Natan. Saya Alfandi, saya akan menunjukkan sisi admin.
>
> Halaman admin tidak bisa dibuka langsung. Aksesnya lewat **/admin/login** — di situs publik juga ada tautan **Portal Admin** di footer.
>
> Untuk demo, kredensialnya `admin@usu.ac.id` dan password `admin123`. Saya klik **isi otomatis**… dan masuk.
>
> Perlu saya sampaikan: ini **login demo**, password masih di frontend. Di tahap backend nanti akan memakai **bcrypt + JWT di cookie httpOnly**."

### 3.2 Dashboard & statistik (30 detik)

**[LAYAR: `/admin`]**

> "Ini **dashboard admin**. Di atas ada empat statistik: total laporan, menunggu verifikasi, dalam proses klaim, dan barang dikembalikan.
>
> Lalu **tabel laporan** dengan pencarian, filter tipe, dan **tab status**: Semua, Menunggu Verifikasi, Terverifikasi, Dalam Proses Klaim, Barang Dikembalikan, dan Ditolak.
>
> Perhatikan **lonceng di header ini** — isinya **notifikasi admin**: laporan baru, klaim baru, info penemuan. Berbeda dari lonceng pengguna tadi."

### 3.3 Verifikasi laporan (50 detik)

**[LAYAR: tab "Menunggu Verifikasi" → buka detail laporan dari Natan (atau "Laptop Asus ROG" CLF-2026-0009)]**

> "Saya buka salah satu laporan yang menunggu verifikasi — ini laporan yang barusan dikirim dari sisi pengguna.
>
> Di modal detail, admin bisa melihat data lengkap: deskripsi, foto, **data pelapor, dan kontak** — nama, NIM, WhatsApp, email. **Kontak hanya terlihat di sini, oleh admin**, dan dipakai untuk verifikasi. Dari modal ini admin juga bisa langsung menghubungi pelapor lewat **WhatsApp** atau **Gmail**.
>
> Kalau datanya masuk akal, saya klik **Verifikasi**. Statusnya berubah menjadi **Terverifikasi**, laporan tayang di publik, dan pengguna otomatis mendapat notifikasi.
>
> Kalau tidak valid, saya bisa **Tolak** dengan menuliskan alasan. Statusnya **Ditolak**, tidak tayang, dan alasan itu terkirim ke pengguna."

*Opsional, kalau ada waktu:* buka tab publik, refresh, tunjukkan laporan sekarang muncul di `/barang`.

### 3.4 Klaim & pengembalian barang (55 detik)

**[LAYAR: tab "Dalam Proses Klaim" → laporan "Dompet Kulit Hitam" CLF-2026-0012 → lihat klaim]**

> "Setelah laporan tayang, pemilik bisa mengajukan klaim. Semua klaim masuk ke laporan ini: nama, NIM, WhatsApp, dan **bukti kepemilikan**.
>
> Admin mencocokkan bukti dengan deskripsi barang. Kalau cocok, admin menandai **Barang Dikembalikan**.
>
> Ada dua hal yang terjadi otomatis: semua klaim pada laporan ini berubah menjadi **Disetujui**, dan laporan masuk ke status **Barang Dikembalikan**.
>
> Penting: laporan yang selesai **tidak dihapus otomatis**. Kami menyimpannya sebagai **arsip** — untuk riwayat, bukti, dan statistik. Tombol hapus hanya dipakai untuk laporan **spam, duplikat, atau tidak valid**, dan itu pun manual oleh admin."

### 3.5 Info penemuan & mediasi kontak (30 detik)

**[LAYAR: detail laporan hilang CLF-2026-0006 → bagian "Info penemuan dari pengguna"]**

> "Kalau tadi ada pengguna yang menekan **Saya Menemukan Barang Ini**, datanya muncul di sini — bukan di halaman publik.
>
> Jadi alurnya: penemu mengirim info → admin melihat kontak penemu dan kontak pelapor → admin memverifikasi → admin menghubungkan keduanya lewat **WhatsApp atau Gmail**. **Tidak ada kontak yang bocor ke publik, dan tidak ada klaim tanpa verifikasi.**"

### 3.6 Fitur pendukung (25 detik)

**[LAYAR: scroll dashboard — chart, antrean, aktivitas]**

> "Dashboard juga punya **chart distribusi kategori**, **antrean verifikasi**, dan **aktivitas terbaru** — sekarang memakai feed admin, bukan feed pengguna.
>
> Di layar ponsel, tabel berubah menjadi **daftar kartu** supaya tetap nyaman dipakai.
>
> Untuk demo, ada tombol **Reset data demo** yang mengembalikan 12 laporan awal."

### 3.7 Pemisahan peran (20 detik)

**[LAYAR: buka `/` di tab publik]**

> "Satu hal terakhir soal peran. Karena admin juga bisa melihat situs sebagai pengguna, kami tambahkan penanda: saat admin login, muncul strip **'Mode Admin aktif'** dengan tautan langsung ke dashboard.
>
> Jadi tidak ada kebingungan: tampilan publik tetap publik, tetapi admin selalu tahu sedang di mode apa."

### 3.8 Penutup segmen (10 detik)

> "Ringkasnya, admin adalah gerbang verifikasi: memeriksa laporan, menghubungkan pihak yang cocok, dan menjaga arsip tetap rapi.
>
> Saya kembalikan ke Bimo untuk penutup."

---

## 4. Penutup — Bimo (30 detik)

**[LAYAR: kembali ke landing page atau slide ringkasan]**

> "Jadi tiga hal yang ingin kami tinggalkan:
>
> 1. **Masalahnya nyata** — informasi barang hilang tersebar dan tidak terverifikasi.
> 2. **Solusinya satu alur** — lapor, verifikasi admin, klaim dengan bukti, serahkan, arsipkan.
> 3. **Privasinya dijaga** — kontak pelapor tidak pernah tampil publik; admin yang memediasi.
>
> Prototipe ini masih memakai data dummy. Tahap berikutnya adalah **backend Express + PostgreSQL**, autentikasi yang aman, upload file, dan deploy.
>
> Terima kasih. Kami siap menerima pertanyaan."

---

## 5. Antisipasi Pertanyaan (Q&A)

| Pertanyaan | Jawaban singkat |
| --- | --- |
| Datanya tersimpan permanen? | Belum. Masih `localStorage`, hilang jika data browser dibersihkan. Tahap 2 pindah ke PostgreSQL. |
| Bagaimana mencegah klaim palsu? | Klaim wajib bukti kepemilikan, diperiksa admin, dan kontak tidak dibuka ke publik. |
| Kenapa kontak pelapor tidak ditampilkan? | Privasi dan keamanan. Kalau dibuka, rawan penipuan/penyalahgunaan. Admin jadi perantara. |
| Kenapa laporan selesai tidak dihapus? | Sebagai arsip, bukti, dan statistik. Hapus manual hanya untuk spam/duplikat/tidak valid. |
| Bedanya "Ajukan Klaim" dan "Saya Menemukan Barang Ini"? | Klaim = pemilik mengklaim barang temuan. Info penemuan = penemu melaporkan barang hilang milik orang lain. |
| Kenapa pakai CSS murni, bukan Tailwind? | Build ringan, kontrol penuh, tidak perlu konfigurasi tambahan, mudah dipindah nanti. |
| Login admin aman? | Untuk demo masih kredensial statis. Produksi: bcrypt, JWT httpOnly, rate limit, audit log. |
| Notifikasinya real-time? | Saat ini lokal dan tersinkron antar-tab. Tahap 2 bisa polling atau SSE. |
| Apakah bisa dipakai tanpa internet? | Bisa, karena frontend dan data dummy lokal. Setelah backend, butuh koneksi ke server. |
| Siapa yang mengerjakan apa? | Bimo: arah produk & UI; Natan: alur pengguna & tampilan; Alfandi: dashboard admin. Rencana tahap berikutnya ada di `TASKS.md`. |

---

## 6. Cheat Sheet Alur Demo (tempel di dekat laptop)

```
1. /                        → landing
2. /barang                  → cari "dompet", filter
3. /barang/CLF-2026-0011    → detail ditemukan → Ajukan Klaim
4. /barang/CLF-2026-0006    → detail hilang → Saya Menemukan Barang Ini
5. /lapor?tipe=hilang       → kirim kosong (validasi) → isi → sukses (ID)
6. /admin/login             → admin@usu.ac.id / admin123
7. /admin                   → tab Menunggu Verifikasi → Laptop Asus ROG → Verifikasi
8. /admin                   → tab Dalam Proses Klaim → Dompet Kulit Hitam → Barang Dikembalikan
9. /admin                   → detail Headphone Sony → Info penemuan
10. /                       → strip "Mode Admin aktif"
```

**Kalau ada yang macet:** refresh halaman. **Kalau masih macet:** pindah ke screenshot, lanjut bicara, jangan mengetik di depan penguji.

---

## 7. Catatan Kecil

- Sebut angka statistik sambil menunjuk layar, jangan menghafal jumlahnya — data demo bisa berubah setelah pengujian.
- Jangan membuka DevTools atau `localStorage` saat presentasi.
- Akhiri dengan **Reset data demo** supaya penguji berikutnya mendapat kondisi bersih.
- Jika waktu dipotong, bagian yang boleh dilewati: filter daftar barang, penolakan laporan, dan chart dashboard.
