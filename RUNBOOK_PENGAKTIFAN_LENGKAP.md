# BUKU PANDUAN PENGAKTIFAN LENGKAP (RUNBOOK ZERO-TO-HERO)
## Aplikasi "Bekam Arraihan to Door" (Platform SehatPanggil / TerapiGo)
### Panduan Pengaktifan Infrastruktur Gratis: Supabase, Firebase, GitHub & Cloudflare

Buku panduan ini disusun langkah-demi-langkah dari nol untuk memandu Anda mengaktifkan seluruh ekosistem backend, database geospasial PostGIS, notifikasi dering mitra, dan hosting web tanpa mengeluarkan biaya sepeser pun ($0 / Zero-Cost).

---

## 📋 DAFTAR PERSIAPAN AWAL
Pastikan Anda memiliki akun gratis pada 4 layanan berikut (semua bisa login menggunakan akun Google / GitHub):
1. [GitHub](https://github.com)
2. [Supabase](https://supabase.com)
3. [Firebase Console](https://console.firebase.google.com)
4. [Cloudflare](https://dash.cloudflare.com)

---

## 🗄️ BAGIAN 1: PENGAKTIFAN SUPABASE (DATABASE & REALTIME WEBSOCKET)

Supabase bertindak sebagai mesin utama PostgreSQL + PostGIS, autentikasi pengguna, dan penanganan WebSocket live tracking.

### Langkah 1.1: Membuat Proyek Supabase
1. Masuk ke [https://supabase.com](https://supabase.com) dan klik tombol **New project**.
2. Pilih **Organization** Anda (atau buat baru, misal: `Arraihan Enterprise`).
3. Isi formulir pembuatan database:
   - **Name:** `bekam-arraihan-db`
   - **Database Password:** Buat password yang kuat dan catat di tempat aman.
   - **Region:** Pilih **Southeast Asia (Singapore)** *(Paling penting agar latensi GPS ke Indonesia di bawah 30 ms)*.
   - **Pricing Plan:** Pilih **Free Tier ($0)**.
4. Klik tombol **Create new project** dan tunggu proses inisialisasi (~1-2 menit).

### Langkah 1.2: Menjalankan Skema PostGIS & Tabel Enterprise
1. Di bilah navigasi kiri dashboard Supabase, klik ikon **SQL Editor** (ikon `>_`).
2. Klik tombol **New query**.
3. Buka berkas lokal di komputer Anda: `d:\New folder (2)\supabase_schema.sql`.
4. Salin seluruh isi teks berkas tersebut, tempelkan ke SQL Editor Supabase.
5. Klik tombol **Run** (atau tekan `Ctrl + Enter`).
6. Pastikan muncul pesan sukses: `Success. No rows returned`.
   *(Skema ini otomatis mengaktifkan ekstensi PostGIS, membuat tabel provinsi, kota, katalog terapi dinamis, profil terapis, state machine booking, dan trigger otomatis bagi hasil 80/20).*

### Langkah 1.3: Mengisi Data Awal Layanan (Seeding Data)
1. Di SQL Editor Supabase, klik tombol **New query** lagi.
2. Buka berkas lokal: `d:\New folder (2)\backend\database\seed_data.sql`.
3. Salin seluruh isinya, tempelkan ke SQL Editor, lalu klik **Run**.
4. Verifikasi dengan membuka menu **Table Editor** $\rightarrow$ tabel `services`. Anda akan melihat 6 layanan utama (Bekam, Ruqyah, Totok Alif, Gurah, Lintah, Hipnoterapi) telah terisi lengkap.

### Langkah 1.4: Mengaktifkan Realtime Replication (WebSocket GPS)
1. Di menu kiri dashboard Supabase, klik menu **Database** $\rightarrow$ **Replication**.
2. Pada bagian **Supabase Realtime**, klik `0 tables` (atau nama tabel yang ada).
3. Aktifkan toggle switch untuk tabel:
   - `bookings` (untuk pembaruan status order real-time).
   - `therapist_profiles` (untuk live broadcast posisi GPS terapis ke peta pasien).
4. Klik **Save**.

### Langkah 1.5: Mengambil Kredensial API Supabase
1. Di menu kiri bawah, klik ikon **Project Settings** (ikon roda gigi) $\rightarrow$ klik **API**.
2. Salin nilai-nilai berikut ke berkas `.env` Anda:
   - **Project URL:** `https://xxxxxxxxxxxxxxxx.supabase.co`
   - **anon public key:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
   - **service_role key:** *(Klik 'Reveal' untuk melihat kunci rahasia backend)*.

---

## 🔔 BAGIAN 2: PENGAKTIFAN FIREBASE CLOUD MESSAGING (FCM NADA DERING DRIVER)

FCM bertugas membangunkan ponsel mitra terapis saat aplikasi ditutup/layar mati dan membunyikan sirine order masuk 30 detik layaknya Gojek.

### Langkah 2.1: Membuat Proyek Firebase
1. Buka [https://console.firebase.google.com](https://console.firebase.google.com).
2. Klik tombol **Tambahkan proyek** (Add project).
3. Masukkan nama proyek: `bekam-arraihan`.
4. Nonaktifkan Google Analytics (opsional, agar setup lebih cepat) atau aktifkan jika ingin analitik gratis.
5. Klik **Buat proyek** dan tunggu hingga selesai.

### Langkah 2.2: Mendaftarkan Aplikasi Android Mitra Driver
1. Di halaman beranda proyek Firebase, klik ikon **Android** (`</>`).
2. Masukkan data aplikasi:
   - **Nama paket Android (Package Name):** `com.bekamarraihan.driver`
   - **Nama panggilan aplikasi:** `Mitra Arraihan Driver`
3. Klik **Daftarkan aplikasi**.
4. Unduh berkas **`google-services.json`** dan simpan di folder proyek Android Anda.
5. Klik **Berikutnya** hingga selesai.

### Langkah 2.3: Mengunduh Kunci Privat Service Account (Untuk Backend Dispatch)
1. Di dashboard Firebase, klik ikon **Roda Gigi** (di samping *Ringkasan Proyek*) $\rightarrow$ klik **Setelan proyek** (Project settings).
2. Klik tab **Akun layanan** (Service accounts).
3. Pastikan bahasa terpilih adalah **Node.js**.
4. Klik tombol **Buat kunci pribadi baru** (Generate new private key) $\rightarrow$ klik **Buat kunci**.
5. Berkas JSON rahasia akan terunduh ke komputer Anda (misal: `bekam-arraihan-firebase-adminsdk-xxxxx.json`).
6. Buka berkas JSON tersebut dengan Notepad, lalu salin:
   - `project_id` ke variabel `FIREBASE_PROJECT_ID` di `.env`.
   - `client_email` ke variabel `FIREBASE_CLIENT_EMAIL` di `.env`.
   - `private_key` ke variabel `FIREBASE_PRIVATE_KEY` di `.env`.

---

## ☁️ BAGIAN 3: PENGAKTIFAN GITHUB & CLOUDFLARE PAGES (HOSTING & DOMAIN GRATIS)

Cloudflare Pages memberikan hosting gratis tanpa batas bandwidth dan proteksi DDoS global.

### Langkah 3.1: Inisialisasi Git & Unggah ke GitHub
Buka terminal PowerShell di folder `d:\New folder (2)` dan jalankan perintah berikut:

```powershell
# Inisialisasi repositori Git lokal
git init
git add .
git commit -m "feat: initial commit sistem enterprise bekam arraihan"

# Buat repositori baru di https://github.com/new bernama bekam-arraihan
# Lalu tautkan dan unggah (ganti USERNAME dengan username GitHub Anda):
git branch -M main
git remote add origin https://github.com/USERNAME/bekam-arraihan.git
git push -u origin main
```

### Langkah 3.2: Menghubungkan Repositori ke Cloudflare Pages
1. Masuk ke dashboard [https://dash.cloudflare.com](https://dash.cloudflare.com).
2. Pada bilah navigasi kiri, pilih **Workers & Pages**.
3. Klik tombol **Create application** $\rightarrow$ pilih tab **Pages** $\rightarrow$ klik **Connect to Git**.
4. Berikan izin akses ke akun GitHub Anda dan pilih repositori `bekam-arraihan`.
5. Klik tombol **Begin setup**.
6. Pada pengaturan build (*Build settings*):
   - **Project name:** `bekam-arraihan`
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** *(Kosongkan)*
   - **Build output directory:** `public`
7. Klik tombol **Save and Deploy**.
8. Dalam hitungan 30–60 detik, situs Anda telah aktif dan dapat diakses publik di seluruh dunia melalui URL:
   - **Unified Portal:** `https://bekam-arraihan.pages.dev/`
   - **Aplikasi Pasien:** `https://bekam-arraihan.pages.dev/customer.html`
   - **Aplikasi Mitra Driver:** `https://bekam-arraihan.pages.dev/therapist.html`
   - **Web Super Admin:** `https://bekam-arraihan.pages.dev/admin.html`

### Langkah 3.3: Mengaktifkan Cloudflare R2 (Penyimpanan Dokumen KTP/STPT Gratis 10 GB)
1. Di dashboard Cloudflare, klik menu **R2 Object Storage**.
2. Klik **Create bucket** $\rightarrow$ beri nama: `bekam-kyc-documents` $\rightarrow$ klik **Create Bucket**.
3. Di tab **Settings** bucket, aktifkan **Public Development URL** jika ingin foto sertifikat bisa diakses langsung via link publik, atau gunakan private presigned URL.
4. Klik menu **Manage R2 API Tokens** $\rightarrow$ **Create API Token** $\rightarrow$ Simpan `Access Key ID` dan `Secret Access Key` ke berkas `.env`.

---

## 🔍 BAGIAN 4: VERIFIKASI PENGAKTIFAN SISTEM

Untuk memastikan seluruh konfigurasi telah terhubung dengan benar, jalankan skrip verifikasi otomatis yang telah disiapkan di root workspace:

```powershell
node verify_cloud_setup.js
```

Skrip ini akan memeriksa:
- Keberadaan kredensial Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
- Kredensial Firebase FCM (`FIREBASE_PROJECT_ID`).
- Kredensial Cloudflare R2 Storage.
- Kelengkapan berkas skema SQL dan berkas audio sirine Gojek.

---

## 🎯 DAFTAR SELESAI (CHECKLIST AKHIR)

- [x] Database Supabase aktif di region Singapore (PostGIS enabled).
- [x] Skema tabel dan trigger bagi hasil 80/20 berhasil dieksekusi.
- [x] Data 6 layanan terapi dan kota awal telah terisi di Supabase.
- [x] Firebase Cloud Messaging siap mengirimkan push alert ke mitra.
- [x] Repositori tersimpan di GitHub.
- [x] Tiga aplikasi (Pasien, Mitra, Admin) live di domain gratis Cloudflare Pages `.pages.dev`.
- [x] Sistem siap digunakan operasional untuk 1 kota pertama tanpa biaya server!
