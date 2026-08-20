import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generatePrediction, calculatePredictions, MODEL_NAME, DISCLAIMER_TEXT } from '@/lib/prediction'
import { analyzeCommodityData } from '@/lib/analysis'

export const dynamic = 'force-dynamic'

export async function POST(req) {
    try {
        const body = await req.json()
        const { commodityId, commodityName, region = 'Jawa Barat', history, horizonDays = 3 } = body

        if (!commodityId || !history || !Array.isArray(history) || history.length === 0) {
            return NextResponse.json(
                { error: 'Parameter commodityId dan data history harga wajib disertakan.' },
                { status: 400 }
            )
        }

        // Urutkan histori berdasarkan tanggal secara kronologis (terlama ke terbaru)
        const sortedHistory = [...history].sort(
            (a, b) => new Date(a.date || a.recorded_date) - new Date(b.date || b.recorded_date)
        )
        
        // Gunakan engine analisis Titik Tani
        const analysisResult = analyzeCommodityData(
            { id: commodityId, name: commodityName, slug: commodityId },
            sortedHistory
        )

        // Hitung estimasi panen horizon 3, 6, dan 8 hari
        const allPredictions = calculatePredictions(sortedHistory, commodityId)
        
        // Simpan hasil prediksi terbaru ke Supabase jika client aktif
        if (supabase) {
            try {
                const predictionRows = allPredictions.map(p => ({
                    commodity_id: commodityId,
                    predicted_date: p.predicted_date,
                    predicted_price: p.predicted_price,
                    confidence: p.confidence,
                    model_name: p.model_name || MODEL_NAME
                }))

                // Upsert/Insert records
                await supabase
                    .from('price_predictions')
                    .upsert(predictionRows, { onConflict: 'commodity_id, predicted_date' })
            } catch (dbErr) {
                console.warn('Gagal menyimpan prediksi ke tabel price_predictions:', dbErr)
            }
        }

        // Ambil prediksi horizon yang dipilih
        const selectedPred = allPredictions.find(p => p.horizon === Number(horizonDays)) || allPredictions[0]

        const responsePayload = {
            commodity: commodityName || 'Komoditas',
            region: 'Jawa Barat',
            horizon: selectedPred.horizon,
            predictedDate: selectedPred.predictedDate,
            formattedDate: selectedPred.formattedDate,
            currentPrice: selectedPred.currentPrice,
            predictedPrice: selectedPred.predictedPrice,
            minPrice: selectedPred.minPrice,
            maxPrice: selectedPred.maxPrice,
            changePercent: selectedPred.changePercent,
            direction: selectedPred.direction,
            trend: analysisResult.trend,
            confidence: selectedPred.confidence,
            recommendation: analysisResult.recommendation,
            harvestAdvice: analysisResult.harvestAdvice,
            explanation: analysisResult.explanation,
            insight: selectedPred.insight,
            disclaimer: DISCLAIMER_TEXT,
            predictions: allPredictions
        }

        return NextResponse.json(responsePayload)
    } catch (err) {
        console.error('Error pada endpoint /api/predict:', err)
        return NextResponse.json(
            { error: 'Terjadi kegagalan saat menjalankan prediksi panen.', details: err.message },
            { status: 500 }
        )
    }
}
