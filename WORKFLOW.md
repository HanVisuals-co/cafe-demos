# SOP Produksi Demo Kafe (hanvisuals Demo-Factory)

Panduan standar untuk agent yang memproduksi demo website kafe, mulai dari kafe target sudah dipilih sampai halaman live di GitHub Pages dan draf DM siap kirim.

Contoh acuan yang sudah jadi dan disetujui user: `demos/labore-coffee-eatery/` (live: https://hanvisuals-co.github.io/cafe-demos/demos/labore-coffee-eatery/).

---

## Ringkasan Alur (9 Langkah)

1. Pelajari estetika kafe dari feed Instagram-nya, lalu ajukan tema ke user.
2. Riset data publik: alamat, jam, kontak, dan **menu lengkap** dari buku menu.
3. Ambil foto asli dari Instagram kafe (setelah user setuju), crop, simpan di `assets/`.
4. Duplikasi `template/` ke `demos/<slug>/`, lalu buat override khusus demo.
5. Isi `cafe-data.json` dan cek kontras.
6. Terapkan standar desain hanvisuals (lihat daftar di Langkah 6).
7. Verifikasi lokal di desktop dan HP.
8. Daftarkan ke `demos.json`, buat draf DM, update status target.
9. Push ke GitHub Pages setelah user setuju, cek URL live.

---

## Langkah 1: Pelajari Estetika Kafe dan Ajukan Tema

1. Minta user login Instagram di browser bila perlu. **Dilarang** bypass login wall atau anti-bot; kalau terblokir, minta user kirim screenshot.
2. Buka 10 sampai 15 postingan terbaru dan catat:
   - **Warna**: latar foto, warna produk, aksen. Ambil sampel warna dari foto dengan PIL (`D:\Tools\Python313\python.exe -I`), jangan menebak dari mata.
   - **Grading**: gelap/terang, hangat/dingin, kontras.
   - **Font dan wordmark**: tulis wordmark persis, termasuk diakritik (contoh: `LABORĖ` dengan titik di atas E, bukan È). Cari padanan Google Fonts yang paling dekat.
   - **Layout feed**: foto produk di latar hitam, teks tipis lebar, dsb.
3. Ajukan tema ke user (palet, font, mood) dengan alasan dari feed. **Aturan mutlak: tunggu persetujuan user** sebelum menulis `cafe-data.json`. Agent dilarang memutuskan tema sendiri.
4. Kalau feed kafe gelap, seluruh halaman ikut gelap (bukan hanya hero). Isi token terang dan token `dark*` dengan nilai gelap yang sama.

---

## Langkah 2: Riset Data Publik

1. Mulai dari link di bio IG (Linktree, menu online seperti AnyFlip, website). Ambil:
   - Nama resmi, alamat lengkap, jam buka, link Google Maps (dan link review Maps jika ada), handle IG, nomor WhatsApp resmi jika tercantum publik.
2. **Menu lengkap, bukan sampel.** Salin semua item dari buku menu kafe: nama, harga, deskripsi singkat, dan pembagian kategori **mengikuti buku menunya** (contoh Labore: Classic 25, Barista Signature, Sweet Ice Coffee, Manual Brew, Coffee Canned, Non Coffee, Fresh n Fun, Tea & Matcha, Main Course, Noodle & Pasta, Wings & Fries, Snack, Pastry & Dessert).
   - Kalau buku menu tidak bisa diunduh, minta user kirim screenshot tiap halaman.
   - Item dengan beberapa harga (ukuran, topping): `price` = harga terendah, varian lain ditulis di `description`.
   - Promo dari postingan IG (misal bundle pagi) boleh masuk, sebut sumbernya ke user.
3. **Aturan kejujuran data (wajib)**: jangan mengarang harga, rating, jumlah ulasan, atau testimoni. Angka simulasi (misal paket acara) wajib diberi label simulasi di teks UI.

---

## Langkah 3: Foto Asli dari Instagram

1. Tanyakan ke user sebelum mengunduh. Jangan pakai foto stok Unsplash untuk hero atau objek utama; user menolak tampilan generik.
2. Unduh per postingan (sekitar 1080px):
   ```bash
   curl -sL -A "Mozilla/5.0" "https://www.instagram.com/p/<shortcode>/media/?size=l" -o <file>.jpg
   ```
   Simpan unduhan mentah di folder kerja terpisah dulu, baru hasil crop ke `demos/<slug>/assets/`.
3. Crop dengan PIL untuk membuang watermark, teks, dan ruang kosong. Kebutuhan minimal:
   - Foto hero (produk andalan di latar gelap).
   - Satu foto "objek" produk ikonik untuk section setelah hero (contoh Labore: cromboloni dark chocolate).
   - Foto suasana/interior untuk section Reservasi (`media.ambienceImage`).
   - 3 foto untuk kartu Signature (item dengan `"signature": true` wajib punya `"image"`).

---

## Langkah 4: Duplikasi Template dan Override Khusus Demo

1. Salin `template/` ke `demos/<slug>/` (`<slug>` kebab-case, contoh `labore-coffee-eatery`).
2. **Jangan ubah `template/`.** Semua gaya khusus kafe masuk ke file override di folder demo:
   - `demos/<slug>/<nama>.css`, di-link setelah `styles.css`.
   - `demos/<slug>/<nama>.js`, dimuat dengan `defer` (animasi scroll, section rail).
3. Edit kecil di `demos/<slug>/app.js` dan `index.html` boleh, misalnya:
   - `meta.wordmark` + `meta.wordmarkSub` untuk wordmark dua baris.
   - `hero.headlineParts` untuk headline dengan bobot campuran (`{"t": "ultimate WFC", "b": true}`).
   - Kategori menu tanpa tab "Semua" (halaman mulai di kategori pertama; pencarian tetap mencari semua menu).
4. **Setiap selesai mengedit `app.js` dengan script/regex, bandingkan dengan template:**
   ```bash
   diff <(sed 's/\r//' template/app.js) <(sed 's/\r//' demos/<slug>/app.js)
   node --check demos/<slug>/app.js
   ```
   Pernah terjadi regex menghapus kode sukses form reservasi tanpa error sintaks. Diff wajib hanya berisi perubahan yang disengaja.

---

## Langkah 5: Konfigurasi `cafe-data.json` dan Cek Kontras

1. `meta`, `theme`, `media`, `hero`, `menu`, `reservation`, `eventCalculator`, `feedbackFunnel` diisi dari Langkah 1 sampai 3.
2. Tiap item menu wajib punya `tags` untuk fitur *Bingung pesan apa?*: `taste` (`creamy|bold|fresh|sweet`), `temp` (`iced|hot|both`), `caffeine` (`coffee|non-coffee`). Untuk menu besar, tulis data lewat script Python dengan assert (id unik, jumlah signature benar) daripada mengetik JSON manual.
3. Cek kontras WCAG AA untuk pasangan teks/latar, `muted`/`bg`, `accentText`/`accent`, dan `borderStrong`/`bg` (bisa dengan PIL/rumus luminans, atau script `contrast-check.py` jika tersedia):
   - Teks normal minimal **4.5:1**, batas input/tombol minimal **3.0:1**.
4. `motion.motif`: pakai `"none"` jika motif bawaan (daun/biji kopi) tidak cocok dengan karakter kafe; animasi khusus dibuat di file override.

---

## Langkah 6: Standar Desain hanvisuals (hasil feedback user)

Terapkan semuanya kecuali user bilang lain:

- **Hero**: foto produk asli. Desktop: layout split, foto di kanan memudar ke latar. HP: foto di atas, teks di bawah di atas gradasi gelap. Teks hero kecil dan tenang.
- **Header**: wordmark persis seperti logo kafe, nav tipis huruf kapital, tombol outline (bukan blok warna).
- **Section setelah hero**: objek produk ikonik di kiri, pernyataan singkat di kanan. Foto dibuat bulat dengan tepi memudar (radial mask), plus animasi eksklusif: berputar pelan mengikuti scroll, melayang, kilau cahaya, tetesan kopi. Semua animasi mati jika `prefers-reduced-motion: reduce`.
- **Foto full-bleed**: foto suasana (misal di Reservasi) tanpa bingkai, mentok ke pinggir layar dan memudar ke latar, seperti hero.
- **Tanpa kotak-kotak**: tab kategori menu berupa teks tipis kapital dengan garis bawah aksen, satu baris yang bisa digeser; bintang rating tanpa kotak; section feedback tanpa kartu.
- **Menu ringkas**: satu kategori tampil per waktu; baris gaya buku menu (nama, garis titik-titik, harga); deskripsi maksimal 2 baris (1 baris di HP); label kategori disembunyikan karena tab sudah menyebutnya.
- **Section rail kiri** (desktop ≥1280px): garis tipis dengan titik per section; garis aksen memanjang mengikuti scroll dari titik ke titik; titik aktif membesar dan menampilkan nama section (label aktif hanya ≥1400px agar tidak menabrak teks).
- **Feedback QR meja**: bintang 4-5 ke ulasan Google Maps; bintang 1-3 menulis masukan **di website, anonim** (tanpa kolom nama/nomor, tanpa WhatsApp). Di demo pengiriman disimulasikan dengan label jelas. Versi live: kirim `{rating, message}` saja ke Google Apps Script/Google Sheet milik kafe. Ingatkan owner bahwa kebijakan Google melarang *review gating*; framing sebagai kartu masukan dengan opsi ulasan terbuka.

---

## Langkah 7: Verifikasi Lokal

1. Minta user menjalankan server di terminal (agent tidak menjalankan server sendiri jika `preview_start` ditolak):
   ```powershell
   python -m http.server 8000 --directory "D:\Han Visuals\Cafe Demo"
   ```
2. Buka `http://localhost:8000/demos/<slug>/?v=<angka>` (ganti angka untuk memaksa reload).
3. Jika panel browser agent tersembunyi, animasi CSS tidak berjalan sehingga konten tampak kosong. Untuk screenshot, suntikkan style:
   ```css
   .hero-location,.hero-headline,.hero-actions,[data-reveal]{opacity:1!important;transform:none!important;animation:none!important}
   ```
4. Cek di **1440x900** dan **375x812 (mobile)**:
   - `document.documentElement.scrollWidth === innerWidth` (tidak ada geser horizontal).
   - Semua section gelap/terang sesuai tema, teks terbaca.
   - Klik semua alur: tab menu, pencarian, *Bingung pesan apa?*, form reservasi, kalkulator acara, rating 1-3 (kirim anonim) dan 4-5 (link Maps), titik section rail.
   - Kembalikan viewport ke preset desktop setelah selesai.
5. Sampaikan ke user bagian yang belum terverifikasi (misal gerakan animasi saat panel tersembunyi).

---

## Langkah 8: Registrasi, Draf DM, Status Target

1. Tambahkan entri ke `demos.json`:
   ```json
   {
     "slug": "nama-kafe",
     "name": "Nama Kafe",
     "city": "Kota",
     "themeSummary": "Nama Palet · Font Display + Body",
     "path": "./demos/nama-kafe/"
   }
   ```
2. Buat `pitches/<slug>-dm.txt` (folder `pitches/` ada di `.gitignore`). Isi 2 variasi DM + follow-up hari ke-3 dan ke-7, mengikuti `DM_TEMPLATES.md`. Gaya hanvisuals: kasual, ringkas, sebut 1 detail spesifik dari feed kafe, tanpa em dash, tanpa buzzword AI. Ihan berbasis di **Malang**, tawarkan mampir langsung.
3. Update kolom status kafe di `MALANG_TARGETS.md`.

---

## Langkah 9: Push ke GitHub Pages

1. **Tunggu persetujuan user** sebelum push; push membuat demo publik.
2. Validasi JSON dan pastikan tidak ada em dash di teks UI.
3. Commit hanya folder demo dan `demos.json`. **Jangan** commit `DM_TEMPLATES.md`, `MALANG_TARGETS.md`, atau `pitches/` (repo publik; isinya strategi dan daftar target).
   ```bash
   git add demos/<slug>/ demos.json
   git commit -m "Add <Nama Kafe> demo (<Kota>)"
   git push origin main
   ```
4. Cek live sampai file terbaru tersaji (biasanya kurang dari 1 menit):
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://hanvisuals-co.github.io/cafe-demos/demos/<slug>/
   ```
5. DM dikirim oleh user sendiri dari `pitches/<slug>-dm.txt`. Agent tidak mengirim pesan atas nama user.
