# HALO-FTT | ADKESMAH BEM FTT IPB

Layanan pelaporan dan advokasi mahasiswa Fakultas Teknologi dan Teknik IPB University. Mahasiswa dapat mengirim laporan, memilih mode anonim, dan memantau perkembangan melalui kode tiket. Pengurus menangani laporan dari **Rapor Kinerja**.

## Login Admin

Untuk akun pertama, Netlify Identity memerlukan undangan ke alamat email yang berwenang. Open Manage and search for 'Identity'. Akun yang menerima undangan harus memiliki peran `admin` dan pendaftaran publik sebaiknya tidak diaktifkan.

Tautan undangan membuka halaman **Atur Kata Sandi Admin**. Setelah peran `admin` ditetapkan, muat ulang situs dari peramban yang sama. Situs akan mengaitkan akun yang telah diverifikasi dengan nama pengguna `adkesmah`. Login berikutnya memakai nama pengguna tersebut dan kata sandi baru, bukan alamat email. Penerimaan laporan dibuka setelah akun admin berhasil dikaitkan.

## Pengelolaan laporan

- Netlify Database menyimpan laporan terpusat. Data lama dari mode uji di peramban tidak dimigrasikan.
- Laporan anonim tidak menyimpan nama atau NIM. Halaman lacak hanya menampilkan kategori, status, lini masa, dan penilaian berdasarkan kode tiket.
- **Rapor Kinerja → Arsip data laporan** mendukung unduhan `.xlsx` atau salin tabel untuk dipakai di Google Sheets. Tidak ada sinkronisasi otomatis ke Google Sheets.
- Sebelum menghapus laporan, unduh cadangan. Penghapusan tidak dapat dibatalkan.

## Struktur proyek

- `public/index.html` mempertahankan antarmuka HALO-FTT.
- `src/identity.js` menangani tautan undangan dan pemulihan kata sandi.
- `netlify/server/index.ts` menerima laporan dan memeriksa sesi untuk akses admin.
- `db/schema.ts` mendefinisikan tabel, dengan migrasi di `netlify/database/migrations`.
