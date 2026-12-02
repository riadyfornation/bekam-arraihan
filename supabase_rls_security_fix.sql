-- ==============================================================================
-- BEKAM ARRAIHAN TO DOOR - SUPABASE SECURITY FIX (rls_disabled_in_public)
-- Project: bekam-arraihan-db (wxqowcjrnkcbfvioknxn)
--
-- CARA MENJALANKAN:
-- 1. Buka Supabase Dashboard -> Project "bekam-arraihan-db" -> SQL Editor -> New query
-- 2. Copy-paste SELURUH isi file ini, lalu klik RUN.
-- 3. Setelah berhasil, buka Database -> Advisors / Security Advisor lalu klik Refresh
--    untuk memastikan peringatan CRITICAL "rls_disabled_in_public" hilang 100%.
-- ==============================================================================

-- 1. Aktifkan Row-Level Security (RLS) pada seluruh tabel aplikasi di schema public
ALTER TABLE IF EXISTS public.provinces ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sub_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.service_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.intake_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.therapist_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.therapist_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.booking_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.wallet_transactions ENABLE ROW LEVEL SECURITY;

-- Jaga-jaga jika ada tabel tambahan lain di schema public (kecuali tabel sistem ekstensi PostGIS)
DO $$
DECLARE
    tbl RECORD;
BEGIN
    FOR tbl IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename NOT IN ('spatial_ref_sys', 'geography_columns', 'geometry_columns', 'raster_columns', 'raster_overviews')
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl.tablename);
        EXCEPTION
            WHEN insufficient_privilege THEN
                RAISE NOTICE 'Lewati tabel sistem tanpa hak akses owner: %', tbl.tablename;
        END;
    END LOOP;
END
$$;

-- 2. Kebijakan Master Wilayah & Katalog Layanan (Publik hanya boleh BACA data aktif; Tulis diblokir)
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

-- 3. Profil Pengguna (PII: Nama, No. HP - Hanya pemilik akun terautentikasi)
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

-- 4. Profil Terapis (KTP, STPT, Dompet - Hanya pemilik akun terapis)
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

-- 5. Keahlian Terapis
DROP POLICY IF EXISTS "Authenticated read therapist skills" ON public.therapist_skills;
CREATE POLICY "Authenticated read therapist skills" ON public.therapist_skills
    FOR SELECT TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Therapists manage own skills" ON public.therapist_skills;
CREATE POLICY "Therapists manage own skills" ON public.therapist_skills
    FOR ALL TO authenticated
    USING (auth.uid() = therapist_id)
    WITH CHECK (auth.uid() = therapist_id);

-- 6. Pesanan / Bookings (Hanya Pasien Pemesan & Terapis Bertugas)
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

-- 7. Detail Item Pesanan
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

-- 8. Log Penawaran / Bidding Radar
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

-- 9. Mutasi Dompet (Hanya baca oleh terapis pemilik; tidak bisa diubah oleh client)
DROP POLICY IF EXISTS "Therapists view own wallet transactions" ON public.wallet_transactions;
CREATE POLICY "Therapists view own wallet transactions" ON public.wallet_transactions
    FOR SELECT TO authenticated
    USING (auth.uid() = therapist_id);

-- 10. Hardening Fungsi RPC & Trigger agar tetap berjalan aman di balik RLS (SECURITY DEFINER)
ALTER FUNCTION public.find_nearest_therapists(DOUBLE PRECISION, DOUBLE PRECISION, VARCHAR, UUID[], DOUBLE PRECISION)
    SECURITY DEFINER
    SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.find_nearest_therapists(DOUBLE PRECISION, DOUBLE PRECISION, VARCHAR, UUID[], DOUBLE PRECISION) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_nearest_therapists(DOUBLE PRECISION, DOUBLE PRECISION, VARCHAR, UUID[], DOUBLE PRECISION) TO authenticated, service_role;

ALTER FUNCTION public.trig_booking_settlement()
    SECURITY DEFINER
    SET search_path = public, pg_temp;

-- 11. Verifikasi akhir: seluruh tabel aplikasi harus menampilkan rowsecurity = true
SELECT
    tablename AS "Nama Tabel",
    rowsecurity AS "Status RLS Aktif"
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename NOT IN ('spatial_ref_sys', 'geography_columns', 'geometry_columns', 'raster_columns', 'raster_overviews')
ORDER BY tablename;
