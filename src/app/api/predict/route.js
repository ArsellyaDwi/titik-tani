import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { analyzeCommodityData } from '@/lib/analysis'

export const dynamic = 'force-dynamic'

const ALLOWED_HORIZONS = [3, 6, 8]

// Kalau nanti URL berubah, cukup ubah Environment Variable.
// Untuk lokal juga tetap bisa memakai fallback ini.
const ML_API_URL =
    process.env.ML_API_URL ||
    'https://acell.pythonanywhere.com'


// ============================================================
// PANGGIL ML API PYTHONANYWHERE
// ============================================================

async function runMLPrediction({
    commodityId,
    history,
    horizon
}) {
    try {
        const response = await fetch(
            `${ML_API_URL}/predict`,
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    commodityId,
                    horizon: Number(horizon),
                    history
                }),

                cache: 'no-store'
            }
        )

        let result

        try {
            result = await response.json()
        } catch {
            throw new Error(
                'ML API tidak mengembalikan JSON yang valid.'
            )
        }

        if (!response.ok) {
            throw new Error(
                result?.error ||
                `ML API gagal dengan status ${response.status}.`
            )
        }

        if (!result?.success) {
            throw new Error(
                result?.error ||
                'Model machine learning gagal melakukan prediksi.'
            )
        }

        return result

    } catch (error) {
        console.error(
            'ML API ERROR:',
            error
        )

        throw new Error(
            error?.message ||
            'Gagal terhubung ke layanan machine learning.'
        )
    }
}


// ============================================================
// POST /api/predict
// ============================================================

export async function POST(req) {
    try {

        // ====================================================
        // REQUEST BODY
        // ====================================================

        const body =
            await req.json()

        const {
            commodityId,
            commodityName,
            region = 'Jawa Barat',
            history,
            horizonDays = 3
        } = body


        // ====================================================
        // VALIDASI INPUT
        // ====================================================

        if (!commodityId) {
            return NextResponse.json(
                {
                    error:
                        'commodityId wajib disertakan.'
                },
                {
                    status: 400
                }
            )
        }

        if (
            !Array.isArray(history) ||
            history.length === 0
        ) {
            return NextResponse.json(
                {
                    error:
                        'Data histori harga wajib disertakan.'
                },
                {
                    status: 400
                }
            )
        }

        const selectedHorizon =
            Number(horizonDays)

        if (
            !ALLOWED_HORIZONS.includes(
                selectedHorizon
            )
        ) {
            return NextResponse.json(
                {
                    error:
                        'Horizon hanya boleh 3, 6, atau 8 hari.'
                },
                {
                    status: 400
                }
            )
        }


        // ====================================================
        // BERSIHKAN HISTORY
        // ====================================================

        const sortedHistory = history
            .map(item => ({
                date:
                    item.date ||
                    item.recorded_date,

                price:
                    Number(item.price)
            }))
            .filter(item =>
                item.date &&
                Number.isFinite(item.price) &&
                item.price > 0
            )
            .sort(
                (a, b) =>
                    new Date(a.date).getTime() -
                    new Date(b.date).getTime()
            )


        if (
            sortedHistory.length < 4
        ) {
            return NextResponse.json(
                {
                    error:
                        'Model ML membutuhkan minimal 4 histori harga.'
                },
                {
                    status: 400
                }
            )
        }


        // ====================================================
        // ANALISIS TAMBAHAN
        //
        // Bukan untuk predictedPrice.
        // predictedPrice berasal dari Random Forest Python.
        // ====================================================

        let analysisResult = null

        try {
            analysisResult =
                analyzeCommodityData(
                    {
                        id: commodityId,

                        name:
                            commodityName ||
                            'Komoditas',

                        slug:
                            String(
                                commodityId
                            )
                    },

                    sortedHistory
                )

        } catch (analysisError) {
            console.warn(
                'ANALYSIS ERROR:',
                analysisError
            )
        }


        // ====================================================
        // RANDOM FOREST VIA PYTHONANYWHERE
        // ====================================================

        const mlResult =
            await runMLPrediction({
                commodityId,

                history:
                    sortedHistory,

                horizon:
                    selectedHorizon
            })


        // ====================================================
        // VALIDASI OUTPUT ML
        // ====================================================

        const predictedPrice =
            Number(
                mlResult.predictedPrice
            )

        const currentPrice =
            Number(
                mlResult.currentPrice
            )

        const minPrice =
            Number(
                mlResult.minPrice
            )

        const maxPrice =
            Number(
                mlResult.maxPrice
            )

        const confidence =
            Number(
                mlResult.confidence
            )

        const changePercent =
            Number(
                mlResult.changePercent
            )


        if (
            !Number.isFinite(predictedPrice) ||
            predictedPrice <= 0
        ) {
            throw new Error(
                'Model menghasilkan predictedPrice yang tidak valid.'
            )
        }

        if (
            !Number.isFinite(currentPrice) ||
            currentPrice <= 0
        ) {
            throw new Error(
                'Model menghasilkan currentPrice yang tidak valid.'
            )
        }


        // ====================================================
        // REKOMENDASI BERDASARKAN HASIL ML
        // ====================================================

        let recommendation =
            'Pantau'

        let harvestAdvice =
            'Model memperkirakan harga relatif stabil hingga waktu panen.'


        if (
            mlResult.direction === 'Naik'
        ) {
            recommendation =
                'Pertimbangkan Tunda Panen'

            harvestAdvice =
                'Model memperkirakan harga meningkat. Jika kondisi tanaman memungkinkan, pertimbangkan menunggu hingga waktu panen yang dipilih.'
        }

        else if (
            mlResult.direction === 'Turun'
        ) {
            recommendation =
                'Pertimbangkan Panen Lebih Awal'

            harvestAdvice =
                'Model memperkirakan harga menurun. Pertimbangkan panen lebih awal jika kondisi tanaman dan kondisi lapangan memungkinkan.'
        }


        // ====================================================
        // SIMPAN KE SUPABASE
        // ====================================================

        if (supabase) {
            try {

                const predictionRow = {

                    commodity_id:
                        commodityId,

                    predicted_date:
                        mlResult.predictedDate,

                    predicted_price:
                        predictedPrice,

                    confidence,

                    model_name:
                        mlResult.model_name,

                    horizon:
                        Number(
                            mlResult.horizon
                        ),

                    direction:
                        mlResult.direction,

                    change_percent:
                        changePercent
                }


                const {
                    error: saveError
                } = await supabase
                    .from(
                        'price_predictions'
                    )
                    .upsert(
                        predictionRow,
                        {
                            onConflict:
                                'commodity_id,predicted_date'
                        }
                    )


                if (saveError) {
                    console.warn(
                        'SAVE PREDICTION ERROR:',
                        saveError
                    )
                }

            } catch (databaseError) {

                console.warn(
                    'DATABASE ERROR:',
                    databaseError
                )
            }
        }


        // ====================================================
        // RESPONSE FRONTEND
        // ====================================================

        const responsePayload = {

            commodity:
                commodityName ||
                'Komoditas',

            region:
                region ||
                'Jawa Barat',

            horizon:
                Number(
                    mlResult.horizon
                ),

            currentPrice,

            predictedPrice,

            predicted_price:
                predictedPrice,

            predictedDate:
                mlResult.predictedDate,

            predicted_date:
                mlResult.predictedDate,

            minPrice,

            maxPrice,

            changePercent,

            direction:
                mlResult.direction,

            trend:
                mlResult.direction,

            confidence,

            recommendation,

            harvestAdvice,

            explanation:
                analysisResult
                    ?.explanation ||
                '',

            insight:
                mlResult.insight,

            model_name:
                mlResult.model_name,

            prediction_source:
                'machine_learning',

            algorithm:
                'RandomForestRegressor'
        }


        return NextResponse.json(
            responsePayload
        )

    } catch (error) {

        console.error(
            'ERROR /api/predict:',
            error
        )

        return NextResponse.json(
            {
                error:
                    'Terjadi kegagalan saat menjalankan model prediksi harga.',

                details:
                    error?.message ||
                    'Unknown error'
            },
            {
                status: 500
            }
        )
    }
}