import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { analyzeCommodityData } from '@/lib/analysis'

import { execFile } from 'child_process'
import { promisify } from 'util'
import path from 'path'


// ============================================================
// NEXT.JS CONFIG
// ============================================================

// WAJIB Node.js runtime karena kita memakai child_process
export const runtime = 'nodejs'

export const dynamic = 'force-dynamic'


// ============================================================
// CONFIG
// ============================================================

const execFileAsync = promisify(execFile)

const ALLOWED_HORIZONS = [3, 6, 8]

// Kalau command Python kamu berbeda,
// bisa set di .env:
// PYTHON_BIN=python
//
// Windows umumnya cukup "python"
const PYTHON_BIN =
    process.env.PYTHON_BIN || 'python'


// ============================================================
// JALANKAN MODEL PYTHON
// ============================================================

async function runPythonPrediction({
    commodityId,
    history,
    horizon
}) {
    // Lokasi:
    // project/ml/predict.py
    const pythonScript = path.join(
        process.cwd(),
        'ml',
        'predict.py'
    )

    const payload = {
        commodityId,
        horizon: Number(horizon),
        history
    }

    const inputJson = JSON.stringify(payload)

    try {
        const {
            stdout,
            stderr
        } = await execFileAsync(
            PYTHON_BIN,
            [
                pythonScript,
                inputJson
            ],
            {
                cwd: process.cwd(),

                // supaya output Python cukup besar tetap aman
                maxBuffer:
                    1024 * 1024 * 10,

                windowsHide: true
            }
        )

        if (stderr && stderr.trim()) {
            console.warn(
                'PYTHON STDERR:',
                stderr
            )
        }

        if (!stdout || !stdout.trim()) {
            throw new Error(
                'Model Python tidak mengembalikan output.'
            )
        }

        // predict.py kita mengeluarkan JSON
        const lines = stdout
            .trim()
            .split(/\r?\n/)
            .filter(Boolean)

        // Ambil baris terakhir untuk berjaga-jaga
        // kalau Python mengeluarkan log tambahan
        const lastLine =
            lines[lines.length - 1]

        let result

        try {
            result = JSON.parse(
                lastLine
            )
        } catch {
            console.error(
                'OUTPUT PYTHON:',
                stdout
            )

            throw new Error(
                'Output model Python bukan JSON yang valid.'
            )
        }

        if (!result.success) {
            throw new Error(
                result.error ||
                'Model machine learning gagal melakukan prediksi.'
            )
        }

        return result

    } catch (error) {
        console.error(
            'PYTHON PREDICTION ERROR:',
            error
        )

        throw new Error(
            error?.message ||
            'Gagal menjalankan model machine learning.'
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
        // VALIDASI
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
                Number.isFinite(
                    item.price
                ) &&
                item.price > 0
            )
            .sort(
                (a, b) =>
                    new Date(a.date) -
                    new Date(b.date)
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
        // Ini BUKAN yang menghitung predictedPrice.
        //
        // Harga prediksi akan berasal dari Random Forest.
        // analyzeCommodityData hanya dipakai untuk
        // rekomendasi/penjelasan.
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
        } catch (
        analysisError
        ) {
            console.warn(
                'ANALYSIS ERROR:',
                analysisError
            )
        }


        // ====================================================
        // RANDOM FOREST PREDICTION
        // ====================================================

        const mlResult =
            await runPythonPrediction({
                commodityId,
                history:
                    sortedHistory,
                horizon:
                    selectedHorizon
            })


        // ====================================================
        // VALIDASI OUTPUT MODEL
        // ====================================================

        const predictedPrice =
            Number(
                mlResult.predictedPrice
            )

        const currentPrice =
            Number(
                mlResult.currentPrice
            )

        if (
            !Number.isFinite(
                predictedPrice
            ) ||
            predictedPrice <= 0
        ) {
            throw new Error(
                'Model menghasilkan predictedPrice yang tidak valid.'
            )
        }


        // ====================================================
        // SIMPAN KE SUPABASE
        // ====================================================

        if (supabase) {
            try {

                const predictionRow = {
                    commodity_id: commodityId,

                    predicted_date: mlResult.predictedDate,

                    predicted_price: predictedPrice,

                    confidence: Number(
                        mlResult.confidence
                    ),

                    model_name:
                        mlResult.model_name,

                    horizon:
                        Number(mlResult.horizon),

                    direction:
                        mlResult.direction,

                    change_percent:
                        Number(
                            mlResult.changePercent
                        )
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

            } catch (
            databaseError
            ) {
                console.warn(
                    'DATABASE ERROR:',
                    databaseError
                )
            }
        }


        // ====================================================
        // REKOMENDASI
        // ====================================================

        let recommendation = 'Pantau'
        let harvestAdvice =
            'Harga diperkirakan relatif stabil hingga waktu panen.'

        if (mlResult.direction === 'Naik') {
            recommendation = 'Pertimbangkan Tunda Panen'

            harvestAdvice =
                'Model memperkirakan harga meningkat. Jika kondisi tanaman memungkinkan, pertimbangkan menunggu hingga waktu panen yang dipilih.'
        }

        else if (mlResult.direction === 'Turun') {
            recommendation = 'Pertimbangkan Panen Lebih Awal'

            harvestAdvice =
                'Model memperkirakan harga menurun. Pertimbangkan panen lebih awal jika kondisi tanaman dan kondisi lapangan memungkinkan.'
        }

        else {
            recommendation = 'Pantau'

            harvestAdvice =
                'Model memperkirakan harga relatif stabil hingga waktu panen.'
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

            minPrice:
                Number(
                    mlResult.minPrice
                ),

            maxPrice:
                Number(
                    mlResult.maxPrice
                ),

            changePercent:
                Number(
                    mlResult.changePercent
                ),

            direction:
                mlResult.direction,

            trend:
                mlResult.direction,

            confidence:
                Number(
                    mlResult.confidence
                ),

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

            // berguna untuk memastikan frontend
            // benar-benar memakai ML
            prediction_source:
                'machine_learning',

            algorithm:
                'RandomForestRegressor'
        }


        // ====================================================
        // SUCCESS
        // ====================================================

        return NextResponse.json(
            responsePayload
        )

    } catch (error) {

        // ====================================================
        // ERROR
        // ====================================================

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