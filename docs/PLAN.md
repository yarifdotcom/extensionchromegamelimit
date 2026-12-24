# Rencana dan Checklist

## Tujuan

Membuat extension Chrome untuk membatasi waktu bermain pada domain pilihan, dengan kontrol aktif/nonaktif, durasi yang dapat diatur, halaman jeda setelah waktu habis, dan beranda berisi tautan situs.

## Keputusan Perilaku

- Hitung waktu hanya selama situs pantauan berada di tab aktif dan jendela Chrome mendapat fokus.
- Jeda hitungan saat pengguna membuka situs lain, berpindah tab, atau berpindah aplikasi.
- Setelah waktu habis, alihkan tab game ke halaman waktu habis. Tombol konfirmasi menuju beranda extension.
- Gunakan halaman extension, bukan dialog paksa Chrome; API extension tidak menyediakan dialog sistem yang tidak dapat dilewati.
- Batasi klaim keamanan: extension dapat dinonaktifkan oleh pengguna yang memiliki kendali atas Chrome. Pembatasan kuat membutuhkan kebijakan perangkat terkelola.

## Checklist Proses

- [x] Periksa workspace dan pastikan belum ada kerangka extension.
- [x] Tetapkan perilaku timer tab aktif, jeda, dan halaman waktu habis.
- [x] Buat manifest Manifest V3 dan service worker dengan alarm persisten.
- [x] Buat popup untuk pengaturan durasi, domain, dan on/off.
- [x] Buat halaman admin khusus untuk menambah/menghapus domain dan mengatur durasi sesi.
- [x] Tambahkan pilihan durasi minimum 1 menit.
- [x] Tampilkan banner countdown pada domain terpantau menggunakan izin host opsional per daftar situs.
- [x] Pertahankan popup sebagai kontrol cepat status dan on/off, dengan tautan ke halaman admin.
- [x] Buat halaman waktu habis dan beranda tautan situs.
- [x] Tulis petunjuk pemasangan serta batasan teknis.
- [x] Validasi sintaks JavaScript dan format JSON manifest.
- [x] Simulasikan worker baru saat reload dan navigasi ke domain terpantau lain.
- [x] Simulasikan startup Chrome, pemulihan expiry lama, dan pengalihan sesi yang benar-benar habis.
- [x] Reset sesi saat jendela Chrome pemilik sesi ditutup dan mulai dari nol pada startup Chrome.
- [ ] Pasang sebagai extension unpacked dan uji alur timer di Chrome.

## Kriteria Penerimaan

- Domain di daftar memulai timer saat tabnya aktif.
- Tab atau situs lain menghentikan sementara hitungan.
- Batas waktu mengalihkan tab game ke halaman waktu habis.
- Tombol **Oke** membuka beranda yang menampilkan domain terdaftar.
- Pengaturan durasi, domain, dan status aktif/nonaktif tersimpan.

## Status

Implementasi, pemeriksaan statis, dan simulasi event navigasi selesai. Uji interaksi langsung di Chrome belum dijalankan di lingkungan ini.