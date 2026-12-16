// ---------------------------------------------------------------------------
// Data dummy untuk prototype Campus Lost and Found.
// Seluruh data di bawah ini hanya untuk keperluan demo tahap 1 (frontend).
// ---------------------------------------------------------------------------

export const CATEGORIES = [
  'Elektronik',
  'Dompet & Tas',
  'Kunci',
  'Dokumen',
  'Pakaian',
  'Aksesori',
  'Lainnya',
]

export const LOCATIONS = [
  'Fakultas Kedokteran',
  'Fakultas Kedokteran Gigi',
  'Fakultas Keperawatan',
  'Fakultas Farmasi',
  'Fakultas Kesehatan Masyarakat',
  'Fakultas Psikologi',
  'Fakultas Matematika dan Ilmu Pengetahuan Alam (FMIPA)',
  'Fakultas Teknik',
  'Fakultas Ilmu Komputer dan Teknologi Informasi',
  'Fakultas Pertanian',
  'Fakultas Kehutanan',
  'Fakultas Hukum',
  'Fakultas Ekonomi dan Bisnis',
  'Fakultas Ilmu Sosial dan Ilmu Politik',
  'Fakultas Ilmu Budaya',
  'Fakultas Vokasi',
]

// Opsi khusus di form: pengguna menuliskan lokasi sendiri.
export const CUSTOM_LOCATION = 'Lainnya'

export const STATUS = {
  PENDING: 'MENUNGGU_VERIFIKASI',
  VERIFIED: 'TERVERIFIKASI',
  CLAIMING: 'DALAM_PROSES_KLAIM',
  RETURNED: 'BARANG_DIKEMBALIKAN',
  REJECTED: 'DITOLAK',
}

export const STATUS_META = {
  [STATUS.PENDING]: {
    label: 'Menunggu Verifikasi',
    short: 'Menunggu',
    tone: 'amber',
    description: 'Laporan sedang ditinjau oleh admin.',
  },
  [STATUS.VERIFIED]: {
    label: 'Terverifikasi',
    short: 'Terverifikasi',
    tone: 'blue',
    description: 'Laporan valid dan sudah dipublikasikan.',
  },
  [STATUS.CLAIMING]: {
    label: 'Dalam Proses Klaim',
    short: 'Proses Klaim',
    tone: 'purple',
    description: 'Ada pengajuan klaim yang sedang diverifikasi.',
  },
  [STATUS.RETURNED]: {
    label: 'Barang Dikembalikan',
    short: 'Dikembalikan',
    tone: 'green',
    description: 'Barang sudah diserahkan kepada pemiliknya.',
  },
  [STATUS.REJECTED]: {
    label: 'Ditolak',
    short: 'Ditolak',
    tone: 'red',
    description: 'Laporan tidak memenuhi kriteria dan tidak dipublikasikan.',
  },
}

export const STATUS_ORDER = [
  STATUS.PENDING,
  STATUS.VERIFIED,
  STATUS.CLAIMING,
  STATUS.RETURNED,
  STATUS.REJECTED,
]

export const PUBLIC_STATUSES = [STATUS.VERIFIED, STATUS.CLAIMING, STATUS.RETURNED]

export const TYPE_META = {
  hilang: { label: 'Barang Hilang', short: 'Hilang', tone: 'rose' },
  ditemukan: { label: 'Barang Ditemukan', short: 'Ditemukan', tone: 'green' },
}

// Kredensial demo admin (prototype). Pada tahap backend, autentikasi akan
// menggunakan hash password (bcrypt) dan JWT — bukan perbandingan teks biasa.
export const DEMO_ADMIN = {
  email: 'admin@usu.ac.id',
  password: 'admin123',
  name: 'Admin Lost & Found',
}


export const mockReports = [
  {
    id: 'CLF-2026-0012',
    name: 'Dompet Kulit Hitam',
    type: 'ditemukan',
    category: 'Dompet & Tas',
    icon: 'wallet',
    tone: 2,
    location: 'Perpustakaan USU',
    date: '2026-11-28',
    reportedAt: '2026-11-28T09:20:00+07:00',
    status: STATUS.CLAIMING,
    description:
      'Ditemukan dompet kulit hitam berisi KTM, kartu ATM BCA, dan uang tunai sekitar Rp150.000 di meja lantai 2 perpustakaan dekat rak ekonomi. Ada gantungan kunci kecil berbentuk kucing. Saat ini disimpan oleh petugas perpustakaan.',
    reporter: { name: 'Rani Siregar', nim: '220901077', faculty: 'FISIP' },
    contact: { phone: '081263774512', email: 'rani.siregar@students.usu.ac.id' },
    verifiedAt: '2026-11-28T14:05:00+07:00',
    claims: [
      {
        id: 'CLM-0091',
        name: 'Aulia Rahmadani',
        nim: '221402045',
        phone: '081263774512',
        proof: 'Dompet memiliki gantungan kunci kucing dan di dalamnya terdapat KTM atas nama saya.',
        createdAt: '2026-11-29T08:12:00+07:00',
        status: 'MENUNGGU_VERIFIKASI',
      },
    ],
  },
  {
    id: 'CLF-2026-0011',
    name: 'iPhone 13 Biru',
    type: 'ditemukan',
    category: 'Elektronik',
    icon: 'phone',
    tone: 3,
    location: 'Kantin Fakultas Teknik',
    date: '2026-11-30',
    reportedAt: '2026-11-30T12:40:00+07:00',
    status: STATUS.VERIFIED,
    description:
      'Ditemukan iPhone 13 warna biru dengan case transparan di meja kantin Fakultas Teknik. Layar terkunci, kondisi fisik baik. Saat ini disimpan oleh petugas kantin untuk diserahkan kepada pemilik yang dapat membuktikan kepemilikan.',
    reporter: { name: 'Bagas Pratama', nim: '210401122', faculty: 'Fakultas Teknik' },
    contact: { phone: '081377889900', email: 'bagas.pratama@students.usu.ac.id' },
    verifiedAt: '2026-11-30T15:20:00+07:00',
    claims: [],
  },
  {
    id: 'CLF-2026-0010',
    name: 'Kunci Motor Honda',
    type: 'ditemukan',
    category: 'Kunci',
    icon: 'key',
    tone: 1,
    location: 'Parkiran Kampus',
    date: '2026-11-27',
    reportedAt: '2026-11-27T17:10:00+07:00',
    status: STATUS.RETURNED,
    description:
      'Kunci motor Honda dengan gantungan kunci berbentuk huruf "R" ditemukan di area parkiran dekat Gelanggang Mahasiswa. Sudah diserahkan kepada pemilik setelah verifikasi ciri-ciri.',
    reporter: { name: 'Dimas Sitorus', nim: '200311044', faculty: 'Fakultas Teknik' },
    contact: { phone: '082166770011', email: 'dimas.sitorus@students.usu.ac.id' },
    verifiedAt: '2026-11-27T18:00:00+07:00',
    returnedAt: '2026-11-28T10:30:00+07:00',
    claims: [
      {
        id: 'CLM-0088',
        name: 'Rizky Ananda',
        nim: '221401088',
        phone: '085277665544',
        proof: 'Gantungan kunci huruf R dan ada stiker kecil di kunci cadangan.',
        createdAt: '2026-11-27T19:30:00+07:00',
        status: 'DISETUJUI',
      },
    ],
  },
  {
    id: 'CLF-2026-0009',
    name: 'Laptop Asus ROG',
    type: 'hilang',
    category: 'Elektronik',
    icon: 'laptop',
    tone: 6,
    location: 'Fasilkom-TI',
    date: '2026-11-29',
    reportedAt: '2026-11-29T20:15:00+07:00',
    status: STATUS.PENDING,
    description:
      'Laptop Asus ROG Zephyrus berwarna abu-abu gelap dengan stiker "Himpunan" di bagian punggung layar. Terakhir digunakan di Lab Jaringan lantai 3. Mohon bantuan jika menemukan.',
    reporter: { name: 'Fahri Lubis', nim: '231401077', faculty: 'Fasilkom-TI' },
    contact: { phone: '081955443322', email: 'fahri.lubis@students.usu.ac.id' },
    claims: [],
  },
  {
    id: 'CLF-2026-0008',
    name: 'KTM atas nama Rizky',
    type: 'ditemukan',
    category: 'Dokumen',
    icon: 'idcard',
    tone: 5,
    location: 'Auditorium USU',
    date: '2026-11-26',
    reportedAt: '2026-11-26T11:05:00+07:00',
    status: STATUS.VERIFIED,
    description:
      'Kartu Tanda Mahasiswa atas nama Rizky Ananda ditemukan di kursi auditorium setelah acara seminar. Kartu dalam kondisi baik dan saat ini disimpan di sekretariat acara.',
    reporter: { name: 'Siti Maharani', nim: '220901033', faculty: 'FISIP' },
    contact: { phone: '081234567890', email: 'siti.maharani@students.usu.ac.id' },
    verifiedAt: '2026-11-26T13:45:00+07:00',
    claims: [],
  },
  {
    id: 'CLF-2026-0007',
    name: 'Tumbler Corkcicle Hijau',
    type: 'hilang',
    category: 'Lainnya',
    icon: 'cup',
    tone: 4,
    location: 'Perpustakaan USU',
    date: '2026-11-24',
    reportedAt: '2026-11-24T10:00:00+07:00',
    status: STATUS.RETURNED,
    description:
      'Tumbler Corkcicle warna hijau sage dengan stiker nama "Nabila" di bagian bawah. Tertinggal di meja baca lantai 3. Alhamdulillah sudah ditemukan dan dikembalikan oleh petugas perpustakaan.',
    reporter: { name: 'Nabila Azzahra', nim: '221201055', faculty: 'Fakultas Kedokteran' },
    contact: { phone: '081122334455', email: 'nabila.azzahra@students.usu.ac.id' },
    verifiedAt: '2026-11-24T12:20:00+07:00',
    returnedAt: '2026-11-25T09:10:00+07:00',
    claims: [],
  },
  {
    id: 'CLF-2026-0006',
    name: 'Headphone Sony WH-1000XM4',
    type: 'hilang',
    category: 'Elektronik',
    icon: 'headphone',
    tone: 3,
    location: 'Fakultas Kedokteran',
    date: '2026-11-25',
    reportedAt: '2026-11-25T16:30:00+07:00',
    status: STATUS.VERIFIED,
    description:
      'Headphone Sony WH-1000XM4 warna hitam dengan case abu-abu. Terakhir dipakai di ruang tunggu gedung pendidikan Fakultas Kedokteran. Ada nama "J. Simbolon" kecil di bagian dalam headband.',
    reporter: { name: 'Joshua Simbolon', nim: '210101099', faculty: 'Fakultas Kedokteran' },
    contact: { phone: '081366554433', email: 'joshua.simbolon@students.usu.ac.id' },
    verifiedAt: '2026-11-25T18:10:00+07:00',
    claims: [],
  },
  {
    id: 'CLF-2026-0005',
    name: 'Jaket Himpunan Teknik',
    type: 'ditemukan',
    category: 'Pakaian',
    icon: 'shirt',
    tone: 4,
    location: 'Lapangan Rektorat',
    date: '2026-11-23',
    reportedAt: '2026-11-23T19:45:00+07:00',
    status: STATUS.VERIFIED,
    description:
      'Jaket himpunan berwarna navy dengan bordir nama angkatan di lengan kiri. Ditemukan di tribun lapangan setelah kegiatan olahraga. Ukuran L, kondisi bersih.',
    reporter: { name: 'Muhammad Arif', nim: '220501022', faculty: 'Fakultas Teknik' },
    contact: { phone: '081299887766', email: 'muhammad.arif@students.usu.ac.id' },
    verifiedAt: '2026-11-24T08:30:00+07:00',
    claims: [],
  },
  {
    id: 'CLF-2026-0004',
    name: 'Tas Ransel Eiger',
    type: 'hilang',
    category: 'Dompet & Tas',
    icon: 'backpack',
    tone: 1,
    location: 'Halte Bus Kampus',
    date: '2026-11-22',
    reportedAt: '2026-11-22T07:50:00+07:00',
    status: STATUS.REJECTED,
    description:
      'Tas ransel Eiger warna hitam tertinggal di halte bus kampus. Laporan ditolak karena deskripsi barang terlalu umum dan tidak ada ciri khusus yang dapat diverifikasi.',
    reporter: { name: 'Anonim', nim: '—', faculty: '—' },
    contact: { phone: '081200000000', email: 'anonim@students.usu.ac.id' },
    rejectionReason:
      'Deskripsi barang terlalu umum dan tidak menyertakan ciri khusus. Silakan buat laporan baru dengan detail yang lebih lengkap.',
    claims: [],
  },
  {
    id: 'CLF-2026-0003',
    name: 'Kacamata Minus',
    type: 'ditemukan',
    category: 'Aksesori',
    icon: 'glasses',
    tone: 2,
    location: 'Fakultas FISIP',
    date: '2026-11-21',
    reportedAt: '2026-11-21T13:25:00+07:00',
    status: STATUS.VERIFIED,
    description:
      'Kacamata minus dengan frame bulat tipis warna emas, ditemukan di ruang baca FISIP lantai 2. Ada kain microfiber di dalam case berwarna cokelat.',
    reporter: { name: 'Putri Lestari', nim: '210902044', faculty: 'FISIP' },
    contact: { phone: '081355667788', email: 'putri.lestari@students.usu.ac.id' },
    verifiedAt: '2026-11-21T15:00:00+07:00',
    claims: [],
  },
  {
    id: 'CLF-2026-0002',
    name: 'Kalkulator Casio FX-991',
    type: 'hilang',
    category: 'Elektronik',
    icon: 'calculator',
    tone: 5,
    location: 'Fasilkom-TI',
    date: '2026-11-30',
    reportedAt: '2026-11-30T21:10:00+07:00',
    status: STATUS.PENDING,
    description:
      'Kalkulator Casio FX-991EX warna hitam dengan nama "Tegar" tertulis di bagian belakang menggunakan spidol. Tertinggal di ruang C302 setelah kelas kalkulus.',
    reporter: { name: 'Tegar Pangestu', nim: '231402011', faculty: 'Fasilkom-TI' },
    contact: { phone: '082188776655', email: 'tegar.pangestu@students.usu.ac.id' },
    claims: [],
  },
  {
    id: 'CLF-2026-0001',
    name: 'Dompet BCA Cokelat',
    type: 'ditemukan',
    category: 'Dompet & Tas',
    icon: 'wallet',
    tone: 2,
    location: 'Kantin Pusat',
    date: '2026-11-19',
    reportedAt: '2026-11-19T12:00:00+07:00',
    status: STATUS.RETURNED,
    description:
      'Dompet BCA warna cokelat berisi kartu mahasiswa dan kartu debit. Ditemukan di bangku kantin pusat dan sudah diserahkan kepada pemilik setelah mencocokkan identitas.',
    reporter: { name: 'Hana Siregar', nim: '221301066', faculty: 'Fakultas Ekonomi' },
    contact: { phone: '081266778899', email: 'hana.siregar@students.usu.ac.id' },
    verifiedAt: '2026-11-19T13:15:00+07:00',
    returnedAt: '2026-11-20T11:00:00+07:00',
    claims: [],
  },
]

export const initialAdminNotifications = [
  {
    id: 'ADM-NTF-001',
    title: '2 laporan menunggu verifikasi',
    message: 'Tinjau laporan baru agar dapat tayang di pencarian publik.',
    time: '2026-12-01T09:10:00+07:00',
    read: false,
    tone: 'warning',
    link: '/admin',
  },
  {
    id: 'ADM-NTF-002',
    title: 'Klaim baru diajukan',
    message: 'Aulia Rahmadani mengajukan klaim untuk "iPhone 13 Biru".',
    time: '2026-11-30T14:05:00+07:00',
    read: false,
    tone: 'info',
    link: '/admin',
  },
  {
    id: 'ADM-NTF-003',
    title: 'Laporan baru masuk',
    message: 'Tumbler Hydro Flask Biru menunggu pemeriksaan admin.',
    time: '2026-11-30T10:22:00+07:00',
    read: true,
    tone: 'info',
    link: '/admin',
  },
]

export const initialNotifications = [
  {
    id: 'NTF-001',
    title: 'Laporan berhasil diverifikasi',
    message: 'Laporan "iPhone 13 Biru" telah diverifikasi dan dipublikasikan.',
    time: '2026-11-30T15:20:00+07:00',
    read: false,
    tone: 'success',
    link: '/barang/CLF-2026-0011',
  },
  {
    id: 'NTF-002',
    title: 'Klaim sedang ditinjau',
    message: 'Klaim untuk "Dompet Kulit Hitam" sedang diperiksa oleh admin.',
    time: '2026-11-29T08:12:00+07:00',
    read: false,
    tone: 'info',
    link: '/barang/CLF-2026-0012',
  },
  {
    id: 'NTF-003',
    title: 'Barang telah dikembalikan',
    message: 'Laporan "Kunci Motor Honda" telah selesai. Terima kasih!',
    time: '2026-11-28T10:30:00+07:00',
    read: true,
    tone: 'success',
    link: '/barang/CLF-2026-0010',
  },
]
