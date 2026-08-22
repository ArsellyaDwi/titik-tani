/**
 * TitikTani AI Engine / Forecasting Module
 * Model: TitikTani Forecast v1.0
 *
 * Menghitung estimasi harga saat panen untuk horizon:
 * 3, 6, dan 8 hari.
 *
 * Tidak menggunakan Math.random().
 */

export const MODEL_NAME = 'TitikTani Forecast v1.0'

export const DISCLAIMER_TEXT =
    'Prediksi merupakan estimasi berdasarkan pola harga historis. Harga aktual saat panen dapat berbeda karena kondisi pasar, pasokan, permintaan, cuaca, dan faktor lainnya.'

export const DIRECTION_THRESHOLDS = {
    UP_MIN_PERCENT: 1.0,
    DOWN_MAX_PERCENT: -1.0
}

/* =========================================================
   FORMAT RUPIAH
========================================================= */

export function formatRupiah(val) {
    if (typeof val !== 'number' || Number.isNaN(val)) {
        if (typeof val === 'string') return val
        return '0'
    }

    return val.toLocaleString('id-ID')
}

/* =========================================================
   FORMAT TANGGAL INDONESIA
========================================================= */

export function formatDateIndo(dateStr) {
    if (!dateStr) return ''

    const parts = String(dateStr).split('-')

    if (parts.length === 3) {
        const months = [
            'Januari',
            'Februari',
            'Maret',
            'April',
            'Mei',
            'Juni',
            'Juli',
            'Agustus',
            'September',
            'Oktober',
            'November',
            'Desember'
        ]

        const monthIndex = parseInt(parts[1], 10) - 1

        return `${parseInt(parts[2], 10)} ${
            months[monthIndex] || parts[1]
        } ${parts[0]}`
    }

    return dateStr
}

/* =========================================================
   GENERATE PREDICTION
========================================================= */

export function generatePrediction(
    historicalPrices = [],
    horizon = 3,
    commodityId = ''
) {
    if (
        !Array.isArray(historicalPrices) ||
        historicalPrices.length === 0
    ) {
        return null
    }

    const sorted = [...historicalPrices]
        .map(item => ({
            date: item.date || item.recorded_date,
            price: Number(item.price)
        }))
        .filter(item => {
            return (
                item.date &&
                Number.isFinite(item.price) &&
                item.price > 0
            )
        })
        .sort((a, b) => {
            return (
                new Date(a.date).getTime() -
                new Date(b.date).getTime()
            )
        })

    if (sorted.length === 0) {
        return null
    }

    const prices = sorted.map(item => item.price)
    const n = prices.length

    const latestRecord = sorted[n - 1]
    const latestPrice = Number(latestRecord.price)
    const latestDateStr = latestRecord.date

    /*
     * PENTING:
     * Tanggal prediksi dihitung dari tanggal data TERBARU,
     * bukan dari tanggal request/API.
     */
    const latestDate = new Date(
        `${latestDateStr}T00:00:00Z`
    )

    const targetDate = new Date(latestDate)

    targetDate.setUTCDate(
        targetDate.getUTCDate() + Number(horizon)
    )

    const predictedDateStr =
        targetDate.toISOString().split('T')[0]

    const formattedPredictedDate =
        formatDateIndo(predictedDateStr)

    /* =====================================================
       JIKA HANYA ADA 1 DATA
    ===================================================== */

    if (n < 2) {
        return {
            commodity_id: commodityId,

            horizon: Number(horizon),

            predictedDate: predictedDateStr,
            predicted_date: predictedDateStr,
            formattedDate: formattedPredictedDate,

            currentPrice: latestPrice,

            predictedPrice: latestPrice,
            predicted_price: latestPrice,

            minPrice: Math.round(
                latestPrice * 0.96
            ),

            maxPrice: Math.round(
                latestPrice * 1.04
            ),

            changePercent: 0,

            direction: 'Stabil',

            confidence: 60,

            model_name: MODEL_NAME,

            insight:
                `Harga diperkirakan relatif stabil ` +
                `di sekitar Rp${formatRupiah(latestPrice)}/kg ` +
                `saat memasuki waktu panen ${horizon} hari lagi ` +
                `(${formattedPredictedDate}).`,

            disclaimer: DISCLAIMER_TEXT
        }
    }

    /* =====================================================
       1. PERUBAHAN HARGA HARIAN
    ===================================================== */

    const dailyChanges = []

    for (let i = 1; i < n; i++) {
        dailyChanges.push(
            prices[i] - prices[i - 1]
        )
    }

    /* =====================================================
       2. CAP OUTLIER
    ===================================================== */

    const cappedChanges = dailyChanges.map(
        (change, index) => {
            const basePrice = prices[index]

            const maxThreshold =
                basePrice * 0.045

            if (change > maxThreshold) {
                return maxThreshold
            }

            if (change < -maxThreshold) {
                return -maxThreshold
            }

            return change
        }
    )

    /* =====================================================
       3. WEIGHTED MOVING AVERAGE
    ===================================================== */

    let totalWeight = 0
    let weightedChangeSum = 0

    cappedChanges.forEach(
        (change, index) => {
            const weight = index + 1

            weightedChangeSum +=
                change * weight

            totalWeight += weight
        }
    )

    const weightedAvgDailyChange =
        totalWeight > 0
            ? weightedChangeSum / totalWeight
            : 0

    /* =====================================================
       4. VOLATILITAS
    ===================================================== */

    const meanPrice =
        prices.reduce(
            (sum, value) => sum + value,
            0
        ) / n

    const variance =
        prices.reduce(
            (sum, value) =>
                sum +
                Math.pow(
                    value - meanPrice,
                    2
                ),
            0
        ) / n

    const stdDev = Math.sqrt(variance)

    const cv =
        meanPrice > 0
            ? stdDev / meanPrice
            : 0.04

    /* =====================================================
       5. PARAMETER HORIZON
       
       SEKARANG:
       3 / 6 / 8
    ===================================================== */

    let dampingFactor
    let confidenceDrop
    let rangeMultiplier

    if (horizon === 3) {
        dampingFactor = 0.95
        confidenceDrop = 0
        rangeMultiplier = 1.0
    } else if (horizon === 6) {
        dampingFactor = 0.87
        confidenceDrop = 5
        rangeMultiplier = 1.35
    } else if (horizon === 8) {
        dampingFactor = 0.80
        confidenceDrop = 8
        rangeMultiplier = 1.55
    } else {
        /*
         * Fallback untuk horizon lain.
         * Tetapi frontend kita hanya memakai 3, 6, 8.
         */
        dampingFactor = Math.max(
            0.6,
            1 - horizon * 0.03
        )

        confidenceDrop = Math.min(
            25,
            horizon * 1.5
        )

        rangeMultiplier =
            Math.sqrt(horizon / 3)
    }

    /* =====================================================
       6. PROYEKSI HARGA
    ===================================================== */

    const projectedDelta =
        weightedAvgDailyChange *
        Number(horizon) *
        dampingFactor

    let predictedPrice =
        Math.round(
            latestPrice + projectedDelta
        )

    if (
        !Number.isFinite(predictedPrice) ||
        predictedPrice <= 0
    ) {
        predictedPrice =
            Math.round(
                latestPrice * 0.9
            )
    }

    /* =====================================================
       7. PERSENTASE PERUBAHAN
    ===================================================== */

    const rawChange =
        latestPrice > 0
            ? (
                (predictedPrice - latestPrice) /
                latestPrice
            ) * 100
            : 0

    const changePercent =
        Number(rawChange.toFixed(1))

    /* =====================================================
       8. ARAH HARGA
    ===================================================== */

    let direction = 'Stabil'

    if (
        changePercent >
        DIRECTION_THRESHOLDS.UP_MIN_PERCENT
    ) {
        direction = 'Naik'
    } else if (
        changePercent <
        DIRECTION_THRESHOLDS.DOWN_MAX_PERCENT
    ) {
        direction = 'Turun'
    }

    /* =====================================================
       9. RANGE HARGA
    ===================================================== */

    const baseMarginPercent =
        Math.max(
            0.025,
            Math.min(
                0.08,
                cv * 0.85
            )
        )

    const rangeMargin =
        Math.round(
            predictedPrice *
            baseMarginPercent *
            rangeMultiplier
        )

    const minPrice =
        Math.max(
            Math.round(latestPrice * 0.5),
            predictedPrice - rangeMargin
        )

    const maxPrice =
        predictedPrice + rangeMargin

    /* =====================================================
       10. CONFIDENCE
    ===================================================== */

    const baseConfidence =
        Math.max(
            68,
            Math.min(
                89,
                Math.round(
                    90 - cv * 140
                )
            )
        )

    const confidence =
        Math.max(
            60,
            Math.min(
                90,
                Math.round(
                    baseConfidence -
                    confidenceDrop
                )
            )
        )

    /* =====================================================
       11. INSIGHT
    ===================================================== */

    const formattedCurrent =
        formatRupiah(latestPrice)

    const formattedPred =
        formatRupiah(predictedPrice)

    const formattedMin =
        formatRupiah(minPrice)

    const formattedMax =
        formatRupiah(maxPrice)

    let insight = ''

    if (direction === 'Naik') {
        insight =
            `Harga diperkirakan berada di atas harga saat ini ` +
            `(Rp${formattedCurrent}/kg) pada waktu panen ` +
            `${horizon} hari lagi (${formattedPredictedDate}). ` +
            `Estimasi harga sekitar Rp${formattedPred}/kg ` +
            `dengan kisaran Rp${formattedMin} – Rp${formattedMax}/kg.`
    } else if (direction === 'Turun') {
        insight =
            `Harga diperkirakan berada di bawah harga saat ini ` +
            `(Rp${formattedCurrent}/kg) pada waktu panen ` +
            `${horizon} hari lagi (${formattedPredictedDate}). ` +
            `Estimasi harga sekitar Rp${formattedPred}/kg ` +
            `dengan kisaran Rp${formattedMin} – Rp${formattedMax}/kg.`
    } else {
        insight =
            `Harga diperkirakan tidak mengalami perubahan besar ` +
            `dari harga saat ini (Rp${formattedCurrent}/kg) ` +
            `hingga waktu panen ${horizon} hari lagi ` +
            `(${formattedPredictedDate}). ` +
            `Estimasi harga sekitar Rp${formattedPred}/kg ` +
            `dengan kisaran Rp${formattedMin} – Rp${formattedMax}/kg.`
    }

    /* =====================================================
       RETURN
    ===================================================== */

    return {
        commodity_id: commodityId,

        horizon: Number(horizon),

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
    }
}

/* =========================================================
   CALCULATE ALL PREDICTIONS

   INI BAGIAN PALING PENTING.

   Frontend:
   [3, 6, 8]

   Backend:
   [3, 6, 8]
========================================================= */

export function calculatePredictions(
    historicalPrices = [],
    commodityId = ''
) {
    const horizons = [3, 6, 8]

    return horizons
        .map(horizon =>
            generatePrediction(
                historicalPrices,
                horizon,
                commodityId
            )
        )
        .filter(Boolean)
}