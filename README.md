# Medan New Year 2026 → 2027 Celebration Video

Festive nighttime New Year celebration video generator set over **Medan, Indonesia** featuring **Balai Kota Medan** (with its clock tower), **Istana Maimun**, illuminated Medan urban buildings, dynamic fireworks transitioning `"2026"` → `"2027"`, `"Happy New Year!"`, custom greeting text, upbeat synthesized audio, and 4 framed photo cards along the sky wings.

## Cara Menambahkan Foto & Pesan Kamu

1. **Taruh 4 foto kamu di folder `photos/`**:
   - `photos/photo1.jpg` (atau `.jpeg`, `.png`, `.webp`)
   - `photos/photo2.jpg`
   - `photos/photo3.jpg`
   - `photos/photo4.jpg`
2. **Edit teks & deskripsi foto di `config.json`**:
   - Ubah `"customMessage"` dari `"[MASUKKAN KATA-KATA TAMBAHAN KAMU DI SINI]"` menjadi ucapanmu sendiri.
   - Ubah `"description"` masing-masing foto (`[DESKRIPSI FOTO 1]` .. `[DESKRIPSI FOTO 4]`).
3. **Preview & Render Video MP4**:
   - Preview interaktif di browser:
     ```bash
     npm install
     npm run dev
     ```
     Lalu buka `http://127.0.0.1:4173`.
   - Render video MP4 Full HD (1920×1080 @ 30fps + audio):
     ```bash
     npm run render
     ```
     Hasil video tersimpan di `out/medan-new-year-2027.mp4`.
   - Atau jika kamu langsung push foto & perubahan `config.json` ke GitHub branch `main`, workflow **GitHub Actions** (`Render Medan New Year 2027 Video`) akan otomatis merender dan menyediakan file MP4-nya di tab **Actions → Artifacts**.
