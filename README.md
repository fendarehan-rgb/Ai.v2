# Medan New Year 2026 → 2027 Celebration Website

Website perayaan Tahun Baru malam hari berlatar skyline **Medan, Indonesia** — menampilkan **Balai Kota Medan** (beserta menara jamnya), **Istana Maimun**, dan gedung-gedung perkotaan Medan yang menyala di bawah langit malam berbintang dengan kembang api interaktif, transisi `"2026"` → `"2027"`, ucapan `"Happy New Year!"`, pesan kustom, audio perayaan opsional, dan 4 kartu foto berbingkai.

## Cara Menambahkan 4 Foto & Pesan Kamu

1. **Taruh 4 foto kamu ke folder `photos/`**:
   - `photos/photo1.jpg` (atau `.jpeg`, `.png`, `.webp`)
   - `photos/photo2.jpg`
   - `photos/photo3.jpg`
   - `photos/photo4.jpg`
   *(Jika salah satu foto belum ada, website otomatis menampilkan foto contoh bawaan dari `assets/samples/`.)*
2. **Edit teks ucapan & deskripsi foto di `config.json`**:
   - Ubah `"customMessage"` dari `"[MASUKKAN KATA-KATA TAMBAHAN KAMU DI SINI]"` menjadi pesanmu.
   - Ubah `"description"` pada Foto 1–4 (`[DESKRIPSI FOTO 1]` .. `[DESKRIPSI FOTO 4]`).
3. **Menjalankan Secara Lokal atau Deploy**:
   - Jalankan lokal tanpa perlu instalasi dependency apa pun:
     ```bash
     npm run dev
     ```
     Lalu buka `http://127.0.0.1:4173`.
   - **GitHub Pages / Netlify / Vercel**: Website ini 100% statis — cukup aktifkan GitHub Pages dari branch `main` folder `/` (*root*).
