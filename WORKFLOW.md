# SOP Produksi Demo Kafe (hanvisuals Demo-Factory)

Panduan standar bagi Agy untuk memproduksi demo website kafe baru dalam 5 sampai 10 menit dari bahan mentah menjadi halaman live di GitHub Pages + draf DM Instagram.

---

## Ringkasan Alur (6 Langkah)

1. Terima input target kafe + arahan tema dari user.
2. Riset data publik kafe (mode auto-first).
3. Duplikasi `template/` ke `demos/<slug>/`.
4. Isi `demos/<slug>/cafe-data.json` + cek kontras warna.
5. Daftarkan ke `demos.json` + buat draf DM di `pitches/<slug>-dm.txt`.
6. Verifikasi lokal + push ke GitHub Pages.

---

## Langkah 1: Input & Arahan Tema

Minimal yang dibutuhkan dari user saat mulai kafe baru:
- **Nama kafe** dan **link referensi** (website kafe, Google Maps, Linktree, atau handle Instagram).
- **Tema visual pilihan user (WAJIB dari user)**: warna utama (`bg`, `surface`, `surfaceAlt`, `text`, `muted`, `accent`, `accentText`, `borderStrong`), warna band gelap (`darkBg`, `darkSurface`, `darkText`, `darkMuted`, `darkAccent`, `darkAccentText`, `darkBorderStrong`), pairing font (`display`, `body`, `googleFontsUrl`), dan radius (`card`, `button`, `input`).
  - **Aturan mutlak**: Agy dilarang memilih atau menebak tema warna/font sendiri. Jika user belum menyebutkan warna, font, atau mood tema, wajib tanyakan terlebih dahulu dan tunggu keputusan user sebelum menulis `cafe-data.json`.
- **Toggle fitur (opsional)**: beri tahu modul mana yang perlu `false` di `features`. Default seluruh 5 modul aktif (`true`).

---

## Langkah 2: Riset Data Publik (Auto-First)

1. Cari website resmi, Linktree/desty/menu online, dan profil Google Maps publik dari kafe target.
2. Kumpulkan data faktual saja:
   - Nama resmi, kota/kecamatan, alamat lengkap, jam buka, link Google Maps, handle Instagram, dan nomor WhatsApp resmi (jika tercantum publik).
   - Daftar menu asli (4 sampai 12 item representatif beserta harga dan deskripsi singkat jika tersedia).
3. **Aturan Fallback jika Diblokir**:
   - Instagram atau Google Maps kadang memblokir akses otomatis dengan login wall atau anti-bot check.
   - **Dilarang** mencoba bypass anti-bot/login wall. Segera berhenti dan minta user drop 1 sampai 3 screenshot profil/menu/highlight kafe.
4. **Aturan Kejujuran Data (Wajib)**:
   - Jangan pernah mengarang harga, jumlah ulasan, rating bintang, atau testimoni palsu.
   - Jika harga menu asli tidak ditemukan di sumber publik, tandai di `menu.subtitle` dengan kalimat jujur seperti: `"Harga berikut adalah contoh simulasi demo dan akan disesuaikan dengan daftar harga resmi kafe."`

---

## Langkah 3: Duplikasi Master Template

Salin seluruh isi `template/` ke subfolder baru `demos/<slug>/`:
- `<slug>` memakai huruf kecil kebab-case tanpa spasi (contoh: `demos/ruang-seduh/`).
- Pastikan file berikut tersalin utuh:
  - `demos/<slug>/index.html`
  - `demos/<slug>/styles.css`
  - `demos/<slug>/app.js`
  - `demos/<slug>/cafe-data.json`
- Jika ada foto asli kafe yang diberikan user, simpan di `demos/<slug>/assets/` dan arahkan `media.heroImage` atau `media.logoImage` ke `./assets/nama-file.jpg`. Jika tidak ada, pertahankan URL Unsplash terkurasi yang relevan dengan produk kafe.

---

## Langkah 4: Konfigurasi `cafe-data.json` & Cek Kontras

Edit `demos/<slug>/cafe-data.json`:
1. **`meta`**: Isi data kafe. Jika nomor WhatsApp kafe belum dipakai untuk demo atau user ingin semua klik demo mengarah ke WhatsApp hanvisuals saat testing, cek kembali kebutuhan user (default untuk demo pitching: pakai nomor WA kafe jika tersedia publik agar owner langsung melihat simulasi pesan masuk ke nomornya, atau pakai nomor placeholder yang jelas).
2. **`theme`**: Masukkan warna terang (`bg`, `surface`, `surfaceAlt`, `text`, `muted`, `accent`, `accentText`, `borderStrong`), warna band gelap (`darkBg`, `darkSurface`, `darkText`, `darkMuted`, `darkAccent`, `darkAccentText`, `darkBorderStrong`), Google Fonts URL, dan radius pilihan user.
3. **Cek Kontras WCAG AA (Wajib sebelum lanjut)**:
   Jalankan script contrast checker pada pasangan warna terang dan gelap berikut:
   ```bash
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<text>" "<bg>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<muted>" "<bg>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<muted>" "<surfaceAlt>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<accentText>" "<accent>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<borderStrong>" "<bg>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<darkText>" "<darkBg>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<darkMuted>" "<darkBg>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<darkAccentText>" "<darkAccent>"
   python "C:\Users\LENOVO\.gemini\config\plugins\antislop\skills\antislop-human\contrast-check.py" "<darkBorderStrong>" "<darkBg>"
   ```
   - Teks normal wajib minimal **4.5:1**.
   - Batas input/tombol (`borderStrong`) wajib minimal **3.0:1**.
   - Jika ada yang gagal, sesuaikan kecerahan warna bersama user sebelum lanjut.
4. **`features` (Opsi C Modular Toggle)**:
   - `interactiveMenu`: Menu filter kategori & pencarian.
   - `flavorFinder`: Rekomendasi rasa 3 langkah (*Bingung pesan apa?*).
   - `tableReservation`: Form reservasi meja ke WhatsApp.
   - `eventCalculator`: Kalkulator estimasi booking rombongan/acara.
   - `feedbackFunnel`: Simulasi QR penjaga rating (bintang 4-5 ke Maps, 1-3 ke WA owner).
   Catatan closing: ingatkan pemilik kafe bahwa kebijakan Google Maps melarang *review gating* jika dijalankan persis sama di produksi, sehingga pada versi live alur QR dapat diframing sebagai *"Kartu Masukan Pelanggan"* dengan opsi ulasan terbuka.
5. **`menu.items` & Foto Signature**: Pastikan tiap item memiliki `tags` (`taste`: `"creamy" | "bold" | "fresh" | "sweet"`, `temp`: `"iced" | "hot" | "both"`, `caffeine`: `"coffee" | "non-coffee"`) agar fitur *Flavor Finder* akurat. Item dengan `"signature": true` sebaiknya punya field `"image"` (URL Unsplash/lokal `4:3`) dan `media.ambienceImage` diisi foto suasana kafe agar bagian Signature Showcase dan Reservasi tampil maksimal.
6. **`motion` (Opsional)**: Gunakan `"enabled": true` dan `"motif"` (`"botanical-coffee"`, `"botanical"`, `"coffee"`, atau `"none"`) untuk mengatur animasi garis daun dan biji kopi saat scroll sesuai karakter kafe.

---

## Langkah 5: Daftarkan ke `demos.json` & Buat `pitches/<slug>-dm.txt`

1. Tambahkan entri baru ke `demos.json` di root repo:
   ```json
   {
     "slug": "nama-kafe",
     "name": "Nama Kafe",
     "city": "Kota",
     "themeSummary": "Nama Palet · Font Display + Body",
     "path": "./demos/nama-kafe/"
   }
   ```
2. Buat file `pitches/<slug>-dm.txt` (folder `pitches/` ada di `.gitignore` sehingga **tidak ikut ter-upload** ke GitHub Pages publik).
   Isi 2 opsi draf DM Instagram dengan gaya komunikasi **hanvisuals** (kasual, ringkas, tanpa basa-basi kaku, tanpa tanda em dash, tanpa kata buzzword AI):

   **Template Variasi 1 (Santai & Langsung):**
   ```text
   Halo tim [Nama Kafe],

   Saya Ihan dari hanvisuals. Tadi sempat lihat [sebut 1 detail spesifik kafe, misal: menu kopi susu dan area outdoor-nya di Instagram/Maps].

   Iseng bikinin konsep halaman web interaktif khusus buat [Nama Kafe], lengkap dengan menu interaktif, pencari rekomendasi rasa, dan form reservasi yang langsung nyambung ke WhatsApp:
   https://hanvisuals-co.github.io/cafe-demos/demos/[slug]/

   Boleh banget dicek lewat HP. Kalau konsepnya cocok atau ada bagian yang mau disesuaikan, kabari saja ya.
   ```

   **Template Variasi 2 (Fokus Konversi & Rating):**
   ```text
   Permisi admin/owner [Nama Kafe], salam kenal saya Ihan (hanvisuals).

   Saya buatkan prototipe gratis halaman web untuk [Nama Kafe] supaya tamu lebih gampang cek menu, hitung estimasi booking rombongan, dan reservasi meja langsung ke WA:
   https://hanvisuals-co.github.io/cafe-demos/demos/[slug]/

   Semua warna dan menunya sudah disesuaikan dengan karakter [Nama Kafe]. Silakan dicoba dulu demonya, kalau tertarik versi live di domain sendiri bisa langsung balas DM ini.
   ```

---

## Langkah 6: Verifikasi & Deploy ke GitHub Pages

1. Validasi JSON (`cafe-data.json` dan `demos.json`) bebas error sintaks dan pastikan tidak ada karakter em dash di teks UI.
2. Cek preview lokal di `http://localhost:8000/demos/<slug>/` pada ukuran desktop dan HP (pastikan tidak ada overflow horizontal dan seluruh tombol bekerja).
3. Commit dan push folder publik (`demos/`, `demos.json`, dll., dan pastikan `git status` tidak menampilkan `pitches/`):
   ```bash
   git add demos/<slug>/ demos.json
   git commit -m "Add demo for <Nama Kafe>"
   git push origin main
   ```
4. Tunggu sekitar 30 sampai 60 detik hingga GitHub Pages selesai build, lalu buka URL live `https://hanvisuals-co.github.io/cafe-demos/demos/<slug>/` sebelum mengirim DM dari `pitches/<slug>-dm.txt`.
