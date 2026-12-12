# KanvasingIconMall

Form hasil kunjungan kanvasing merchant multi-mall (ICON MALL, ICON 21, LIVING WORLD, DUTA PLAZA, TSM, THE SIRA, RAMAYANA, PLAZA RENON), tersambung ke Google Spreadsheet + Google Drive (foto), dengan tombol report WhatsApp per baris.

## Alur
Saat dibuka, muncul layar **Pilih Lokasi Mall** (mall terakhir ditandai). Setelah dipilih, form tampil dengan tombol **Ganti Mall**.
Link langsung ke mall tertentu juga bisa: `index.html?mall=ICON%2021`.

## Isi form
1. Nama Merchant (sesuai plang)
2. EDC Mandiri — Ada / Tidak ada → jika **Ada**, muncul field **MID**
3. EDC Bank Lain — BCA, BRI, BNI, BSI, CIMB Niaga, Lainnya (isi manual), atau Tidak ada
4. Foto Merchant — **wajib terlihat Nama Toko / Nama Tenant** (dikompres otomatis ±1600px)

## Struktur
```
index.html          halaman form
report.html         halaman report WA per baris (foto + caption)
style.css           tampilan
app.js              logika form, validasi, kompres foto, kirim data
config.js           URL Web App Apps Script (WAJIB diisi)
apps-script/Code.gs backend Google Sheets + Drive
```

## Kolom di sheet "Kunjungan"
Timestamp · ID · Mall · Nama Merchant · EDC Mandiri · MID · EDC Bank Lain · Foto (link) · Caption WA · **Report WA (tombol)** · Perangkat · File ID (tersembunyi)

Foto disimpan di folder Drive **"Kanvasing Mall - Foto"**, dengan subfolder per mall (dibuat otomatis). Gunakan filter di kolom **Mall** untuk melihat per lokasi.

## Menambah / mengubah mall
Ubah daftar `MALLS` di **`config.js`** dan di **`apps-script/Code.gs`** (harus sama persis), lalu deploy ulang Apps Script (New version).

## 1. Siapkan Spreadsheet
1. Buat Google Spreadsheet baru. **File → Settings → Time zone: (GMT+08:00) Makassar** agar caption memakai WITA.
2. **Extensions → Apps Script**, hapus isi default, tempel `apps-script/Code.gs`, simpan.
3. Pilih fungsi `setup` → **Run** → izinkan akses (Sheets + Drive).
4. **Deploy → New deployment** → **Web app**, Execute as: **Me**, Who has access: **Anyone** → salin URL `/exec`.

## 2. Sambungkan form
Isi `config.js` dengan URL `/exec` tadi.

## 3. Deploy ke GitHub Pages
```bash
git init
git add .
git commit -m "Form kanvasing Icon Mall"
git branch -M main
git remote add origin https://github.com/<username>/KanvasingIconMall.git
git push -u origin main
```
Repo → **Settings → Pages → Branch: main / root → Save**.

## 4. Aktifkan tombol Report WA
1. Di `Code.gs`, isi:
   `const REPORT_PAGE_URL = "https://<username>.github.io/KanvasingIconMall/report.html";`
2. Simpan → **Deploy → Manage deployments → Edit (✏️) → Version: New version → Deploy** (URL tetap sama).
3. Buka ulang spreadsheet → menu **📤 Report WA → Perbarui semua link Foto & Report** (untuk baris yang sudah ada).

## Cara report ke WhatsApp
- **Per baris:** klik **📤 Kirim WA** di kolom "Report WA" → halaman report terbuka.
  - HP: tombol **Kirim ke WhatsApp** membagikan foto + caption langsung (caption juga otomatis tersalin sebagai cadangan).
  - Laptop: **Copy Foto** → paste di WA Web, lalu **Copy Caption** → paste.
- **Desktop di Sheets:** pilih baris → menu **📤 Report WA → Salin caption baris terpilih** (dialog foto + tombol Copy Caption).
- Kolom **Caption WA** juga bisa disalin langsung dari sel.

## Catatan
- Setiap kali `Code.gs` diubah, deploy ulang dengan **New version**.
- Jika sebelumnya sudah ada sheet "Kunjungan" versi lama (tanpa kolom foto), hapus/ganti nama sheet itu agar header baru dibuat.
- Link report memakai ID acak per baris, bukan nomor baris.
