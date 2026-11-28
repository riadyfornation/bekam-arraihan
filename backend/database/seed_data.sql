-- ==============================================================================
-- BEKAM ARRAIHAN TO DOOR - SEED DATA INDONESIA (SUPABASE)
-- Eksekusi file ini di Supabase SQL Editor SETELAH mengeksekusi supabase_schema.sql
-- ==============================================================================

-- 1. SEED PROVINSI & KOTA
INSERT INTO public.provinces (id, name, is_active) VALUES
('31', 'DKI Jakarta', TRUE),
('32', 'Jawa Barat', TRUE),
('35', 'Jawa Timur', TRUE),
('73', 'Sulawesi Selatan', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cities (id, province_id, name, type, center_location, base_price_multiplier, transport_free_km, transport_price_per_km, max_radius_km, app_service_fee, is_active) VALUES
('3174', '31', 'Kota Administrasi Jakarta Selatan', 'KOTA', ST_SetSRID(ST_MakePoint(106.8106, -6.2615), 4326), 1.15, 3.0, 2500.00, 15.0, 4000.00, TRUE),
('3171', '31', 'Kota Administrasi Jakarta Pusat', 'KOTA', ST_SetSRID(ST_MakePoint(106.8284, -6.1805), 4326), 1.20, 3.0, 2750.00, 12.0, 4000.00, TRUE),
('3273', '32', 'Kota Bandung', 'KOTA', ST_SetSRID(ST_MakePoint(107.6191, -6.9175), 4326), 1.00, 3.0, 2000.00, 15.0, 3000.00, TRUE),
('3204', '32', 'Kabupaten Bandung', 'KABUPATEN', ST_SetSRID(ST_MakePoint(107.5198, -7.0253), 4326), 0.95, 4.0, 2000.00, 20.0, 3000.00, TRUE),
('3578', '35', 'Kota Surabaya', 'KOTA', ST_SetSRID(ST_MakePoint(112.7521, -7.2575), 4326), 1.05, 3.0, 2200.00, 15.0, 3500.00, TRUE),
('7371', '73', 'Kota Makassar', 'KOTA', ST_SetSRID(ST_MakePoint(119.4327, -5.1477), 4326), 1.00, 3.0, 2200.00, 15.0, 3000.00, TRUE)
ON CONFLICT (id) DO NOTHING;

-- 2. SEED 6 LAYANAN UTAMA
INSERT INTO public.services (id, slug, name, category, icon, badge, description, contraindications, preparations, required_certifications, is_active) VALUES
('a0000000-0000-0000-0000-000000000001', 'terapi-bekam', 'Terapi Bekam (Hijamah)', 'Terapi Fisik & Sunnah', '🩸', 'Layanan Terpopuler', 'Pengeluaran stasis darah mati beroksigen rendah dari kapiler bawah kulit menggunakan kop vakum medis steril berstandar PBI (Perkumpulan Bekam Indonesia).', ARRAY['Hemofilia berat', 'Tensi > 180 mmHg atau < 90 mmHg', 'Hamil trimester pertama di area perut/pinggang'], ARRAY['Puasa makan 2 jam', 'Mandi bersih', 'Tidak minum pengencer darah'], ARRAY['STPT', 'PBI'], TRUE),

('a0000000-0000-0000-0000-000000000002', 'terapi-ruqyah', 'Terapi Ruqyah Syar''iyyah', 'Terapi Spiritual & Mental', '📖', 'Syar''i & Bersanad', 'Terapi pembacaan ayat suci Al-Qur''an dan doa-doa perlindungan ma''tsur oleh praktisi bersertifikasi ARSYI.', ARRAY['Bukan pengganti tindakan bedah/gawat darurat medis', 'Tidak melayani ritual non-syar''i'], ARRAY['Berwudhu sebelum sesi', 'Menutup aurat sempurna', 'Menyingkirkan jimat/patung di ruangan'], ARRAY['STPT', 'ARSYI'], TRUE),

('a0000000-0000-0000-0000-000000000003', 'pijat-totok-alif', 'Pijat Totok Alif', 'Terapi Tulang Belakang & Saraf', '⚡', 'Spesialis Saraf & Tulang', 'Manipulasi titik meridian dan ruas tulang belakang (vertebrae) dengan tekanan jari khusus untuk melancarkan sirkulasi dan meredakan saraf terjepit.', ARRAY['Patah tulang akut (< 3 bulan)', 'Luka terbuka di area punggung'], ARRAY['Mengenakan pakaian longgar', 'Memberitahukan titik nyeri spesifik'], ARRAY['STPT', 'KTPI'], TRUE),

('a0000000-0000-0000-0000-000000000004', 'terapi-gurah', 'Terapi Gurah Alami', 'Terapi Pernafasan & Indera', '🌿', 'Pembersihan Lendir Alami', 'Pembersihan lendir dan dahak dari hidung dan pita suara menggunakan tetesan ramuan herbal akar srigunggu khas Imogiri.', ARRAY['Polip stadium lanjut', 'Pasca operasi THT < 6 bulan'], ARRAY['Membawa handuk & tisu sendiri', 'Tidak makan pedas 4 jam sebelum terapi'], ARRAY['STPT'], TRUE),

('a0000000-0000-0000-0000-000000000005', 'terapi-lintah', 'Terapi Lintah (Hirudoterapi)', 'Terapi Enzim & Sirkulasi', '🐛', 'Enzim Hirudin Alami', 'Pemanfaatan lintah medis steril (Hirudo Medicinalis) penghasil enzim hirudin untuk melarutkan gumpalan darah dan meregenerasi mikrosirkulasi.', ARRAY['Anemia berat (Hb < 10 g/dL)', 'Kemoterapi aktif'], ARRAY['Tidak memakai parfum/sabun tajam pada area terapi'], ARRAY['STPT', 'IKALINDO'], TRUE),

('a0000000-0000-0000-0000-000000000006', 'hipnoterapi', 'Hipnoterapi Klinis & Relaksasi', 'Terapi Pikiran Bawah Sadar', '🧠', 'Psikologis & Emosional', 'Bimbingan memasuki gelombang theta pikiran bawah sadar untuk mengatasi trauma, fobia, kecemasan, insomnia, dan berhenti merokok.', ARRAY['Skizofrenia aktif dengan halusinasi berat', 'Di bawah pengaruh zat adiktif'], ARRAY['Ruangan tenang bebas bising', 'Kerelaan penuh dari pasien'], ARRAY['STPT', 'PRAHIPTI'], TRUE)
ON CONFLICT (id) DO NOTHING;

-- 3. SEED SUB LAYANAN (PAKET & HARGA)
INSERT INTO public.sub_services (service_id, name, duration_minutes, base_price, description, is_active) VALUES
('a0000000-0000-0000-0000-000000000001', 'Bekam Basah (Hijamah Damawiyyah)', 60, 135000.00, 'Pengeluaran titik darah mati dengan jarum sekali pakai medis steril (12-15 titik sunnah).', TRUE),
('a0000000-0000-0000-0000-000000000001', 'Bekam Kering (Dry Cupping / Angin)', 45, 95000.00, 'Vakum tanpa perlukaan jarum untuk relaksasi otot kaku dan masuk angin.', TRUE),
('a0000000-0000-0000-0000-000000000001', 'Bekam Luncur & Api (Sliding Cupping)', 50, 115000.00, 'Kop ditarik di sepanjang jalur meridian tulang belakang dengan minyak zaitun habbatussauda.', TRUE),

('a0000000-0000-0000-0000-000000000002', 'Ruqyah Syar''iyyah Pasien / Mandiri', 60, 150000.00, 'Tazkiyatun nafs, diagnosa gangguan spiritual/psikosomatis, dan terapi tilawah perlindungan.', TRUE),
('a0000000-0000-0000-0000-000000000002', 'Ruqyah Pembersihan Rumah & Tempat Usaha', 90, 275000.00, 'Penyisiran gangguan energi negatif pada ruangan, adzan di tiap sudut, dan siraman air bidara ruqyah.', TRUE),

('a0000000-0000-0000-0000-000000000003', 'Totok Punggung Komprehensif (Topung)', 60, 125000.00, 'Pencairan sumbatan endapan asam laktat di sepanjang sisi tulang punggung.', TRUE),
('a0000000-0000-0000-0000-000000000003', 'Totok Aura Wajah & Sinusitis', 45, 95000.00, 'Stimulasi 18 titik wajah untuk relaksasi, melancarkan sinus, dan mencerahkan aura.', TRUE),
('a0000000-0000-0000-0000-000000000003', 'Totok Saraf & Terapi HNP', 75, 160000.00, 'Penanganan fokus pada area lumbal, servikal, dan jalur saraf sciatic.', TRUE),

('a0000000-0000-0000-0000-000000000004', 'Gurah Hidung & Tenggorokan', 45, 110000.00, 'Membersihkan lendir dahak kental, melegakan pernafasan penderita asma/sinusitis/perokok.', TRUE),
('a0000000-0000-0000-0000-000000000004', 'Gurah Mata Herbal Kitolod', 30, 85000.00, 'Tetesan air bunga kitolod murni untuk membersihkan debu dan mata lelah.', TRUE),

('a0000000-0000-0000-0000-000000000005', 'Paket Lintah Medis Standar (3-5 Ekor)', 60, 165000.00, 'Penempelan lintah pada titik varises, asam urat, atau radang sendi.', TRUE),
('a0000000-0000-0000-0000-000000000005', 'Paket Lintah Medis Intensif (6-10 Ekor)', 90, 260000.00, 'Penanganan sirkulasi kronis, diabetes kering, atau kelenjar getah bening.', TRUE),

('a0000000-0000-0000-0000-000000000006', 'Hipnoterapi Relaksasi & Stres', 60, 200000.00, 'Pelepasan stres mental, insomnia akut, dan psikosomatis.', TRUE),
('a0000000-0000-0000-0000-000000000006', 'Hipnoterapi Klinis Trauma & Berhenti Merokok', 90, 320000.00, 'Pemberhentian kebiasaan merokok, kecanduan, dan trauma masa lalu.', TRUE);

-- 4. SEED KUESIONER SKRINING AWAL (DYNAMIC INTAKE FORM)
INSERT INTO public.intake_questions (service_id, question, question_type, options, is_required, warning_trigger, warning_text, order_seq) VALUES
('a0000000-0000-0000-0000-000000000001', 'Apakah Anda memiliki riwayat Tekanan Darah Tinggi atau Rendah?', 'select', '["Normal (110-130)", "Tinggi (>140)", "Rendah (<90)", "Tidak Tahu"]'::jsonb, TRUE, '{"value": "Tinggi (>140)"}'::jsonb, 'Terapis akan melakukan tensi sebelum terapi. Bekam tidak dilakukan jika tensi >180.', 1),
('a0000000-0000-0000-0000-000000000001', 'Apakah Anda sedang mengonsumsi obat pengencer darah (Aspirin/Warfarin)?', 'boolean', NULL, TRUE, '{"value": true}'::jsonb, 'Pasien yang mengonsumsi pengencer darah hanya disarankan Bekam Kering.', 2),
('a0000000-0000-0000-0000-000000000001', 'Keluhan utama yang dirasakan saat ini:', 'text', NULL, TRUE, NULL, NULL, 3);
