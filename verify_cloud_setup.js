/**
 * BEKAM ARRAIHAN TO DOOR - CLOUD INFRASTRUCTURE VERIFICATION TOOL
 * Jalankan perintah: node verify_cloud_setup.js
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// Simple .env parser without external dependencies
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  content.split('\n').forEach(line => {
    line = line.trim();
    if (!line || line.startsWith('#')) return;
    const idx = line.indexOf('=');
    if (idx !== -1) {
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[key] = val;
    }
  });
  return env;
}

const env = loadEnv();

console.log('================================================================');
console.log(' BEKAM ARRAIHAN - VERIFIKASI PENGAKTIFAN CLOUD (ZERO-COST STACK) ');
console.log('================================================================\n');

let allPassed = true;

// 1. SUPABASE CHECK
console.log('1. Memeriksa Konfigurasi Supabase:');
if (!env.SUPABASE_URL || env.SUPABASE_URL.includes('your-project-id')) {
  console.log('   [!] SUPABASE_URL belum diisi di berkas .env');
  console.log('       -> Buka https://supabase.com -> Project Settings -> API');
  allPassed = false;
} else {
  console.log(`   [✓] SUPABASE_URL terdeteksi: ${env.SUPABASE_URL}`);
  if (env.SUPABASE_ANON_KEY) {
    console.log('   [✓] SUPABASE_ANON_KEY terdeteksi.');
  }
}

// 2. FIREBASE CHECK
console.log('\n2. Memeriksa Konfigurasi Firebase Cloud Messaging (FCM):');
if (!env.FIREBASE_PROJECT_ID) {
  console.log('   [!] FIREBASE_PROJECT_ID belum diisi.');
  console.log('       -> Buka https://console.firebase.google.com -> Project Settings -> Service Accounts');
} else {
  console.log(`   [✓] FIREBASE_PROJECT_ID terdeteksi: ${env.FIREBASE_PROJECT_ID}`);
  if (env.FIREBASE_CLIENT_EMAIL) {
    console.log(`   [✓] FIREBASE_CLIENT_EMAIL terdeteksi: ${env.FIREBASE_CLIENT_EMAIL}`);
  }
}

// 3. CLOUDFLARE R2 CHECK
console.log('\n3. Memeriksa Konfigurasi Cloudflare R2:');
if (!env.CLOUDFLARE_ACCOUNT_ID || env.CLOUDFLARE_ACCOUNT_ID.includes('your_cloudflare')) {
  console.log('   [i] Cloudflare R2 belum diisi (Opsional di awal, diperlukan untuk upload KTP/STPT).');
} else {
  console.log(`   [✓] CLOUDFLARE_ACCOUNT_ID terdeteksi: ${env.CLOUDFLARE_ACCOUNT_ID}`);
}

// 4. CHECK LOCAL SEED & SCHEMA FILES
console.log('\n4. Memeriksa Kelengkapan Berkas SQL & Aset Lokal:');
const schemaExists = fs.existsSync(path.join(__dirname, 'supabase_schema.sql'));
const seedExists = fs.existsSync(path.join(__dirname, 'backend', 'database', 'seed_data.sql'));
const soundExists = fs.existsSync(path.join(__dirname, 'backend', 'public', 'sounds', 'driver_sound_2.mp3'));

console.log(`   [${schemaExists ? '✓' : 'X'}] Berkas Schema PostGIS (supabase_schema.sql): ${schemaExists ? 'DITEMUKAN' : 'HILANG'}`);
console.log(`   [${seedExists ? '✓' : 'X'}] Berkas Seed Data Layanan (seed_data.sql): ${seedExists ? 'DITEMUKAN' : 'HILANG'}`);
console.log(`   [${soundExists ? '✓' : 'X'}] Berkas Suara Order Gojek Driver (driver_sound_2.mp3): ${soundExists ? 'DITEMUKAN' : 'HILANG'}`);

console.log('\n================================================================');
console.log(' PANDUAN PENGAKTIFAN CEPAT: Buka berkas RUNBOOK_PENGAKTIFAN_LENGKAP.md');
console.log('================================================================\n');
