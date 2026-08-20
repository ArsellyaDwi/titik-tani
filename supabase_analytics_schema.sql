-- 1. Buat Tabel Histori Harga Komoditas
CREATE TABLE IF NOT EXISTS public.commodity_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commodity_id UUID NOT NULL REFERENCES public.commodities(id) ON DELETE CASCADE,
    price NUMERIC NOT NULL,
    recorded_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commodity_prices_date ON public.commodity_prices(commodity_id, recorded_date);

-- 2. Buat Tabel Prediksi Harga AI
CREATE TABLE IF NOT EXISTS public.price_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commodity_id UUID NOT NULL REFERENCES public.commodities(id) ON DELETE CASCADE,
    predicted_date DATE NOT NULL,
    predicted_price NUMERIC NOT NULL,
    confidence NUMERIC NOT NULL DEFAULT 85,
    model_name TEXT DEFAULT 'TitikTani AI Engine v1.0',
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_price_predictions_date ON public.price_predictions(commodity_id, predicted_date);

-- 3. Row Level Security & Permissions
ALTER TABLE public.commodity_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read commodity_prices" ON public.commodity_prices FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert commodity_prices" ON public.commodity_prices FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow public read price_predictions" ON public.price_predictions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Allow public insert price_predictions" ON public.price_predictions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

GRANT ALL ON public.commodity_prices TO anon, authenticated, service_role;
GRANT ALL ON public.price_predictions TO anon, authenticated, service_role;
