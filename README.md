# Game Time Guardian

Chrome extension untuk membatasi durasi akses ke situs game yang dipilih. Timer hanya berjalan saat salah satu situs tersebut terbuka di tab aktif pada jendela Chrome yang sedang difokuskan. Berpindah ke tab atau situs lain menjeda hitungan.

## Pasang di Chrome

1. Buka `chrome://extensions`.
2. Aktifkan **Developer mode**.
3. Pilih **Load unpacked** lalu pilih folder proyek ini.
4. Buka menu extension **Game Time Guardian** untuk melihat timer dan mengaktifkan atau menonaktifkannya.
5. Pilih **Kelola situs & durasi** untuk membuka halaman admin.

Halaman admin menampilkan ringkasan status, batas sesi, dan situs terdaftar. Tambahkan atau hapus situs, pilih durasi dan maksimum sesi harian (1, 5, 6, 8, 10, 25, atau 50), lalu tekan **Simpan aturan**. Hitungan sesi hari ini dapat dilihat dan direset dari halaman yang sama. Daftar awal memuat `crazygames.com` dan `playgama.com`. Subdomain otomatis ikut cocok; `example.com` juga mencocokkan `www.example.com`.

Saat pertama mengatur situs, pilih **Aktifkan timer di situs** lalu izinkan akses untuk domain yang dipantau pada dialog Chrome. Banner kecil dengan sisa waktu akan tampil di halaman situs tersebut. Jika izin ditolak, batas waktu dan pengalihan saat waktu habis tetap berjalan, tetapi banner di halaman tidak ditampilkan.

## Perilaku

- Timer default 15 menit dan dapat diubah dari 1 sampai 60 menit melalui halaman admin.
- Maksimum sesi default 5 kali per hari untuk seluruh situs terpantau. Setiap sesi timer baru dihitung satu kali; setelah batas tercapai, situs terpantau dialihkan ke halaman peringatan sampai hari berikutnya atau hitungan direset.
- Timer akumulatif untuk situs yang dipantau, dan dijeda ketika tab tidak aktif atau browser kehilangan fokus.
- Reload halaman atau berpindah antar domain terpantau tidak menghentikan sesi; membuka domain yang tidak terdaftar menjeda timer.
- Menutup jendela Chrome tempat sesi dimulai mereset timer. Saat Chrome dibuka kembali, sesi dimulai lagi dari awal ketika situs terpantau dibuka.
- Banner pada situs terdaftar menunjukkan bahwa timer berjalan dan sisa waktu sesi.
- Saat batas tercapai, tab game aktif dialihkan ke halaman waktu habis. Tombol **Oke** membawanya ke beranda extension dengan tautan situs yang diatur.
- Mematikan extension menghentikan timer. Situs selain domain yang terdaftar tidak dipengaruhi.
- Menyimpan perubahan aturan akan mengatur ulang hitungan sesi yang sedang berjalan.

Extension Chrome tidak dapat membuat dialog sistem/browser yang benar-benar tak bisa ditutup, mencegah pengguna menonaktifkannya, atau membatasi aplikasi lain. Untuk pembatasan yang tidak mudah dilewati, gunakan akun Chrome/OS terkelola dan kebijakan administrator perangkat.