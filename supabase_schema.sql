-- ==============================================================================
-- TITIK TANI DATABASE SCHEMA & SEED DATA (JAWA BARAT - 12 KOMODITAS)
-- ==============================================================================

-- 1. TABEL: commodities
CREATE TABLE IF NOT EXISTS public.commodities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    region TEXT NOT NULL,
    price NUMERIC NOT NULL,
    unit TEXT NOT NULL DEFAULT 'kg',
    change_percent NUMERIC NOT NULL DEFAULT 0,
    trend TEXT NOT NULL DEFAULT 'Stabil',
    recommendation TEXT NOT NULL DEFAULT 'Pantau',
    description TEXT,
    analysis TEXT,
    image_url TEXT DEFAULT '/assets/images/placeholder.jpg',
    is_popular BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. TABEL: commodity_prices (Historical Data)
CREATE TABLE IF NOT EXISTS public.commodity_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commodity_id UUID NOT NULL REFERENCES public.commodities(id) ON DELETE CASCADE,
    price NUMERIC NOT NULL,
    recorded_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commodity_prices_date ON public.commodity_prices(commodity_id, recorded_date);

-- 3. TABEL: price_predictions (Forecast Data 3, 6, 8 Hari)
CREATE TABLE IF NOT EXISTS public.price_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commodity_id UUID NOT NULL REFERENCES public.commodities(id) ON DELETE CASCADE,
    predicted_date DATE NOT NULL,
    predicted_price NUMERIC NOT NULL,
    confidence NUMERIC NOT NULL DEFAULT 85,
    model_name TEXT DEFAULT 'TitikTani Forecast v1.0',
    created_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT unique_commodity_predicted_date UNIQUE (commodity_id, predicted_date)
);

CREATE INDEX IF NOT EXISTS idx_price_predictions_date ON public.price_predictions(commodity_id, predicted_date);

-- 4. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.commodities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commodity_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_predictions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Allow public read commodities" ON public.commodities;
    DROP POLICY IF EXISTS "Allow public insert commodities" ON public.commodities;
    DROP POLICY IF EXISTS "Allow public read commodity_prices" ON public.commodity_prices;
    DROP POLICY IF EXISTS "Allow public insert commodity_prices" ON public.commodity_prices;
    DROP POLICY IF EXISTS "Allow public read price_predictions" ON public.price_predictions;
    DROP POLICY IF EXISTS "Allow public insert price_predictions" ON public.price_predictions;
END $$;

CREATE POLICY "Allow public read commodities" ON public.commodities FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert commodities" ON public.commodities FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read commodity_prices" ON public.commodity_prices FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert commodity_prices" ON public.commodity_prices FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read price_predictions" ON public.price_predictions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert price_predictions" ON public.price_predictions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

GRANT ALL ON public.commodities TO anon, authenticated, service_role;
GRANT ALL ON public.commodity_prices TO anon, authenticated, service_role;
GRANT ALL ON public.price_predictions TO anon, authenticated, service_role;

-- 5. SEED DATA 12 KOMODITAS JAWA BARAT
INSERT INTO public.commodities (id, name, slug, category, region, price, unit, change_percent, trend, recommendation, description, analysis, image_url, is_popular)
VALUES
(
    '00000000-0000-0000-0000-000000000001',
    'Bawang Bombay',
    'bawang-bombay',
    'Rempah & Bumbu',
    'Jawa Barat',
    32922,
    'kg',
    -0.3,
    'Stabil',
    'Pantau',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan pola pergerakan stabil di sentra Jawa Barat dengan fluktuasi harian dalam batas wajar.',
    '/assets/images/bawang-bombay.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000002',
    'Bawang Merah',
    'bawang-merah',
    'Rempah & Bumbu',
    'Jawa Barat',
    32220,
    'kg',
    -1.0,
    'Stabil',
    'Pantau',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan pola pergerakan stabil di sentra Jawa Barat dengan fluktuasi harian dalam batas wajar.',
    '/assets/images/bawang-merah.jpg',
    true
),
(
    '00000000-0000-0000-0000-000000000003',
    'Bawang Putih Cutting',
    'bawang-putih-cutting',
    'Rempah & Bumbu',
    'Jawa Barat',
    41147,
    'kg',
    -1.3,
    'Stabil',
    'Pantau',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan pola pergerakan stabil di sentra Jawa Barat dengan fluktuasi harian dalam batas wajar.',
    '/assets/images/bawang-putih-cutting.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000004',
    'Bawang Putih',
    'bawang-putih',
    'Rempah & Bumbu',
    'Jawa Barat',
    35313,
    'kg',
    -0.3,
    'Naik',
    'Tunggu',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan meningkat dalam beberapa hari terakhir di sentra Jawa Barat.',
    '/assets/images/bawang-putih.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000005',
    'Cabai Hijau Biasa',
    'cabai-hijau-biasa',
    'Cabai & Bawang',
    'Jawa Barat',
    30930,
    'kg',
    8.4,
    'Naik',
    'Tunggu',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan meningkat dalam beberapa hari terakhir di sentra Jawa Barat (+8.4% harian).',
    '/assets/images/cabai-hijau-biasa.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000006',
    'Cabe Merah Keriting',
    'cabe-merah-keriting',
    'Cabai & Bawang',
    'Jawa Barat',
    38409,
    'kg',
    -3.1,
    'Turun',
    'Jual Sekarang',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan terkoreksi menurun dalam beberapa hari terakhir di sentra Jawa Barat (-3.1% harian).',
    '/assets/images/cabe-merah-keriting.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000007',
    'Cabe Merah',
    'cabe-merah',
    'Cabai & Bawang',
    'Jawa Barat',
    53936,
    'kg',
    2.2,
    'Naik',
    'Tunggu',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan meningkat dalam beberapa hari terakhir di sentra Jawa Barat (+2.2% harian).',
    '/assets/images/cabe-merah.jpg',
    true
),
(
    '00000000-0000-0000-0000-000000000008',
    'Cabe Rawit Hijau',
    'cabe-rawit-hijau',
    'Cabai & Bawang',
    'Jawa Barat',
    45839,
    'kg',
    -1.8,
    'Naik',
    'Tunggu',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan meningkat dalam beberapa hari terakhir di sentra Jawa Barat.',
    '/assets/images/cabe-rawit-hijau.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000009',
    'Cabe Rawit Merah',
    'cabe-rawit-merah',
    'Cabai & Bawang',
    'Jawa Barat',
    53861,
    'kg',
    0.1,
    'Naik',
    'Tunggu',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan meningkat dalam beberapa hari terakhir di sentra Jawa Barat.',
    '/assets/images/cabe-rawit-merah.jpg',
    true
),
(
    '00000000-0000-0000-0000-000000000010',
    'Beras Medium',
    'beras-medium',
    'Pangan Pokok',
    'Jawa Barat',
    15976,
    'kg',
    16.9,
    'Naik',
    'Tunggu',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kenaikan signifikan dalam beberapa hari terakhir di sentra Jawa Barat (+16.9% harian).',
    '/assets/images/beras-medium.jpg',
    true
),
(
    '00000000-0000-0000-0000-000000000011',
    'Beras Premium',
    'beras-premium',
    'Pangan Pokok',
    'Jawa Barat',
    14882,
    'kg',
    0.2,
    'Turun',
    'Jual Sekarang',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan kecenderungan menurun dibanding awal periode di sentra Jawa Barat.',
    '/assets/images/beras-premium.jpg',
    false
),
(
    '00000000-0000-0000-0000-000000000012',
    'Jagung Manis',
    'jagung-manis',
    'Jagung & Kedelai',
    'Jawa Barat',
    11983,
    'kg',
    1.6,
    'Naik',
    'Pantau',
    'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
    'Harga menunjukkan pergerakan moderat di sentra Jawa Barat (+1.6% harian).',
    '/assets/images/jagung-manis.jpg',
    false
)
ON CONFLICT (slug) DO UPDATE 
SET 
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    region = EXCLUDED.region,
    price = EXCLUDED.price,
    unit = EXCLUDED.unit,
    change_percent = EXCLUDED.change_percent,
    trend = EXCLUDED.trend,
    recommendation = EXCLUDED.recommendation,
    description = EXCLUDED.description,
    analysis = EXCLUDED.analysis,
    image_url = EXCLUDED.image_url,
    is_popular = EXCLUDED.is_popular,
    updated_at = now();

-- 6. SEED DATA 96 HISTORICAL PRICE RECORDS (2026-08-13 s/d 2026-08-20)
DELETE FROM public.commodity_prices;

INSERT INTO public.commodity_prices (commodity_id, price, recorded_date) VALUES
-- Bawang Bombay
('00000000-0000-0000-0000-000000000001', 32913, '2026-08-13'),
('00000000-0000-0000-0000-000000000001', 33023, '2026-08-14'),
('00000000-0000-0000-0000-000000000001', 32880, '2026-08-15'),
('00000000-0000-0000-0000-000000000001', 32728, '2026-08-16'),
('00000000-0000-0000-0000-000000000001', 33476, '2026-08-17'),
('00000000-0000-0000-0000-000000000001', 32898, '2026-08-18'),
('00000000-0000-0000-0000-000000000001', 33032, '2026-08-19'),
('00000000-0000-0000-0000-000000000001', 32922, '2026-08-20'),

-- Bawang Merah
('00000000-0000-0000-0000-000000000002', 32090, '2026-08-13'),
('00000000-0000-0000-0000-000000000002', 32516, '2026-08-14'),
('00000000-0000-0000-0000-000000000002', 31428, '2026-08-15'),
('00000000-0000-0000-0000-000000000002', 31689, '2026-08-16'),
('00000000-0000-0000-0000-000000000002', 31652, '2026-08-17'),
('00000000-0000-0000-0000-000000000002', 31878, '2026-08-18'),
('00000000-0000-0000-0000-000000000002', 32547, '2026-08-19'),
('00000000-0000-0000-0000-000000000002', 32220, '2026-08-20'),

-- Bawang Putih Cutting
('00000000-0000-0000-0000-000000000003', 40539, '2026-08-13'),
('00000000-0000-0000-0000-000000000003', 41121, '2026-08-14'),
('00000000-0000-0000-0000-000000000003', 41185, '2026-08-15'),
('00000000-0000-0000-0000-000000000003', 41372, '2026-08-16'),
('00000000-0000-0000-0000-000000000003', 39595, '2026-08-17'),
('00000000-0000-0000-0000-000000000003', 41864, '2026-08-18'),
('00000000-0000-0000-0000-000000000003', 41678, '2026-08-19'),
('00000000-0000-0000-0000-000000000003', 41147, '2026-08-20'),

-- Bawang Putih
('00000000-0000-0000-0000-000000000004', 34725, '2026-08-13'),
('00000000-0000-0000-0000-000000000004', 34829, '2026-08-14'),
('00000000-0000-0000-0000-000000000004', 33617, '2026-08-15'),
('00000000-0000-0000-0000-000000000004', 33734, '2026-08-16'),
('00000000-0000-0000-0000-000000000004', 33869, '2026-08-17'),
('00000000-0000-0000-0000-000000000004', 34768, '2026-08-18'),
('00000000-0000-0000-0000-000000000004', 35433, '2026-08-19'),
('00000000-0000-0000-0000-000000000004', 35313, '2026-08-20'),

-- Cabai Hijau Biasa
('00000000-0000-0000-0000-000000000005', 27332, '2026-08-13'),
('00000000-0000-0000-0000-000000000005', 28283, '2026-08-14'),
('00000000-0000-0000-0000-000000000005', 28803, '2026-08-15'),
('00000000-0000-0000-0000-000000000005', 28331, '2026-08-16'),
('00000000-0000-0000-0000-000000000005', 27880, '2026-08-17'),
('00000000-0000-0000-0000-000000000005', 29115, '2026-08-18'),
('00000000-0000-0000-0000-000000000005', 28544, '2026-08-19'),
('00000000-0000-0000-0000-000000000005', 30930, '2026-08-20'),

-- Cabe Merah Keriting
('00000000-0000-0000-0000-000000000006', 39912, '2026-08-13'),
('00000000-0000-0000-0000-000000000006', 40214, '2026-08-14'),
('00000000-0000-0000-0000-000000000006', 37915, '2026-08-15'),
('00000000-0000-0000-0000-000000000006', 38182, '2026-08-16'),
('00000000-0000-0000-0000-000000000006', 37409, '2026-08-17'),
('00000000-0000-0000-0000-000000000006', 38544, '2026-08-18'),
('00000000-0000-0000-0000-000000000006', 39650, '2026-08-19'),
('00000000-0000-0000-0000-000000000006', 38409, '2026-08-20'),

-- Cabe Merah
('00000000-0000-0000-0000-000000000007', 49729, '2026-08-13'),
('00000000-0000-0000-0000-000000000007', 50794, '2026-08-14'),
('00000000-0000-0000-0000-000000000007', 50927, '2026-08-15'),
('00000000-0000-0000-0000-000000000007', 49091, '2026-08-16'),
('00000000-0000-0000-0000-000000000007', 48159, '2026-08-17'),
('00000000-0000-0000-0000-000000000007', 49403, '2026-08-18'),
('00000000-0000-0000-0000-000000000007', 52776, '2026-08-19'),
('00000000-0000-0000-0000-000000000007', 53936, '2026-08-20'),

-- Cabe Rawit Hijau
('00000000-0000-0000-0000-000000000008', 44126, '2026-08-13'),
('00000000-0000-0000-0000-000000000008', 44293, '2026-08-14'),
('00000000-0000-0000-0000-000000000008', 42926, '2026-08-15'),
('00000000-0000-0000-0000-000000000008', 42597, '2026-08-16'),
('00000000-0000-0000-0000-000000000008', 42954, '2026-08-17'),
('00000000-0000-0000-0000-000000000008', 45504, '2026-08-18'),
('00000000-0000-0000-0000-000000000008', 46678, '2026-08-19'),
('00000000-0000-0000-0000-000000000008', 45839, '2026-08-20'),

-- Cabe Rawit Merah
('00000000-0000-0000-0000-000000000009', 49934, '2026-08-13'),
('00000000-0000-0000-0000-000000000009', 50176, '2026-08-14'),
('00000000-0000-0000-0000-000000000009', 47695, '2026-08-15'),
('00000000-0000-0000-0000-000000000009', 48701, '2026-08-16'),
('00000000-0000-0000-0000-000000000009', 49144, '2026-08-17'),
('00000000-0000-0000-0000-000000000009', 50769, '2026-08-18'),
('00000000-0000-0000-0000-000000000009', 53804, '2026-08-19'),
('00000000-0000-0000-0000-000000000009', 53861, '2026-08-20'),

-- Beras Medium
('00000000-0000-0000-0000-000000000010', 13622, '2026-08-13'),
('00000000-0000-0000-0000-000000000010', 13691, '2026-08-14'),
('00000000-0000-0000-0000-000000000010', 13839, '2026-08-15'),
('00000000-0000-0000-0000-000000000010', 13810, '2026-08-16'),
('00000000-0000-0000-0000-000000000010', 13956, '2026-08-17'),
('00000000-0000-0000-0000-000000000010', 13716, '2026-08-18'),
('00000000-0000-0000-0000-000000000010', 13672, '2026-08-19'),
('00000000-0000-0000-0000-000000000010', 15976, '2026-08-20'),

-- Beras Premium
('00000000-0000-0000-0000-000000000011', 17325, '2026-08-13'),
('00000000-0000-0000-0000-000000000011', 14907, '2026-08-14'),
('00000000-0000-0000-0000-000000000011', 14870, '2026-08-15'),
('00000000-0000-0000-0000-000000000011', 14864, '2026-08-16'),
('00000000-0000-0000-0000-000000000011', 14898, '2026-08-17'),
('00000000-0000-0000-0000-000000000011', 14864, '2026-08-18'),
('00000000-0000-0000-0000-000000000011', 14851, '2026-08-19'),
('00000000-0000-0000-0000-000000000011', 14882, '2026-08-20'),

-- Jagung Manis
('00000000-0000-0000-0000-000000000012', 11464, '2026-08-13'),
('00000000-0000-0000-0000-000000000012', 11877, '2026-08-14'),
('00000000-0000-0000-0000-000000000012', 12240, '2026-08-15'),
('00000000-0000-0000-0000-000000000012', 11566, '2026-08-16'),
('00000000-0000-0000-0000-000000000012', 12428, '2026-08-17'),
('00000000-0000-0000-0000-000000000012', 12081, '2026-08-18'),
('00000000-0000-0000-0000-000000000012', 11789, '2026-08-19'),
('00000000-0000-0000-0000-000000000012', 11983, '2026-08-20');

-- 7. SEED DATA 36 PREDICTION RECORDS (3 Hari: 2026-08-23, 6 Hari: 2026-08-26, 8 Hari: 2026-08-28)
DELETE FROM public.price_predictions;

INSERT INTO public.price_predictions (commodity_id, predicted_date, predicted_price, confidence, model_name) VALUES
-- Bawang Bombay
('00000000-0000-0000-0000-000000000001', '2026-08-23', 32872, 89, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000001', '2026-08-26', 32832, 83, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000001', '2026-08-28', 32816, 78, 'TitikTani Forecast v1.0'),

-- Bawang Merah
('00000000-0000-0000-0000-000000000002', '2026-08-23', 32397, 88, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000002', '2026-08-26', 32537, 82, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000002', '2026-08-28', 32593, 77, 'TitikTani Forecast v1.0'),

-- Bawang Putih Cutting
('00000000-0000-0000-0000-000000000003', '2026-08-23', 40968, 88, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000003', '2026-08-26', 40826, 82, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000003', '2026-08-28', 40770, 77, 'TitikTani Forecast v1.0'),

-- Bawang Putih
('00000000-0000-0000-0000-000000000004', '2026-08-23', 35946, 87, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000004', '2026-08-26', 36445, 81, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000004', '2026-08-28', 36645, 76, 'TitikTani Forecast v1.0'),

-- Cabai Hijau Biasa
('00000000-0000-0000-0000-000000000005', '2026-08-23', 32000, 85, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000005', '2026-08-26', 32845, 79, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000005', '2026-08-28', 33182, 74, 'TitikTani Forecast v1.0'),

-- Cabe Merah Keriting
('00000000-0000-0000-0000-000000000006', '2026-08-23', 38207, 86, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000006', '2026-08-26', 38048, 80, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000006', '2026-08-28', 37984, 75, 'TitikTani Forecast v1.0'),

-- Cabe Merah
('00000000-0000-0000-0000-000000000007', '2026-08-23', 55949, 85, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000007', '2026-08-26', 57538, 79, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000007', '2026-08-28', 58173, 74, 'TitikTani Forecast v1.0'),

-- Cabe Rawit Hijau
('00000000-0000-0000-0000-000000000008', '2026-08-23', 46726, 85, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000008', '2026-08-26', 47425, 79, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000008', '2026-08-28', 47705, 74, 'TitikTani Forecast v1.0'),

-- Cabe Rawit Merah
('00000000-0000-0000-0000-000000000009', '2026-08-23', 56176, 84, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000009', '2026-08-26', 58004, 78, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000009', '2026-08-28', 58736, 73, 'TitikTani Forecast v1.0'),

-- Beras Medium
('00000000-0000-0000-0000-000000000010', '2026-08-23', 16353, 82, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000010', '2026-08-26', 16651, 76, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000010', '2026-08-28', 16770, 71, 'TitikTani Forecast v1.0'),

-- Beras Premium
('00000000-0000-0000-0000-000000000011', '2026-08-23', 14804, 82, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000011', '2026-08-26', 14742, 76, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000011', '2026-08-28', 14718, 71, 'TitikTani Forecast v1.0'),

-- Jagung Manis
('00000000-0000-0000-0000-000000000012', '2026-08-23', 11926, 86, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000012', '2026-08-26', 11881, 80, 'TitikTani Forecast v1.0'),
('00000000-0000-0000-0000-000000000012', '2026-08-28', 11863, 75, 'TitikTani Forecast v1.0')
ON CONFLICT (commodity_id, predicted_date) DO UPDATE
SET 
    predicted_price = EXCLUDED.predicted_price,
    confidence = EXCLUDED.confidence,
    model_name = EXCLUDED.model_name;
