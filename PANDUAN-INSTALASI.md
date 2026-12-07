# 📋 Panduan Instalasi NISMS
### NUFAIS Integrated School Management System — Tahap 1

Panduan ini ditulis untuk pemula. Ikuti urutannya dari atas ke bawah. Perkiraan waktu: **45–60 menit**.

**Yang Ustadz terima:**

| Berkas | Untuk apa |
|---|---|
| `Kode.gs` | Mesin aplikasi (backend), bagian 1, ditempel ke Google Apps Script |
| `Modul.gs` | Mesin aplikasi (backend), bagian 2, ditempel ke Google Apps Script |
| `appsscript.json` | Pengaturan zona waktu WIB (opsional, lihat Langkah A4) |
| `nisms.zip` | Tampilan aplikasi (frontend) yang di-upload ke GitHub Pages |
| `PANDUAN-INSTALASI.md` | Dokumen ini |

> 💡 **Akun yang dipakai:** gunakan **akun Google milik Yayasan** (bukan akun pribadi), karena semua database, folder Drive, dan email otomatis akan dimiliki akun ini.

---

## BAGIAN A — Memasang Backend (Google Apps Script)

### A1. Buat proyek
1. Buka **https://script.google.com** dengan akun Google Yayasan.
2. Klik **Proyek baru**.
3. Klik judul "Proyek tanpa judul" di kiri atas, lalu ganti menjadi **NISMS Backend**.

### A2. Tempel kode
1. Di daftar berkas sebelah kiri ada `Kode.gs`. Hapus semua isinya, lalu tempel seluruh isi berkas **Kode.gs** yang Ustadz terima.
2. Klik tanda **＋** di samping "Berkas", pilih **Skrip**, lalu beri nama `Modul`. Tempel seluruh isi **Modul.gs**.
3. Tekan **Ctrl+S** (Mac: **⌘+S**) untuk menyimpan.

### A3. Jalankan setup (SEKALI SAJA)
1. Di bilah atas, pilih fungsi **`setupNISMS`** pada menu tarik-turun, lalu klik **▶ Jalankan**.
2. Akan muncul jendela izin:
   - Klik **Tinjau izin**, lalu pilih akun Yayasan.
   - Bila muncul "Google belum memverifikasi aplikasi ini", klik **Lanjutan**, lalu **Buka NISMS Backend (tidak aman)**. Ini normal untuk aplikasi buatan sendiri.
   - Klik **Izinkan**.
3. Tunggu sampai **Log eksekusi** menampilkan `🎉 SETUP SELESAI` (sekitar 1–2 menit).

Setup otomatis membuat:
- Folder **📁 NISMS — Yayasan Nufais Ishlahul Fikri** di Google Drive
- **5 database** Google Sheets: CORE, SOP, AKADEMIK, SUPERVISI, KEPEG
- **8 template SK** (Google Docs) di folder `_Template`
- 2 unit sekolah (SDQU NUFAIS & Nufais Quran School), 15 indikator supervisi, indikator rapor per ranah, dan 5 jenis dokumen pembelajaran
- Akun pertama, yaitu email Ustadz, dengan peran **Ketua Yayasan + SDM Yayasan**
- Pengingat otomatis setiap pukul 06.00 dan backup otomatis setiap pukul 23.00

> ⚠️ **Jangan jalankan `setupNISMS` dua kali.** Fungsi ini menolak berjalan ulang demi melindungi data.

### A4. Pastikan zona waktu WIB
Klik **⚙️ Setelan proyek** (ikon roda gigi), lalu pastikan **Zona waktu = (GMT+07:00) Jakarta**. Ini penting agar jam absen dan status terlambat benar.

### A5. Deploy sebagai Web App
1. Klik **Terapkan**, lalu **Deployment baru**.
2. Klik ikon ⚙️ di samping "Pilih jenis", lalu pilih **Aplikasi web**.
3. Isi:
   - **Jalankan sebagai:** *Saya*
   - **Yang memiliki akses:** **Siapa saja** (pilih yang *bukan* "Siapa saja yang memiliki akun Google")
4. Klik **Terapkan**, lalu **SALIN URL aplikasi web** (berakhiran `/exec`).

> Pilihan "Siapa saja" diperlukan supaya tampilan di GitHub Pages bisa menghubungi server. Data tetap aman karena setiap permintaan diperiksa login dan perannya di server.

---

## BAGIAN B — Menyiapkan Frontend

### B1. Ekstrak ZIP
Klik dua kali `nisms.zip`. Akan muncul folder **`nisms`** yang berisi:
```
nisms/
├── index.html      ← harus terlihat langsung di sini
├── README.md
├── PANDUAN-INSTALASI.md
├── assets/
├── css/
└── js/
```

### B2. Isi alamat server
Buka `nisms/js/config.js` dengan **TextEdit** (Mac) atau Notepad (Windows). Ganti baris berikut:
```js
GAS_URL: 'https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOYMENT/exec',
```
dengan URL `/exec` dari Langkah A5. Sesuaikan juga alamat, telepon, dan email sekolah di berkas yang sama, lalu simpan.

> Di TextEdit, pastikan berkas disimpan sebagai **teks biasa** (menu Format → Buat Teks Biasa).

---

## BAGIAN C — Upload ke GitHub Pages (lewat Terminal Mac)

### C1. Siapkan Git & akun (sekali seumur komputer)
Buka **Terminal** (tekan ⌘+Spasi, ketik *Terminal*), lalu jalankan:
```bash
git --version
```
Bila belum terpasang, macOS akan menawarkan pemasangan; klik **Install**. Setelah itu jalankan dua baris ini:
```bash
git config --global user.name "Dede"
git config --global user.email "email-akun-github@gmail.com"
```

### C2. Buat repository
Buka github.com, klik **＋**, lalu **New repository**:
- Nama: **`nisms`**
- Pilih **Public**
- **Jangan** centang README, .gitignore, maupun license

### C3. Masuk ke folder yang BENAR
Folder yang di-upload adalah folder **`nisms`** hasil ekstrak (yang langsung berisi `index.html`). Di Terminal, ketik `cd ` (dengan spasi), **seret folder `nisms` dari Finder ke jendela Terminal**, lalu tekan Enter. Kemudian periksa isinya:
```bash
ls
```
Pastikan `index.html`, `css`, dan `js` terlihat. Bila belum terlihat, **jangan lanjut**: berarti Terminal belum berada di folder yang benar.

### C4. Kirim ke GitHub (satu per satu)
```bash
git init
git add .
git commit -m "Upload pertama NISMS"
git branch -M main
git remote add origin https://github.com/USERNAME/nisms.git
git push -u origin main
```
Saat diminta **Password**, tempelkan **Personal Access Token**, bukan password akun GitHub. Cara membuatnya: buka github.com/settings/tokens, pilih **Generate new token (classic)**, centang **repo**, lalu klik **Generate**. Ketika menempel token, layar memang tidak menampilkan apa pun; itu normal.

### C5. Aktifkan Pages
Di repository, buka **Settings → Pages**, lalu atur **Deploy from a branch**, **main**, **/(root)**. Klik **Save** dan centang **Enforce HTTPS**. Tunggu 1–2 menit sampai muncul alamat `https://USERNAME.github.io/nisms/`.

> **HTTPS wajib**, karena kamera dan GPS untuk absen hanya berfungsi di alamat `https://`.

### C6. Cara update nanti
Setiap kali mengubah berkas frontend, jalankan dari folder `nisms`:
```bash
git add .
git commit -m "Update"
git push
```

---

## BAGIAN D — Pengaturan Awal di Aplikasi (oleh Ketua/SDM Yayasan)

Buka alamat GitHub Pages, klik **Masuk**, lalu ketik Gmail Yayasan. Kode 6 angka akan dikirim ke email tersebut.

| No | Menu | Yang dilakukan |
|---|---|---|
| 1 | **Profil Saya** | Ganti nama "Ketua Yayasan" dengan nama Ustadz, lalu unggah **tanda tangan** (PNG) |
| 2 | **Pengaturan → Umum** | Isi tanggal semester, **Tanggal mulai pemakaian NISMS**, kota, dan **APP_URL** (alamat GitHub Pages) |
| 3 | **Pengaturan → Unit Sekolah** | Isi alamat. Berdirilah di halaman sekolah, lalu klik **"Isi dengan lokasi saya sekarang"**. Atur radius, jam masuk/pulang, dan hari kerja |
| 4 | **Pengaturan → Integrasi** | Tempel **Gemini API Key** dari aistudio.google.com/apikey (gratis) agar fitur "Buatkan Draf SOP dengan AI" aktif |
| 5 | **Pengaturan → Template SK** | Klik **Buka di Google Docs**, ganti isinya dengan format SK resmi sekolah, dan pertahankan kode `{{nama}}`, `{{nomor}}`, `{{ttd}}`, dan seterusnya |
| 6 | **Data Pegawai** | Tambahkan semua pegawai (Gmail + peran). Peran Kepala Sekolah = **KS**. Pengawas Yayasan = **PY** |
| 7 | **Pengaturan → Indikator Rapor / Jenis Dokumen** | Sesuaikan bila perlu |

### Pendaftaran HP absen (setiap pegawai, sekali)
1. Di **HP masing-masing**, buka alamat aplikasi lalu **Masuk** dengan Gmail.
2. Buka menu **HP & Wajah Absen**, klik **Mulai Kamera**, lalu ambil foto 3 kali.
3. Selesai. Mulai besok, cukup buka `https://USERNAME.github.io/nisms/#/absen` **tanpa login**.
4. Saran: tambahkan halaman absen ke layar utama HP lewat menu browser **"Tambahkan ke Layar Utama"**.

---

## BAGIAN E — Mengubah Backend di Kemudian Hari
Setelah mengedit `Kode.gs`/`Modul.gs`, buka **Terapkan → Kelola deployment**, klik ✏️, pilih **Versi: Versi baru**, lalu klik **Terapkan**. Dengan cara ini **URL tetap sama**, jadi `config.js` tidak perlu diubah.

---

## Pemecahan Masalah

| Gejala | Penyebab & solusi |
|---|---|
| "Server belum dihubungkan" | `GAS_URL` di `js/config.js` belum diisi, atau belum di-push ulang |
| "Tidak dapat terhubung ke server" | Akses deployment bukan **Siapa saja**. Ulangi Langkah A5 |
| Kode masuk tidak datang | Periksa folder Spam. Pastikan email sudah terdaftar di Data Pegawai. Akun Gmail biasa dibatasi ±100 email/hari |
| Kamera/GPS tidak jalan | Alamat harus `https://`. Izinkan kamera & lokasi di pengaturan browser |
| "Anda berada … m dari sekolah" | Titik lokasi unit belum tepat. Ulangi "Isi dengan lokasi saya" dari halaman sekolah, atau perbesar radius |
| "Wajah tidak cocok" | Cahaya kurang, atau HP dipakai orang lain. Bila berulang, Kepsek/SDM klik **Reset** di Rekap Absensi → Perangkat Pegawai, lalu pegawai mendaftar ulang |
| Jam absen meleset 7 jam | Zona waktu proyek Apps Script belum Jakarta (Langkah A4) |
| Tombol AI SOP gagal | Gemini API Key belum diisi atau kuota harian habis. SOP tetap bisa ditulis manual |
| SK tanpa tanda tangan | Pengesah belum mengunggah tanda tangan di Profil |
| Tampilan versi lama | Tekan ⌘+Shift+R (hard refresh) |

---

## Catatan Keamanan & Batasan
- **Absen wajah** hanya bisa dari HP terdaftar, wajah dicocokkan di server, lokasi dicek terhadap radius sekolah, dan jam diambil dari server. Foto setiap absen disimpan sebagai bukti. Namun, aplikasi pemalsu GPS atau foto wajah di layar HP lain **masih mungkin** mengelabui sistem. Pemeriksaan acak foto absen oleh Kepsek tetap dianjurkan.
- **Deteksi kedipan mata (liveness)** belum disertakan di versi ini.
- **Berkas di Drive** (bukti SOP, dokumen, PDF) dibagikan "siapa saja yang memiliki tautan" agar guru bisa membukanya. Foto absen dan tanda tangan tetap **privat**.
- **Backup** 30 hari terakhir tersimpan otomatis di folder `_Backup`.
- **Kurikulum Qur'an & Adab** (tahsin, tahfidz, pembiasaan adab) direncanakan untuk **Tahap 2**.
