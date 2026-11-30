# HALO-FTT | ADKESMAH BEM FTT IPB

Layanan pelaporan dan advokasi mahasiswa Fakultas Teknologi dan Teknik (FTT) IPB University.
Mahasiswa mengirim laporan (boleh anonim) dan melacak statusnya. Pengurus ADKESMAH mengelola laporan
lewat halaman **Rapor Kinerja** dan mengarsipkan data setiap bulan.

## Cara kerja

```
Mahasiswa / Admin  ->  GitHub Pages (index.html)  ->  Google Apps Script  ->  Google Sheets
                       tampilan, gratis               API + login admin       basis data
```

| Berkas | Fungsi |
|---|---|
| `index.html` | Seluruh tampilan dan logika aplikasi |
| `config.js` | Pengaturan: URL backend (`SHEETS_URL`) |
| `apps-script/Code.gs` | Backend. Ditempel di Google Apps Script, **bukan** dijalankan dari GitHub |

Tanpa backend, aplikasi berjalan dalam **mode uji**: data hanya tersimpan di peramban masing-masing
pengguna dan **tidak terpusat**. Mode uji hanya untuk mencoba tampilan, jangan dipakai untuk layanan sungguhan.

---

## Langkah 1: Pasang backend (Google Sheets + Apps Script)

1. Buat Google Sheet baru yang kosong, misalnya **HALO-FTT Data**.
2. Buka **Extensions → Apps Script**. Hapus isi bawaan, lalu tempel seluruh isi `apps-script/Code.gs`. Simpan.
3. Klik ikon ⚙ **Project Settings** → bagian **Script Properties** → **Add script property**:
   - Property: `ADMINS`
   - Value: `{"adkesmah":"ISI-KATA-SANDI-KUAT-ANDA"}`

   Untuk beberapa akun: `{"adkesmah":"sandi-1","ketua":"sandi-2"}`. Nama pengguna tidak peka huruf besar-kecil, kata sandi peka.
4. Kembali ke editor, pilih fungsi **`setup`** lalu **Run**. Setujui izin akses yang diminta.
   Log akan menampilkan `Siap. Akun admin terbaca.` dan lembar **Laporan** otomatis dibuat.
5. **Deploy → New deployment → ⚙ Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**

   Klik **Deploy**, lalu salin **Web app URL** (berakhiran `/exec`).
6. Uji: buka URL itu di peramban. Harus muncul `{"ok":true,"d":"HALO-FTT API aktif"}`.

> Kata sandi admin hanya ada di Script Properties. Tidak ada rahasia di repositori ini.

## Langkah 2: Hubungkan tampilan ke backend

Buka `config.js`, isi `SHEETS_URL` dengan URL dari Langkah 1:

```js
SHEETS_URL: 'https://script.google.com/macros/s/XXXXXXXX/exec',
```

Setelah terisi, banner "Mode uji" hilang dan akun `LOCAL_ADMIN` tidak dipakai lagi.

## Langkah 3: Terbitkan di GitHub Pages

1. Buat repositori baru di GitHub (misalnya `halo-ftt`), lalu unggah semua berkas ini.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Pilih branch **main** dan folder **/ (root)** → **Save**.
4. Tunggu 1 sampai 2 menit. Alamatnya: `https://NAMA-GITHUB.github.io/halo-ftt/`

## Uji di komputer sendiri

```bash
python3 -m http.server 8000
# buka http://localhost:8000
```

Mode uji: masuk admin dengan akun pada `LOCAL_ADMIN` di `config.js` (bawaan `demo` / `demo-1234`).

---

## Mengelola data bulanan

Di **Rapor Kinerja → Arsip data laporan**:

1. **Unduh Spreadsheet (.xlsx)** untuk menyimpan salinan data bulan berjalan.
2. Klik **Hapus Riwayat Data**, lalu pilih cakupan: satu bulan tertentu atau semua riwayat.
3. Secara bawaan hanya laporan berstatus **Selesai** yang dihapus. Laporan yang masih diproses tetap aman,
   kecuali Anda mencentang opsinya.
4. Tekan **Unduh cadangan** di dalam jendela, ketik `HAPUS`, lalu **Hapus Permanen**.

Tidak ada penghapusan otomatis. Penghapusan tidak dapat dibatalkan. Nomor tiket tidak pernah kembali ke awal,
sehingga kode tiket lama tidak akan menunjuk laporan baru milik orang lain.

## Keamanan dan privasi

- **Batasi akses Google Sheet** hanya untuk pengurus yang berwenang. Laporan bisa memuat isu sensitif,
  dan nama serta NIM tersimpan untuk laporan non-anonim.
- Laporan anonim tidak menyimpan nama dan NIM sama sekali (dibuang di server).
- URL Web App bersifat publik, tetapi data pribadi hanya bisa dibaca dengan token admin. Halaman publik hanya
  mendapat kategori, status, waktu, dan nilai.
- Kode tiket berurutan sehingga bisa ditebak. Orang yang menebaknya hanya melihat kategori dan status,
  tidak pernah isi laporan atau identitas.
- Login admin dikunci 10 menit setelah 5 kali gagal. Sesi admin berlaku 6 jam. Pengiriman laporan dibatasi
  30 per menit untuk mencegah spam.
- Isi laporan yang berawalan `=`, `+`, `-`, atau `@` disimpan dan disalin sebagai teks biasa, bukan rumus.
- Ganti kata sandi admin secara berkala dengan mengubah `ADMINS`.

## Memperbarui backend

Setelah mengubah `Code.gs`: **Deploy → Manage deployments → ✏ (Edit) → Version: New version → Deploy**.
URL tidak berubah. Tanpa langkah ini, perubahan kode tidak berlaku pada URL yang sudah ada.

## Pemecahan masalah

| Gejala | Penyebab umum |
|---|---|
| "Tidak dapat terhubung ke server" | *Who has access* belum **Anyone**, URL salah, atau belum menjalankan `setup` untuk memberi izin |
| "Nama pengguna atau kata sandi salah" | `ADMINS` bukan JSON valid (periksa tanda kutip ganda), atau kata sandi berbeda huruf besar-kecil |
| "Terlalu banyak percobaan gagal" | Tunggu 10 menit |
| Perubahan di GitHub belum tampil | Tunggu 1 sampai 2 menit, lalu muat ulang paksa (Ctrl+Shift+R) |
| Banner "Mode uji" masih muncul | `SHEETS_URL` di `config.js` masih kosong atau belum ter-commit |

## Catatan teknis

- Pustaka (React, Tailwind, htm, SheetJS, Lucide) dimuat dari CDN dengan versi dikunci, jadi perlu koneksi internet.
- Tailwind Play CDN memadai untuk situs sekecil ini. Untuk lalu lintas besar, pertimbangkan membangun CSS sendiri.
- Kuota gratis Google Apps Script cukup untuk skala fakultas, tetapi ada batas harian.
- Data lama dari mode uji tidak ikut pindah ke Google Sheets.
