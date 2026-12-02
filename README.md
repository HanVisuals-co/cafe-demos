# hanvisuals Cafe Demo Factory

Repositori statis untuk menyimpan Master Template dan seluruh demo website kafe yang dibuat untuk strategi pitching *Show, Don't Tell* **hanvisuals**.

## Struktur Folder

- `template/` : Master Template (HTML, CSS, Vanilla JS, `cafe-data.json`).
- `demos/` : Subfolder hasil duplikasi per kafe (misal `demos/nama-kafe/`).
- `pitches/` : Draf DM Instagram per kafe (di-ignore Git agar tidak terpublikasi ke GitHub Pages).
- `demos.json` : Daftar demo yang tampil di halaman direktori `index.html`.
- `WORKFLOW.md` : SOP pembuatan demo kafe baru dalam 5 sampai 10 menit.

## Preview Lokal

Browser memblokir `fetch('./cafe-data.json')` jika dibuka langsung lewat `file://`. Jalankan server lokal singkat:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000/` untuk direktori atau `http://localhost:8000/template/` untuk Master Template.

## Setup GitHub Pages

1. Buat repositori baru di GitHub (misal `HanVisuals-co/cafe-demos`).
2. Hubungkan remote dan push branch `main`:
   ```bash
   git remote add origin https://github.com/HanVisuals-co/cafe-demos.git
   git add -A
   git commit -m "Initialize cafe demo factory"
   git push -u origin main
   ```
3. Buka **Settings > Pages** di GitHub, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. URL publik akan aktif di `https://hanvisuals-co.github.io/cafe-demos/demos/<nama-kafe>/`.
