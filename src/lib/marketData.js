import { supabase } from './supabase'
import { commodities as localCommodities, priceRecords as localPriceRecords } from './commodityData'
import { analyzeCommodityData, DISCLAIMER_TEXT } from './analysis'
import { calculatePredictions } from './prediction'

export const JAWA_REGIONS = ['Jawa Barat']

/**
 * Filter wilayah komoditas (Seluruh aplikasi berfokus pada Jawa Barat)
 */
export function matchJawaRegion(commodityRegion) {
    return true // Semua data adalah Jawa Barat
}

/**
 * Mengambil seluruh komoditas, data histori harga, dan prediksi dari Supabase.
 * Menggunakan Supabase sebagai single source of truth dengan fallback aman ke dataset lokal 12 komoditas.
 */
export async function fetchMarketData() {
    let rawCommodities = localCommodities
    let rawPrices = localPriceRecords
    let rawPredictions = []

    if (supabase) {
        try {
            // 1. Ambil data komoditas
            const { data: comData, error: comError } = await supabase
                .from('commodities')
                .select('*')
                .order('name', { ascending: true })

            if (comError) {
                console.error('Supabase commodities fetch error:', comError)
            } else if (comData && comData.length > 0) {
                rawCommodities = comData.map(c => ({
                    id: c.id,
                    name: c.name,
                    slug: c.slug,
                    category: c.category,
                    region: 'Jawa Barat',
                    province: 'Jawa Barat',
                    market: 'Sentra Pasar Jawa Barat',
                    unit: c.unit || 'kg',
                    price: Number(c.price),
                    defaultPrice: Number(c.price),
                    mrp: Math.round(Number(c.price) * 1.1),
                    change_percent: Number(c.change_percent || 0),
                    changePercentage: Number(c.change_percent || 0),
                    trend: c.trend || 'Stabil',
                    recommendation: c.recommendation || 'Pantau',
                    image_url: c.image_url || `/assets/images/${c.slug}.jpg`,
                    images: [c.image_url || `/assets/images/${c.slug}.jpg`],
                    is_popular: Boolean(c.is_popular),
                    description: c.description || 'Komoditas pangan Jawa Barat yang dipantau dalam sistem Titik Tani.',
                    analysisText: c.analysis
                }))
            }

            // 2. Ambil histori harga (commodity_prices)
            const { data: pData, error: pError } = await supabase
                .from('commodity_prices')
                .select('*')
                .order('recorded_date', { ascending: true })

            if (pError) {
                console.error('Supabase commodity_prices fetch error:', pError)
            } else if (pData && pData.length > 0) {
                rawPrices = pData.map(p => ({
                    id: p.id,
                    commodity_id: p.commodity_id,
                    price: Number(p.price),
                    date: p.recorded_date,
                    recorded_date: p.recorded_date,
                    source: 'Sentra Pasar Jawa Barat'
                }))
            }

            // 3. Ambil prediksi harga (price_predictions)
            const { data: predData, error: predError } = await supabase
                .from('price_predictions')
                .select('*')
                .order('predicted_date', { ascending: true })

            if (predError) {
                console.error('Supabase price_predictions fetch error:', predError)
            } else if (predData && predData.length > 0) {
                rawPredictions = predData.map(p => ({
                    id: p.id,
                    commodity_id: p.commodity_id,
                    predicted_date: p.predicted_date,
                    predicted_price: Number(p.predicted_price),
                    confidence: Number(p.confidence || 85),
                    model_name: p.model_name || 'TitikTani Forecast v1.0'
                }))
            }
        } catch (err) {
            console.error('Error saat query ke Supabase:', err)
        }
    }

    // Enrich komoditas dengan analisis & prediksi
    const enrichedList = rawCommodities.map(c => {
        // Cari rekaman harga yang sesuai
        const matchingPrices = rawPrices.filter(r => r.commodity_id === c.id || r.slug === c.slug)
        const analysis = analyzeCommodityData(c, matchingPrices.length > 0 ? matchingPrices : rawPrices)

        // Cari prediksi yang sesuai
        let commodityPredictions = rawPredictions.filter(p => p.commodity_id === c.id)
        if (commodityPredictions.length === 0) {
            commodityPredictions = calculatePredictions(analysis.historicalPrices || [], c.id)
        }

        return {
            ...c,
            region: 'Jawa Barat',
            price: analysis.currentPrice || c.price,
            change_percent: analysis.changePercentage,
            changePercentage: analysis.changePercentage,
            trend: analysis.trend || c.trend || 'Stabil',
            recommendation: analysis.recommendation || c.recommendation || 'Pantau',
            analysis,
            predictions: commodityPredictions
        }
    })

    const summary = {
        total: enrichedList.length,
        upCount: enrichedList.filter(c => c.trend === 'Naik').length,
        downCount: enrichedList.filter(c => c.trend === 'Turun').length,
        stableCount: enrichedList.filter(c => c.trend === 'Stabil').length,
        tungguCount: enrichedList.filter(c => c.recommendation === 'Tunggu').length,
        jualCount: enrichedList.filter(c => c.recommendation === 'Jual Sekarang').length,
        pantauCount: enrichedList.filter(c => c.recommendation === 'Pantau').length,
        disclaimer: DISCLAIMER_TEXT
    }

    return {
        commodities: enrichedList,
        priceRecords: rawPrices,
        predictions: rawPredictions,
        summary
    }
}

/**
 * Mengambil detail 1 komoditas berdasarkan slug atau ID
 */
export async function fetchCommodityBySlug(slugOrId) {
    const market = await fetchMarketData()
    const found = market.commodities.find(c => 
        c.slug === slugOrId || 
        c.id === slugOrId || 
        c.name.toLowerCase().replace(/\s+/g, '-') === slugOrId
    )

    if (found) {
        return found
    }

    // Fallback jika tidak ditemukan
    return market.commodities[0] || null
}
