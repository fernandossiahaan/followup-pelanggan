# Web Laporan Follow Up Pelanggan - IDKO ECO JAYA ENERGI

Template aplikasi web siap pakai untuk **GitHub Pages** (`github.io`) dengan database yang diambil langsung dari file **DASHBOARD MONITORING HARIAN FOLLOW UP STATUS ISOLIR ALL STASIUN.xlsx** (363 data pelanggan dari 6 stasiun).

## Fitur Utama
- **Desain Identik & Responsif**: Tampilan desktop dengan sidebar biru tua (`STARLITE` / `IDKO ECO JAYA ENERGI`) dan modal laporan follow up responsif di mobile.
- **Database All Stasiun (363 Pelanggan)**: St. Slawi, St. Pekalongan Kota, St. Pekalongan Kab, St. Balapulang, St. Margasari, dan St. Butuh.
- **Filter & Pencarian**: Filter per stasiun, filter kategori (`Suspend`, `Ready to Dismantle`, `Dismantled`, `Hasil Follow Up`), serta pencarian nama/ID/nomor HP.
- **Form Laporan Follow Up Interaktif**:
  - Link WhatsApp otomatis pada Nomor HP pelanggan.
  - Upload **Screenshot chat** (Wajib).
  - Kamera depan **Selfie petugas** & kamera belakang **Foto rumah** (Opsional) dengan **watermark tanggal, jam, dan koordinat GPS otomatis**.
  - Simpan laporan langsung di browser (`localStorage`).
- **Download Excel/CSV per Stasiun**: Ekspor data hasil filter langsung ke file CSV yang dapat dibuka di Excel.

## Cara Deploy ke GitHub Pages
1. Buat repository baru di GitHub (misalnya `followup-pelanggan`).
2. Upload seluruh file dalam folder ini:
   - `index.html`
   - `style.css`
   - `app.js`
   - `data.js`
   - `README.md`
3. Buka **Settings** → **Pages**.
4. Pada bagian **Build and deployment** → **Branch**, pilih `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu beberapa saat, web Anda akan aktif di `https://<username>.github.io/followup-pelanggan/`.
