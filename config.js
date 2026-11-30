/*
 * Pengaturan HALO-FTT
 * File ini ikut dipublikasikan ke GitHub Pages, jadi JANGAN menaruh kata sandi asli di sini.
 */
window.HALO_CONFIG = {
  // MODE PRODUKSI: tempel URL Web App Google Apps Script (berakhiran /exec).
  // Contoh: 'https://script.google.com/macros/s/AKfycb.../exec'
  // Bila dikosongkan, aplikasi berjalan dalam MODE UJI: data hanya tersimpan di peramban
  // masing-masing pengguna dan TIDAK terpusat. Jangan dipakai untuk layanan sungguhan.
  SHEETS_URL: '',

  // Akun admin untuk MODE UJI saja (diabaikan saat SHEETS_URL terisi).
  // Akun admin produksi diatur di Apps Script (Script Properties: ADMINS), bukan di sini.
  LOCAL_ADMIN: { demo: 'demo-1234' }
};
