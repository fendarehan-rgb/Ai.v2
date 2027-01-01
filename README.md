# The Garden of Memories

Template ucapan ulang tahun berbentuk scrapbook. Tampilan, musik bawaan, dan navigasi berjalan di browser. Jawaban Yes atau No hanya mengubah tampilan di perangkat penerima. Website tidak menyimpan pilihan atau mengirim notifikasi.

## Personalisasi

Edit [config.json](config.json) sebelum membagikan website. Simpan setiap pesan sebagai teks dalam tanda kutip. Gunakan `\n` untuk baris baru dan `\n\n` untuk paragraf baru.

| Kolom | Isi |
| --- | --- |
| `name`, `age`, `sender` | Nama panggilan penerima, usia opsional, dan nama pengirim |
| `greeting`, `letter`, `prayer` | Ucapan setelah lilin padam, isi surat, dan doa |
| `photos` | Daftar foto sesuai urutan album. Tiap foto memakai `src` untuk lokasi berkas dan `caption` untuk keterangan |
| `giftMessage`, `closing` | Pesan di bawah buket lili dan ucapan saat buku ditutup |
| `confession` | **Isi sendiri**, termasuk pertanyaan untuk tombol Yes dan No. Selama kosong, halaman hanya menampilkan hiasan dan tombol jawaban |
| `yesMessage`, `noMessage` | Penutup setelah jawaban. Pesan Yes boleh kosong |
| `music` | `"original"` untuk musik kotak musik bawaan, `""` untuk senyap, atau lokasi audio milikmu seperti `"assets/musik.mp3"` |

Masukkan foto ke folder `photos/` lalu ubah isi daftar. Misalnya `{"src":"photos/piknik.jpg","caption":"Piknik sore itu"}`. Foto persegi paling cocok untuk bingkai. Empat foto awal adalah ilustrasi contoh. Foto yang gagal dimuat digantikan ilustrasi taman.

Konfigurasi dan foto dapat dibaca oleh pengunjung situs. Halaman error hanya efek kejutan. Hindari memasukkan informasi pribadi yang tidak ingin kamu bagikan.

## Jalankan

Gunakan `npm run dev` dengan npm dan Python 3, atau jalankan `python3 -m http.server --bind 127.0.0.1 4173` di folder proyek. Buka `http://127.0.0.1:4173/`. Gunakan server HTTP agar browser bisa memuat konfigurasi.

Untuk hosting statis, salin `index.html`, `config.json`, serta folder `src/`, `assets/` dan `photos/` dengan struktur yang sama. Tidak ada langkah build. Semua aset dan font dimuat secara lokal.

## Coba kedua alur

1. Buka buku, sentuh lilin, geser album atau gunakan panah. Buka surat, doa, dan hadiah. **Simpan buket** mengunduh gambar PNG utuh.
2. Tutup buku. Setelah tiga detik, simulasi error muncul. Tekan **Refresh** atau muat ulang tab yang sama untuk masuk ke taman malam. Muat ulang lagi untuk mengulang dari awal.
3. **Yes** memulai perayaan. Hati muncul setelah delapan detik dan tombol ulang tersedia setelah dua belas detik. **No** berpindah tiga kali lalu mengakhiri alur pada ketukan keempat. Dengan keyboard atau pengaturan pengurangan gerakan, No langsung berfungsi dan animasi panjang dilewati.

## Gambar dan pengujian

Karya buket dan hati dibuat dengan skrip unggahan yang mencantumkan kredit **diamondart.dev**. PNG sudah tersedia di `assets/`. Untuk merender ulang saja, pasang NumPy dan Pygame 2.6.1 serta font DejaVu Sans, Noto Sans CJK, Noto Sans Thai, dan Noto Sans Devanagari. Jalankan `python3 tools/render.py`. Font antarmuka disertakan bersama lisensinya di `assets/fonts/`.

Untuk menguji template contoh, jalankan server, pasang paket Python `playwright` dan Chromium, lalu jalankan `python3 tests/flow.py`. Uji memakai konfigurasi foto dan musik bawaan. Gunakan variabel `GARDEN_URL` bila alamat server berbeda.
