# KanvasingIconMall

Form hasil kunjungan kanvasing merchant Icon Mall, tersambung ke Google Spreadsheet.

## Isi form
1. Nama Merchant (sesuai plang)
2. EDC Mandiri — Ada / Tidak ada → jika **Ada**, muncul field **MID**
3. EDC Bank Lain — BCA, BRI, BNI, BSI, CIMB Niaga, Lainnya (isi manual), atau Tidak ada

## Struktur
```
index.html          halaman form
style.css           tampilan
app.js              logika form, validasi, kirim data
config.js           URL Web App Apps Script (WAJIB diisi)
apps-script/Code.gs backend untuk Google Sheets
```

## 1. Siapkan Spreadsheet
1. Buat Google Spreadsheet baru (mis. "Kanvasing Icon Mall").
2. Menu **Extensions → Apps Script**, hapus isi default, tempel isi `apps-script/Code.gs`, simpan.
3. Pilih fungsi `setup` → **Run** → izinkan akses. Sheet **Kunjungan** + header akan dibuat.
4. **Deploy → New deployment** → tipe **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Salin URL yang berakhiran `/exec`.

## 2. Sambungkan form
Buka `config.js`, ganti `PASTE_URL_WEB_APP_DI_SINI` dengan URL `/exec` tadi.

## 3. Deploy ke GitHub Pages
```bash
git init
git add .
git commit -m "Form kanvasing Icon Mall"
git branch -M main
git remote add origin https://github.com/<username>/KanvasingIconMall.git
git push -u origin main
```
Lalu di repo: **Settings → Pages → Branch: main / root → Save**.
Form bisa dibuka di `https://<username>.github.io/KanvasingIconMall/`.

## Catatan
- Jika kode `Code.gs` diubah, lakukan **Deploy → Manage deployments → Edit → Version: New version** agar URL tetap sama.
- MID disimpan sebagai teks supaya angka nol di depan tidak hilang.
