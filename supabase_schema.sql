-- ==============================================================================
-- BEKAM ARRAIHAN TO DOOR (SEHATPANGGIL / TERAPIGO)
-- PRODUCTION SUPABASE POSTGRESQL + POSTGIS DATABASE SCHEMA (ZERO-COST TIER READY)
-- ==============================================================================

-- 1. Enable PostGIS Extension for High-Precision Geospatial Calculations
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 2. MASTER WILAYAH INDONESIA (HIERARKI PROVINSI -> KOTA/KABUPATEN -> KECAMATAN)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.provinces (
    id VARCHAR(10) PRIMARY KEY, -- Kode Kemendagri (misal: '31' utk DKI, '32' utk Jabar)
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cities (
    id VARCHAR(10) PRIMARY KEY, -- Kode Kemendagri (misal: '3273' utk Kota Bandung)
    province_id VARCHAR(10) REFERENCES public.provinces(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20) DEFAULT 'KOTA', -- 'KOTA' atau 'KABUPATEN'
    center_location GEOMETRY(Point, 4326),
    base_price_multiplier NUMERIC(4, 2) DEFAULT 1.00, -- 1.15 untuk Jakarta, 1.00 Bandung
    transport_free_km NUMERIC(4, 1) DEFAULT 3.0,
    transport_price_per_km NUMERIC(10, 2) DEFAULT 2500.00,
    max_radius_km NUMERIC(4, 1) DEFAULT 15.0,
    app_service_fee NUMERIC(10, 2) DEFAULT 3000.00,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.districts (
    id VARCHAR(10) PRIMARY KEY, -- Kode Kemendagri Kecamatan
    city_id VARCHAR(10) REFERENCES public.cities(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    boundary GEOMETRY(Polygon, 4326),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Spatial Indexes
CREATE INDEX IF NOT EXISTS idx_cities_center ON public.cities USING GIST(center_location);
CREATE INDEX IF NOT EXISTS idx_districts_boundary ON public.districts USING GIST(boundary);

-- ==============================================================================
-- 3. MASTER KATALOG LAYANAN DINAMIS (DYNAMIC CMS)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    icon VARCHAR(20) DEFAULT '🩸',
    badge VARCHAR(50) DEFAULT 'Layanan Terpopuler',
    description TEXT,
    contraindications TEXT[], -- Array peringatan medis
    preparations TEXT[], -- Array SOP persiapan pasien
    required_certifications TEXT[] DEFAULT ARRAY['STPT', 'PBI'],
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sub_services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 60,
    base_price NUMERIC(12, 2) NOT NULL DEFAULT 100000.00,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.service_addons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    unit VARCHAR(50) DEFAULT 'paket',
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.intake_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    question_type VARCHAR(30) NOT NULL, -- 'text', 'select', 'boolean'
    options JSONB, -- Pilihan untuk dropdown
    is_required BOOLEAN DEFAULT TRUE,
    warning_trigger JSONB, -- Pemicu peringatan jika tensi/obat tertentu
    warning_text TEXT,
    order_seq INT DEFAULT 1
);

-- ==============================================================================
-- 4. PENGGUNA, MITRA TERAPIS & KEPATUHAN MEDIS (KYC & STPT)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL DEFAULT 'customer', -- 'customer', 'therapist', 'admin'
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(25) NOT NULL UNIQUE,
    gender VARCHAR(10) NOT NULL, -- 'male' (Ikhwan), 'female' (Akhwat)
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.therapist_profiles (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    stpt_number VARCHAR(100) NOT NULL UNIQUE, -- Surat Terdaftar Penyehat Tradisional Dinkes
    ktp_number VARCHAR(20) NOT NULL UNIQUE,
    kyc_status VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED'
    vehicle_info VARCHAR(100),
    rating NUMERIC(3, 2) DEFAULT 5.00,
    total_reviews INT DEFAULT 0,
    completed_orders INT DEFAULT 0,
    acceptance_rate NUMERIC(4, 1) DEFAULT 100.0,
    is_online BOOLEAN DEFAULT FALSE,
    current_location GEOMETRY(Point, 4326),
    last_ping_at TIMESTAMPTZ,
    current_booking_id UUID,
    fcm_token TEXT, -- Token Firebase Cloud Messaging untuk push notification saat background
    earning_wallet_balance NUMERIC(14, 2) DEFAULT 0.00, -- Dompet Penghasilan (80%)
    cash_wallet_balance NUMERIC(14, 2) DEFAULT 200000.00, -- Dompet Tunai (Komisi 20%)
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Spatial index untuk lokasi live terapis
CREATE INDEX IF NOT EXISTS idx_therapist_location ON public.therapist_profiles USING GIST(current_location);

CREATE TABLE IF NOT EXISTS public.therapist_skills (
    therapist_id UUID REFERENCES public.therapist_profiles(user_id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    verified_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (therapist_id, service_id)
);

-- ==============================================================================
-- 5. SIKLUS HIDUP TRANSAKSI & PESANAN (BOOKING STATE MACHINE)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.bookings (
    id VARCHAR(30) PRIMARY KEY, -- Format: 'ORD-123456'
    customer_id UUID REFERENCES public.profiles(id),
    therapist_id UUID REFERENCES public.therapist_profiles(user_id),
    city_id VARCHAR(10) REFERENCES public.cities(id),
    
    -- Status State Machine
    status VARCHAR(30) NOT NULL DEFAULT 'SEARCHING_THERAPIST',
    -- 'SEARCHING_THERAPIST', 'THERAPIST_ASSIGNED', 'ARRIVED_AT_LOCATION',
    -- 'PRE_SCREENING_CHECK', 'IN_SESSION', 'COMPLETED', 'CANCELLED', 'CANCELLED_MEDICAL'
    
    booking_mode VARCHAR(20) DEFAULT 'INSTANT', -- 'INSTANT' atau 'SCHEDULED'
    scheduled_at TIMESTAMPTZ,
    
    patient_name VARCHAR(150) NOT NULL,
    patient_phone VARCHAR(25) NOT NULL,
    patient_gender VARCHAR(10) NOT NULL,
    gender_preference VARCHAR(10) NOT NULL DEFAULT 'male', -- 'male', 'female', 'any'
    
    patient_location GEOMETRY(Point, 4326) NOT NULL,
    address TEXT NOT NULL,
    landmark TEXT,
    
    intake_answers JSONB DEFAULT '{}'::jsonb, -- Jawaban kuesioner skrining
    
    -- Rincian Keuangan
    subtotal NUMERIC(12, 2) NOT NULL,
    transport_fee NUMERIC(12, 2) NOT NULL,
    app_service_fee NUMERIC(12, 2) NOT NULL,
    discount NUMERIC(12, 2) DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL,
    
    payment_method VARCHAR(20) NOT NULL DEFAULT 'QRIS', -- 'QRIS', 'GOPAY', 'VA_BCA', 'CASH'
    payment_status VARCHAR(20) DEFAULT 'PAID',
    
    -- SOP Medis di Lokasi
    pre_screening_data JSONB, -- { systolic, diastolic, temperature, is_fit }
    post_treatment_data JSONB, -- { therapy_points, food_advice, sterile_box_photo }
    
    rating INT CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_patient_location ON public.bookings USING GIST(patient_location);
CREATE INDEX IF NOT EXISTS idx_booking_status ON public.bookings(status);

CREATE TABLE IF NOT EXISTS public.booking_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id VARCHAR(30) REFERENCES public.bookings(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id),
    sub_service_id UUID REFERENCES public.sub_services(id),
    quantity INT DEFAULT 1,
    unit_price NUMERIC(12, 2) NOT NULL,
    total_price NUMERIC(12, 2) NOT NULL
);

-- Log Bidding Ping 30 Detik
CREATE TABLE IF NOT EXISTS public.booking_bids (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id VARCHAR(30) REFERENCES public.bookings(id) ON DELETE CASCADE,
    therapist_id UUID REFERENCES public.therapist_profiles(user_id),
    status VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING', 'ACCEPTED', 'REJECTED', 'TIMEOUT'
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    responded_at TIMESTAMPTZ
);

-- ==============================================================================
-- 6. MUTASI DOMPET & BAGI HASIL OTOMATIS (80% MITRA / 20% APP)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    therapist_id UUID REFERENCES public.therapist_profiles(user_id) ON DELETE CASCADE,
    booking_id VARCHAR(30) REFERENCES public.bookings(id),
    type VARCHAR(30) NOT NULL, -- 'EARNING_CREDIT', 'COMMISSION_DEBIT', 'WITHDRAWAL', 'TOPUP'
    wallet_type VARCHAR(20) NOT NULL, -- 'EARNING' atau 'CASH'
    amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'SUCCESS',
    bank_account_info JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. STORED PROCEDURE: PENCARIAN TERAPIS GEOSPASIAL (POSTGIS HAVERSINE/SPHERE)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.find_nearest_therapists(
    p_patient_lat DOUBLE PRECISION,
    p_patient_lng DOUBLE PRECISION,
    p_gender_pref VARCHAR,
    p_service_ids UUID[],
    p_max_radius_km DOUBLE PRECISION DEFAULT 15.0
)
RETURNS TABLE (
    therapist_id UUID,
    full_name VARCHAR,
    gender VARCHAR,
    stpt_number VARCHAR,
    rating NUMERIC,
    acceptance_rate NUMERIC,
    distance_km DOUBLE PRECISION,
    eta_minutes INT,
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    p_point GEOMETRY;
BEGIN
    p_point := ST_SetSRID(ST_MakePoint(p_patient_lng, p_patient_lat), 4326);

    RETURN QUERY
    SELECT 
        tp.user_id AS therapist_id,
        p.full_name,
        p.gender,
        tp.stpt_number,
        tp.rating,
        tp.acceptance_rate,
        ROUND((ST_DistanceSphere(tp.current_location, p_point) / 1000.0)::numeric, 2)::DOUBLE PRECISION AS distance_km,
        GREATEST(5, ROUND(((ST_DistanceSphere(tp.current_location, p_point) / 1000.0) / 25.0 * 60) + 5)::INT) AS eta_minutes,
        ST_Y(tp.current_location) AS lat,
        ST_X(tp.current_location) AS lng
    FROM public.therapist_profiles tp
    JOIN public.profiles p ON p.id = tp.user_id
    WHERE tp.is_online = TRUE
      AND tp.current_booking_id IS NULL
      AND tp.kyc_status = 'VERIFIED'
      AND (p_gender_pref = 'any' OR p.gender = p_gender_pref)
      -- Terapis harus menguasai semua keahlian yang dipesan
      AND (
          SELECT COUNT(*)
          FROM public.therapist_skills ts
          WHERE ts.therapist_id = tp.user_id
            AND ts.service_id = ANY(p_service_ids)
      ) = array_length(p_service_ids, 1)
      -- Filter Radius Geospasial PostGIS
      AND ST_DWithin(tp.current_location::geography, p_point::geography, p_max_radius_km * 1000)
    ORDER BY 
        -- Scoring gabungan: Jarak terdekat, rating tertinggi, acceptance rate tertinggi
        (tp.rating * 10 + tp.acceptance_rate * 0.2 - (ST_DistanceSphere(tp.current_location, p_point) / 1000.0) * 1.5) DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.find_nearest_therapists(DOUBLE PRECISION, DOUBLE PRECISION, VARCHAR, UUID[], DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_nearest_therapists(DOUBLE PRECISION, DOUBLE PRECISION, VARCHAR, UUID[], DOUBLE PRECISION) TO authenticated, service_role;

-- ==============================================================================
-- 8. TRIGGER OTOMATIS: BAGI HASIL KEUANGAN SAAT ORDER SELESAI
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.trig_booking_settlement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_partner_cut NUMERIC(12, 2);
    v_platform_fee NUMERIC(12, 2);
BEGIN
    -- Hanya berjalan jika status berubah ke 'COMPLETED'
    IF NEW.status = 'COMPLETED' AND OLD.status != 'COMPLETED' AND NEW.therapist_id IS NOT NULL THEN
        -- Hitung bagi hasil: 80% subtotal + ongkir 100% untuk mitra
        v_partner_cut := ROUND((NEW.subtotal * 0.80) + NEW.transport_fee);
        v_platform_fee := ROUND(NEW.subtotal * 0.20) + NEW.app_service_fee;

        IF NEW.payment_method = 'CASH' THEN
            -- Pasien bayar cash ke terapis: Potong komisi platform dari dompet tunai terapis
            UPDATE public.therapist_profiles
            SET cash_wallet_balance = cash_wallet_balance - v_platform_fee,
                completed_orders = completed_orders + 1,
                current_booking_id = NULL
            WHERE user_id = NEW.therapist_id;

            INSERT INTO public.wallet_transactions (therapist_id, booking_id, type, wallet_type, amount, status)
            VALUES (NEW.therapist_id, NEW.id, 'COMMISSION_DEBIT', 'CASH', -v_platform_fee, 'SUCCESS');
        ELSE
            -- Pasien bayar cashless (QRIS/VA): Kreditkan 80% ke Dompet Penghasilan mitra
            UPDATE public.therapist_profiles
            SET earning_wallet_balance = earning_wallet_balance + v_partner_cut,
                completed_orders = completed_orders + 1,
                current_booking_id = NULL
            WHERE user_id = NEW.therapist_id;

            INSERT INTO public.wallet_transactions (therapist_id, booking_id, type, wallet_type, amount, status)
            VALUES (NEW.therapist_id, NEW.id, 'EARNING_CREDIT', 'EARNING', v_partner_cut, 'SUCCESS');
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_settlement ON public.bookings;
CREATE TRIGGER trg_booking_settlement
AFTER UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.trig_booking_settlement();

-- ==============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES - FULL HARDENING (ALL PUBLIC TABLES)
-- ==============================================================================

-- 9.1 Aktifkan RLS pada SELURUH tabel di schema public agar tidak ada tabel terbuka ke umum
ALTER TABLE public.provinces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intake_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.therapist_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.therapist_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

-- 9.2 Master Wilayah & Katalog Layanan (Read-Only publik untuk data aktif, tulis diblokir untuk non-admin)
DROP POLICY IF EXISTS "Public read active provinces" ON public.provinces;
CREATE POLICY "Public read active provinces" ON public.provinces
    FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active cities" ON public.cities;
CREATE POLICY "Public read active cities" ON public.cities
    FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active districts" ON public.districts;
CREATE POLICY "Public read active districts" ON public.districts
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.cities c WHERE c.id = city_id AND c.is_active = TRUE)
    );

DROP POLICY IF EXISTS "Public read active services" ON public.services;
CREATE POLICY "Public read active services" ON public.services
    FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active sub_services" ON public.sub_services;
CREATE POLICY "Public read active sub_services" ON public.sub_services
    FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active service_addons" ON public.service_addons;
CREATE POLICY "Public read active service_addons" ON public.service_addons
    FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read intake_questions" ON public.intake_questions;
CREATE POLICY "Public read intake_questions" ON public.intake_questions
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.services s WHERE s.id = service_id AND s.is_active = TRUE)
    );

-- 9.3 Profil Pengguna (PII: Nama, No. HP - HANYA pemilik akun yang bisa akses)
DROP POLICY IF EXISTS "Users view own profile" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles
    FOR SELECT TO authenticated
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 9.4 Profil Terapis & KYC (KTP, STPT, Dompet - HANYA pemilik akun terapis; pasien cari via RPC aman)
DROP POLICY IF EXISTS "Therapists view own profile" ON public.therapist_profiles;
CREATE POLICY "Therapists view own profile" ON public.therapist_profiles
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Therapists insert own profile" ON public.therapist_profiles;
CREATE POLICY "Therapists insert own profile" ON public.therapist_profiles
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Therapists update own profile" ON public.therapist_profiles;
CREATE POLICY "Therapists update own profile" ON public.therapist_profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 9.5 Keahlian Terapis
DROP POLICY IF EXISTS "Authenticated read therapist skills" ON public.therapist_skills;
CREATE POLICY "Authenticated read therapist skills" ON public.therapist_skills
    FOR SELECT TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Therapists manage own skills" ON public.therapist_skills;
CREATE POLICY "Therapists manage own skills" ON public.therapist_skills
    FOR ALL TO authenticated
    USING (auth.uid() = therapist_id)
    WITH CHECK (auth.uid() = therapist_id);

-- 9.6 Pesanan / Bookings (Hanya Pasien Pemesan & Terapis Bertugas)
DROP POLICY IF EXISTS "Customers view own bookings" ON public.bookings;
CREATE POLICY "Customers view own bookings" ON public.bookings
    FOR SELECT TO authenticated
    USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Therapists view assigned bookings" ON public.bookings;
CREATE POLICY "Therapists view assigned bookings" ON public.bookings
    FOR SELECT TO authenticated
    USING (auth.uid() = therapist_id);

DROP POLICY IF EXISTS "Customers create own bookings" ON public.bookings;
CREATE POLICY "Customers create own bookings" ON public.bookings
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Participants update own bookings" ON public.bookings;
CREATE POLICY "Participants update own bookings" ON public.bookings
    FOR UPDATE TO authenticated
    USING (auth.uid() = customer_id OR auth.uid() = therapist_id)
    WITH CHECK (auth.uid() = customer_id OR auth.uid() = therapist_id);

-- 9.7 Detail Item Pesanan (Mengikuti hak akses pemilik booking)
DROP POLICY IF EXISTS "Participants view own booking items" ON public.booking_items;
CREATE POLICY "Participants view own booking items" ON public.booking_items
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.bookings b
            WHERE b.id = booking_id AND (b.customer_id = auth.uid() OR b.therapist_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Customers insert own booking items" ON public.booking_items;
CREATE POLICY "Customers insert own booking items" ON public.booking_items
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.bookings b
            WHERE b.id = booking_id AND b.customer_id = auth.uid()
        )
    );

-- 9.8 Log Penawaran / Bidding Radar
DROP POLICY IF EXISTS "Participants view relevant booking bids" ON public.booking_bids;
CREATE POLICY "Participants view relevant booking bids" ON public.booking_bids
    FOR SELECT TO authenticated
    USING (
        auth.uid() = therapist_id
        OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.customer_id = auth.uid())
    );

DROP POLICY IF EXISTS "Therapists respond to own bids" ON public.booking_bids;
CREATE POLICY "Therapists respond to own bids" ON public.booking_bids
    FOR UPDATE TO authenticated
    USING (auth.uid() = therapist_id)
    WITH CHECK (auth.uid() = therapist_id);

-- 9.9 Mutasi Dompet & Keuangan (Hanya baca oleh terapis pemilik; tulis hanya via Trigger/Service Role)
DROP POLICY IF EXISTS "Therapists view own wallet transactions" ON public.wallet_transactions;
CREATE POLICY "Therapists view own wallet transactions" ON public.wallet_transactions
    FOR SELECT TO authenticated
    USING (auth.uid() = therapist_id);
