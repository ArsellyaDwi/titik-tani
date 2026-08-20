import { supabase } from '@/lib/supabase'
import ProductDetails from '@/components/ProductDetails'
import ProductDescription from '@/components/ProductDescription'
import LatestProducts from '@/components/LatestProducts'
import { notFound } from 'next/navigation'
import { calculatePredictions } from '@/lib/prediction'
import { analyzeCommodityData } from '@/lib/analysis'

export default async function ProductPage({ params }) {
    const { id } = await params

    if (!id) {
        notFound()
    }

    const rawId = decodeURIComponent(id).trim()

    // 1. Ambil data commodity dari Supabase berdasarkan slug atau id
    let commodity = null
    try {
        const { data: bySlug, error: slugErr } = await supabase
            .from('commodities')
            .select('*')
            .eq('slug', rawId)
            .maybeSingle()

        if (bySlug) {
            commodity = bySlug
        } else {
            const { data: byId } = await supabase
                .from('commodities')
                .select('*')
                .eq('id', rawId)
                .maybeSingle()
            commodity = byId
        }
    } catch (err) {
        console.error('Error fetching commodity from Supabase:', err)
    }

    if (!commodity) {
        notFound()
    }

    // 2. Ambil histori harga dari commodity_prices
    let history = []
    try {
        const { data: priceData, error: priceErr } = await supabase
            .from('commodity_prices')
            .select('*')
            .eq('commodity_id', commodity.id)
            .order('recorded_date', { ascending: true })

        if (priceErr) {
            console.error('COMMODITY PRICES SUPABASE ERROR:', priceErr)
        } else if (priceData && priceData.length > 0) {
            history = priceData.map(p => ({
                date: p.recorded_date,
                recorded_date: p.recorded_date,
                price: Number(p.price),
                source: 'Sentra Pasar Jawa Barat'
            }))
        }
    } catch (e) {
        console.error('GAGAL FETCH COMMODITY PRICES:', e)
    }

    // 3. Ambil data prediksi dari price_predictions
    let predictions = []
    try {
        const { data: predData, error: predErr } = await supabase
            .from('price_predictions')
            .select('*')
            .eq('commodity_id', commodity.id)
            .order('predicted_date', { ascending: true })

        if (predErr) {
            console.error('PRICE PREDICTIONS SUPABASE ERROR:', predErr)
        } else if (predData && predData.length > 0) {
            predictions = predData.map(p => ({
                commodity_id: p.commodity_id,
                predicted_date: p.predicted_date,
                predictedPrice: Number(p.predicted_price),
                predicted_price: Number(p.predicted_price),
                confidence: Number(p.confidence || 85),
                model_name: p.model_name || 'TitikTani Forecast v1.0'
            }))
        }
    } catch (e) {
        console.error('GAGAL FETCH PRICE PREDICTIONS:', e)
    }

    // Jika predictions belum ada di table, hitung secara dinamis dari riwayat harga
    if (predictions.length === 0 && history.length > 0) {
        predictions = calculatePredictions(history, commodity.id)
    }

    const analysis = analyzeCommodityData(commodity, history)

    const fullProduct = {
        ...commodity,
        region: commodity.region || 'Jawa Barat',
        province: commodity.region || 'Jawa Barat',
        historicalPrices: history,
        history,
        predictions,
        analysis
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full min-w-0">
            <ProductDetails product={fullProduct} />
            <ProductDescription product={fullProduct} />
            <div className="mt-12 pt-8 border-t border-slate-200">
                <LatestProducts />
            </div>
        </div>
    )
}

