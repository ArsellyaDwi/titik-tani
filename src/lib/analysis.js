import { calculatePredictions, DISCLAIMER_TEXT, formatRupiah } from './prediction.js'

export { DISCLAIMER_TEXT }

/**
 * Menganalisis pergerakan harga komoditas dan menghasilkan tren, rekomendasi keputusan panen/jual,
 * serta ringkasan analisis untuk petani.
 * 
 * Bobot Keputusan:
 * - Historical Trend = 30%
 * - Prediksi Panen 3 Hari = 35%
 * - Prediksi Panen 6 Hari = 22%
 * - Prediksi Panen 8 Hari = 13%
 * 
 * @param {Object} commodity - Objek komoditas
 * @param {Array} allPriceRecords - Seluruh rekaman harga historis
 * @returns {Object} Hasil analisis komprehensif
 */
export function analyzeCommodityData(commodity, allPriceRecords = []) {
    let records = []
    
    if (Array.isArray(allPriceRecords) && allPriceRecords.length > 0) {
        records = allPriceRecords
            .filter(r => (r.commodity_id === commodity.id || r.slug === commodity.slug))
            .sort((a, b) => new Date(a.date || a.recorded_date) - new Date(b.date || b.recorded_date))
    }

    // Jika tidak ada data rekaman, kembalikan nilai default aman
    if (!records || records.length === 0) {
        const defaultPrice = Number(commodity.price || commodity.defaultPrice || 30000)
        return {
            commodity_id: commodity.id,
            currentPrice: defaultPrice,
            previousPrice: defaultPrice,
            highest30d: defaultPrice,
            lowest30d: defaultPrice,
            priceDiff: 0,
            changePercentage: 0,
            trend: 'Stabil',
            recommendation: 'Pantau',
            harvestAdvice: 'Harga diperkirakan relatif stabil hingga waktu panen.',
            confidence: 80,
            explanation: 'Harga relatif stabil di sentra Jawa Barat. Pantau pergerakan pasar secara berkala.',
            analysis: 'Harga komoditas stabil di wilayah Jawa Barat.',
            insight: 'Harga relatif stabil di sentra Jawa Barat. Pantau pergerakan pasar secara berkala.',
            disclaimer: DISCLAIMER_TEXT,
            historicalPrices: [],
            predictions: []
        }
    }

    const n = records.length
    const currentRecord = records[n - 1]
    const currentPrice = Number(currentRecord.price)
    
    // Perbandingan harga hari sebelumnya (19 Aug -> 20 Aug)
    const prevRecord = n >= 2 ? records[n - 2] : records[0]
    const prevPrice = Number(prevRecord.price)
    const priceDiff = currentPrice - prevPrice
    const rawPct = prevPrice > 0 ? ((priceDiff / prevPrice) * 100) : 0
    const changePercentage = Number(rawPct.toFixed(1))

    // Hitung perubahan rentang 7-8 hari data historis
    const firstPrice = Number(records[0].price)
    const historicalChangePct = firstPrice > 0 ? (((currentPrice - firstPrice) / firstPrice) * 100) : 0

    // 1. Tentukan Trend Historis (Naik, Turun, Stabil)
    let trend = 'Stabil'
    if (historicalChangePct >= 1.5 || changePercentage >= 1.2) {
        trend = 'Naik'
    } else if (historicalChangePct <= -1.5 || changePercentage <= -1.2) {
        trend = 'Turun'
    } else {
        trend = 'Stabil'
    }

    // 2. Hitung Prediksi Panen (3, 6, 8 Hari)
    const predictions = calculatePredictions(records, commodity.id)
    const pred3 = predictions.find(p => p.horizon === 3) || predictions[0]
    const pred6 = predictions.find(p => p.horizon === 6) || predictions[1]
    const pred8 = predictions.find(p => p.horizon === 8) || predictions[2]

    // Skor Arah: Naik (+1), Turun (-1), Stabil (0)
    const getDirectionScore = (p) => {
        if (!p) return 0
        if (p.direction === 'Naik') return 1
        if (p.direction === 'Turun') return -1
        return 0
    }

    const histScore = trend === 'Naik' ? 1 : (trend === 'Turun' ? -1 : 0)
    const score3 = getDirectionScore(pred3)
    const score6 = getDirectionScore(pred6)
    const score8 = getDirectionScore(pred8)

    // Weighted Decision Score:
    // Historical Trend (30%) + Pred 3H (35%) + Pred 6H (22%) + Pred 8H (13%)
    const compositeScore = (histScore * 0.30) + (score3 * 0.35) + (score6 * 0.22) + (score8 * 0.13)

    // 3. Tentukan Rekomendasi
    let recommendation = 'Pantau'
    let harvestAdvice = 'Harga diperkirakan relatif stabil hingga waktu panen.'

    if (compositeScore >= 0.25) {
        recommendation = 'Tunggu'
        harvestAdvice = 'Potensi harga saat panen lebih tinggi. Pertimbangkan menahan stok atau menunggu waktu panen optimal.'
    } else if (compositeScore <= -0.25) {
        recommendation = 'Jual Sekarang'
        harvestAdvice = 'Harga berpotensi melemah saat memasuki waktu panen. Disarankan menjual stok siap panen lebih awal.'
    } else {
        recommendation = 'Pantau'
        harvestAdvice = 'Harga diperkirakan bergerak stabil dalam rentang normal hingga waktu panen.'
    }

    // 4. Susun Teks Analisis Deskriptif
    let analysisText = `Harga komoditas relatif stabil di sentra Jawa Barat (Rp${formatRupiah(currentPrice)}/kg) dengan fluktuasi harian dalam batas wajar.`
    if (trend === 'Naik') {
        analysisText = `Harga menunjukkan tren menguat dalam beberapa hari terakhir di sentra Jawa Barat (${changePercentage >= 0 ? '+' : ''}${changePercentage}% harian, saat ini Rp${formatRupiah(currentPrice)}/kg).`
    } else if (trend === 'Turun') {
        analysisText = `Harga menunjukkan kecenderungan terkoreksi menurun dalam beberapa hari terakhir di sentra Jawa Barat (${changePercentage}% harian, saat ini Rp${formatRupiah(currentPrice)}/kg).`
    }

    // Statistik harga
    const priceValues = records.map(r => Number(r.price))
    const highest30d = Math.max(...priceValues)
    const lowest30d = Math.min(...priceValues)

    // Confidence rata-rata
    const avgConfidence = predictions.length > 0
        ? Math.round(predictions.reduce((acc, p) => acc + p.confidence, 0) / predictions.length)
        : 82

    const historicalPrices = records.map(r => ({
        date: r.date || r.recorded_date,
        price: Number(r.price),
        source: r.source || 'Sentra Pasar Jawa Barat'
    }))

    return {
        commodity_id: commodity.id,
        currentPrice,
        previousPrice: prevPrice,
        highest30d,
        lowest30d,
        priceDiff,
        changePercentage,
        trend,
        recommendation,
        harvestAdvice,
        confidence: avgConfidence,
        explanation: analysisText,
        analysis: analysisText,
        insight: harvestAdvice,
        disclaimer: DISCLAIMER_TEXT,
        historicalPrices,
        predictions
    }
}
