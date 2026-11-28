# Bekam Arraihan to Door (SehatPanggil / TerapiGo)
## Platform Layanan Terapi Tradisional & Holistik On-Demand Skala Enterprise

Sistem ini dibangun menggunakan metode **Reverse Engineering Architecture (REA)** terhadap file APK resmi **Gojek Customer** (`com.gojek.app`, v5.84.2) dan **Gojek Driver** (`com.gojek.driver`, v4.23.0) yang berada di workspace, mengadopsi standar desain **Asphalt Design System**, mesin *geo-matching*, sistem penawaran order (*bidding dispatch* 30 detik), live GPS tracking, serta kepatuhan legalitas medis tradisional Indonesia (**STPT Dinas Kesehatan**, PBI, ARSYI).

---

## 🚀 Akses & URL Aplikasi Live

Server backend dan real-time dispatch WebSocket telah aktif di port **4000**:

| Komponen Aplikasi | URL Akses Browser | Deskripsi & Peran Pengguna |
| :--- | :--- | :--- |
| **🎮 Unified Command Center** | `http://localhost:4000/` | **Simulator 3 Layar Sekaligus**: Pasien + Mitra Driver + Super Admin berjalan berdampingan secara real-time. |
| **📱 Customer App (Pasien)** | `http://localhost:4000/customer.html` | Aplikasi Pasien "Bekam Arraihan to Door" berdesain Asphalt UI, pencarian layanan, skrining medis awal, filter gender syar'i, live map tracking, in-app chat. |
| **🛵 Therapist Partner App** | `http://localhost:4000/therapist.html` | Aplikasi Mitra Driver "Mitra Arraihan" dengan nada dering suara Gojek asli, radar bid 30s fullscreen, checklist tensi pre-screening, timer terapi, dompet mitra. |
| **💻 Web Super Admin & CMS** | `http://localhost:4000/admin.html` | Enterprise Back-Office: CRUD dinamis katalog terapi, manajemen wilayah & tarif regional BPS, verifikasi KYC & STPT terapis, radar armada & keuangan. |

---

## 🛠️ Ringkasan Arsitektur & Teknologi

1. **Backend & Real-Time Engine (`/backend`):**
   - **Runtime:** Node.js (v24.19.0) + Express.js + WebSocket Server (`ws`).
   - **Geospatial Engine:** Algoritma *Haversine Formula* presisi tinggi untuk perhitungan jarak KM dan estimasi waktu tiba (ETA) sepeda motor.
   - **Bidding State Machine:** Penawaran bertahap ke mitra terdekat (*nearest neighbor allocation*) dengan batas waktu hitung mundur 30 detik.
   - **Settlement & Split Payment:** Otomatis membagi hasil pesanan: **80% untuk Dompet Mitra** dan **20% untuk Komisi Platform**.

2. **Aset Audio Asli Gojek Driver (`/extracted_assets/audio` & `/backend/public/sounds`):**
   - 19 berkas notifikasi suara resmi Gojek yang diekstraksi dari APK Driver (termasuk nada dering order masuk `driver_sound_2.mp3` dan hitung mundur).

3. **Katalog Terapi Bawaan (Dynamic CMS Seed Data):**
   1. **Terapi Bekam (Hijamah):** Bekam Basah, Bekam Kering, Bekam Luncur & Api.
   2. **Terapi Ruqyah Syar'iyyah:** Ruqyah Mandiri/Keluarga, Pembersihan Rumah/Tempat Usaha.
   3. **Pijat Totok Alif:** Totok Punggung (Topung), Totok Aura Wajah, Totok Saraf Terjepit (HNP).
   4. **Terapi Gurah Alami:** Gurah Hidung & Tenggorokan, Gurah Mata Herbal, Gurah Telinga.
   5. **Terapi Lintah (Hirudoterapi):** Lintah Medis Standar (3-5 ekor), Paket Intensif (6-10 ekor).
   6. **Hipnoterapi:** Relaksasi & Manajemen Stres, Hipnoterapi Klinis Trauma & Berhenti Merokok.

---

## ⚙️ Cara Menjalankan Ulang Server (Jika Diperlukan)

```powershell
Set-Location "d:\New folder (2)\backend"
node src/server.js
```
Kunjungi `http://localhost:4000/` pada browser Anda.
