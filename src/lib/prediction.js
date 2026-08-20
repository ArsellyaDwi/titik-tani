/**
 * TitikTani AI Engine / Forecasting Module (MVP)
 * Model: TitikTani Forecast v1.0
 * 
 * Menghitung estimasi harga saat panen untuk horizon 3, 6, dan 8 hari
 * berdasarkan pola pergerakan data historis murni tanpa Math.random().
 * 
 * Menjawab pertanyaan petani:
 * "Jika saya panen 3 hari, 6 hari, atau 8 hari lagi, apakah harga komoditas diperkirakan
 * naik, turun, atau stabil dibanding harga sekarang, dan kira-kira harga jualnya berada di kisaran berapa?"
 */

export const MODEL_NAME = 'TitikTani Forecast v1.0';

export const DISCLAIMER_TEXT = "Prediksi merupakan estimasi berdasarkan pola harga historis. Harga aktual saat panen dapat berbeda karena kondisi pasar, pasokan, permintaan, cuaca, dan faktor lainnya.";

// Threshold perubahan harga untuk klasifikasi arah
export const DIRECTION_THRESHOLDS = {
    UP_MIN_PERCENT: 1.0,      // > +1.0% -> Naik
    DOWN_MAX_PERCENT: -1.0    // < -1.0% -> Turun
};

/**
 * Format angka ke Rupiah
 */
export function formatRupiah(val) {
    if (typeof val !== 'number' || isNaN(val)) {
        if (typeof val === 'string') return val;
        return '0';
    }
    return val.toLocaleString('id-ID');
}

/**
 * Format tanggal ISO (YYYY-MM-DD) ke Bahasa Indonesia (DD MMMM YYYY)
 */
export function formatDateIndo(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const months = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        const mIdx = parseInt(parts[1], 10) - 1;
        return `${parseInt(parts[2], 10)} ${months[mIdx] || parts[1]} ${parts[0]}`;
    }
    return dateStr;
}

/**
 * Menghitung estimasi prediksi panen untuk satu horizon tertentu atau seluruh horizon.
 * 
 * @param {Array<{date?: string, recorded_date?: string, price: number}>} historicalPrices - Riwayat harga terurut ASC
 * @param {number} horizon - Jumlah hari panen ke depan (3, 6, 8)
 * @param {string} commodityId - ID komoditas (opsional)
 * @returns {Object} Objek prediksi panen komprehensif
 */
export function generatePrediction(historicalPrices = [], horizon = 3, commodityId = '') {
    if (!Array.isArray(historicalPrices) || historicalPrices.length === 0) {
        return null;
    }

    const sorted = [...historicalPrices].sort(
        (a, b) => new Date(a.date || a.recorded_date) - new Date(b.date || b.recorded_date)
    );
    const prices = sorted.map(p => Number(p.price));
    const n = prices.length;

    const latestRecord = sorted[n - 1];
    const latestPrice = Number(latestRecord.price);
    const latestDateStr = latestRecord.date || latestRecord.recorded_date || '2026-08-20';
    const latestDate = new Date(latestDateStr + 'T00:00:00Z');

    // Tanggal target panen
    const targetDate = new Date(latestDate);
    targetDate.setUTCDate(targetDate.getUTCDate() + horizon);
    const predictedDateStr = targetDate.toISOString().split('T')[0];
    const formattedPredictedDate = formatDateIndo(predictedDateStr);

    if (n < 2) {
        return {
            commodity_id: commodityId,
            horizon,
            predictedDate: predictedDateStr,
            predicted_date: predictedDateStr,
            formattedDate: formattedPredictedDate,
            currentPrice: latestPrice,
            predictedPrice: latestPrice,
            predicted_price: latestPrice,
            minPrice: Math.round(latestPrice * 0.96),
            maxPrice: Math.round(latestPrice * 1.04),
            changePercent: 0,
            direction: 'Stabil',
            confidence: 75,
            model_name: MODEL_NAME,
            insight: `Harga diperkirakan relatif stabil di sekitar Rp${formatRupiah(latestPrice)}/kg saat memasuki waktu panen ${horizon} hari lagi (${formattedPredictedDate}).`,
            disclaimer: DISCLAIMER_TEXT
        };
    }

    // 1. Hitung Perubahan Harian (Daily Changes)
    const dailyChanges = [];
    for (let i = 1; i < n; i++) {
        dailyChanges.push(prices[i] - prices[i - 1]);
    }

    // 2. Outlier Handling: Cap pergerakan harian agar tidak menduplikasi lonjakan ekstrem
    // Misal lonjakan beras medium 19->20 Agustus tidak diekstrapolasi terus-menerus
    const cappedChanges = dailyChanges.map((change, idx) => {
        const base = prices[idx];
        const maxThreshold = base * 0.045; // Cap 4.5% fluktuasi per hari
        if (change > maxThreshold) return maxThreshold;
        if (change < -maxThreshold) return -maxThreshold;
        return change;
    });

    // 3. Weighted Moving Average (Data hari terbaru memiliki bobot lebih tinggi)
    let totalWeight = 0;
    let weightedChangeSum = 0;
    cappedChanges.forEach((change, index) => {
        const weight = index + 1; // Bobot bertahap: 1, 2, 3, ...
        weightedChangeSum += change * weight;
        totalWeight += weight;
    });

    const weightedAvgDailyChange = totalWeight > 0 ? (weightedChangeSum / totalWeight) : 0;

    // 4. Volatilitas Historis & Koefisien Variasi
    const meanPrice = prices.reduce((a, b) => a + b, 0) / n;
    const variance = prices.reduce((sum, val) => sum + Math.pow(val - meanPrice, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    const cv = meanPrice > 0 ? (stdDev / meanPrice) : 0.04; // Coeff of Variation

    // 5. Perhitungan Berdasarkan Horizon Waktu
    let dampingFactor = 0.95;
    let confidenceDrop = 0;
    let rangeMultiplier = 1.0;

    if (horizon === 3) {
        dampingFactor = 0.95;
        confidenceDrop = 0;
        rangeMultiplier = 1.0;
    } else if (horizon === 6) {
        dampingFactor = 0.85;
        confidenceDrop = 6;
        rangeMultiplier = 1.4;
    } else if (horizon === 8) {
        dampingFactor = 0.75;
        confidenceDrop = 11;
        rangeMultiplier = 1.7;
    } else {
        dampingFactor = Math.max(0.6, 1 - (horizon * 0.03));
        confidenceDrop = Math.min(25, horizon * 1.5);
        rangeMultiplier = Math.sqrt(horizon / 3);
    }

    // Proyeksi delta harga
    const projectedDelta = weightedAvgDailyChange * horizon * dampingFactor;
    let predictedPrice = Math.round(latestPrice + projectedDelta);

    if (predictedPrice <= 0) {
        predictedPrice = Math.round(latestPrice * 0.9);
    }

    // Perubahan persentase dari harga sekarang
    const rawChange = ((predictedPrice - latestPrice) / latestPrice) * 100;
    const changePercent = Number(rawChange.toFixed(1));

    // Arah Harga (Naik, Turun, Stabil)
    let direction = 'Stabil';
    if (changePercent > DIRECTION_THRESHOLDS.UP_MIN_PERCENT) {
        direction = 'Naik';
    } else if (changePercent < DIRECTION_THRESHOLDS.DOWN_MAX_PERCENT) {
        direction = 'Turun';
    } else {
        direction = 'Stabil';
    }

    // 6. Kisaran Harga (Min & Max) berdasarkan volatilitas dan horizon panen
    // Semakin volatile & semakin jauh horizon, kisaran semakin lebar
    const baseMarginPercent = Math.max(0.025, Math.min(0.08, cv * 0.85));
    const rangeMargin = Math.round(predictedPrice * baseMarginPercent * rangeMultiplier);

    const minPrice = Math.max(Math.round(latestPrice * 0.5), predictedPrice - rangeMargin);
    const maxPrice = predictedPrice + rangeMargin;

    // 7. Confidence Score (Rentang 60% - 90%)
    // Volatilitas tinggi -> confidence lebih rendah, horizon jauh -> confidence lebih rendah
    const baseConfidence = Math.max(68, Math.min(89, Math.round(90 - (cv * 140))));
    const confidence = Math.max(60, Math.min(90, Math.round(baseConfidence - confidenceDrop)));

    // 8. Insight Singkat Kontekstual untuk Petani
    let insight = '';
    const formattedCurrent = formatRupiah(latestPrice);
    const formattedPred = formatRupiah(predictedPrice);
    const formattedMin = formatRupiah(minPrice);
    const formattedMax = formatRupiah(maxPrice);

    if (direction === 'Naik') {
        insight = `Harga diperkirakan berada di atas harga saat ini (Rp${formattedCurrent}/kg) pada waktu panen ${horizon} hari lagi (${formattedPredictedDate}). Perkiraan harga bergerak dalam kisaran Rp${formattedMin} – Rp${formattedMax}/kg.`;
    } else if (direction === 'Turun') {
        insight = `Harga diperkirakan berada di bawah harga saat ini (Rp${formattedCurrent}/kg) pada waktu panen ${horizon} hari lagi (${formattedPredictedDate}). Perkiraan harga bergerak dalam kisaran Rp${formattedMin} – Rp${formattedMax}/kg.`;
    } else {
        insight = `Harga diperkirakan tidak mengalami perubahan besar dari harga saat ini (Rp${formattedCurrent}/kg) hingga waktu panen ${horizon} hari lagi (${formattedPredictedDate}). Perkiraan harga bergerak dalam kisaran Rp${formattedMin} – Rp${formattedMax}/kg.`;
    }

    return {
        commodity_id: commodityId,
        horizon,
        predictedDate: predictedDateStr,
        predicted_date: predictedDateStr,
        formattedDate: formattedPredictedDate,
        currentPrice: latestPrice,
        predictedPrice,
        predicted_price: predictedPrice,
        minPrice,
        maxPrice,
        changePercent,
        direction,
        confidence,
        model_name: MODEL_NAME,
        insight,
        disclaimer: DISCLAIMER_TEXT
    };
}

/**
 * Menghasilkan kumpulan prediksi panen untuk 3 horizon (3, 6, 8 hari).
 * 
 * @param {Array<{date?: string, recorded_date?: string, price: number}>} historicalPrices - Rekaman harga historis
 * @param {string} commodityId - ID komoditas
 * @returns {Array<Object>} Array 3 objek prediksi panen
 */
export function calculatePredictions(historicalPrices = [], commodityId = '') {
    const horizons = [3, 6, 8];
    return horizons.map(h => generatePrediction(historicalPrices, h, commodityId)).filter(Boolean);
}
