'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { RefreshCw, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import {
    formatRupiah,
    formatDateIndo,
    DISCLAIMER_TEXT
} from '@/lib/prediction'

export default function PredictionPage() {
    const [commodities, setCommodities] = useState([])
    const [selectedCommodityId, setSelectedCommodityId] = useState('')
    const [horizon, setHorizon] = useState(3)

    const [loading, setLoading] = useState(false)
    const [loadingInitial, setLoadingInitial] = useState(true)

    const [result, setResult] = useState(null)
    const [savedPredictions, setSavedPredictions] = useState([])

    const formatDateShort = (dateStr) => {
        if (!dateStr) return '-'

        const d = new Date(`${dateStr}T00:00:00`)

        if (Number.isNaN(d.getTime())) {
            return dateStr
        }

        return d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        })
    }

    const loadSavedPredictions = async () => {
        const { data, error } = await supabase
            .from('price_predictions')
            .select(`
                *,
                commodities (
                    name,
                    region
                )
            `)
            .order('created_at', {
                ascending: false
            })
            .limit(24)

        if (error) {
            console.error('PREDICTION HISTORY ERROR:', error)
            return
        }

        setSavedPredictions(data || [])
    }

    useEffect(() => {
        async function loadInitial() {
            setLoadingInitial(true)

            try {
                const { data, error } = await supabase
                    .from('commodities')
                    .select('*')
                    .order('name', {
                        ascending: true
                    })

                if (error) {
                    console.error('COMMODITIES ERROR:', error)
                    toast.error('Gagal memuat daftar komoditas.')
                    return
                }

                const list = data || []

                setCommodities(list)

                if (list.length > 0) {
                    setSelectedCommodityId(String(list[0].id))
                }

                await loadSavedPredictions()
            } catch (error) {
                console.error('LOAD PREDICTION PAGE ERROR:', error)
                toast.error('Gagal memuat halaman prediksi.')
            } finally {
                setLoadingInitial(false)
            }
        }

        loadInitial()
    }, [])

    const activeCommodity = commodities.find(
        c => String(c.id) === String(selectedCommodityId)
    )

    const handleCommodityChange = (event) => {
        setSelectedCommodityId(event.target.value)
        setResult(null)
    }

    const handleHorizonChange = (days) => {
        setHorizon(days)
        setResult(null)
    }

    const handlePredict = async () => {
        if (!activeCommodity) {
            toast.error('Pilih komoditas terlebih dahulu.')
            return
        }

        setLoading(true)
        setResult(null)

        try {
            const {
                data: historyData,
                error: historyError
            } = await supabase
                .from('commodity_prices')
                .select('recorded_date, price')
                .eq('commodity_id', activeCommodity.id)
                .order('recorded_date', {
                    ascending: true
                })

            if (historyError) {
                throw new Error(
                    `Gagal mengambil histori harga: ${historyError.message}`
                )
            }

            let history = (historyData || [])
                .map(item => ({
                    date: item.recorded_date,
                    price: Number(item.price)
                }))
                .filter(item =>
                    item.date &&
                    Number.isFinite(item.price)
                )

            // Fallback jika data histori berada di object commodity
            if (
                history.length === 0 &&
                Array.isArray(activeCommodity.history)
            ) {
                history = activeCommodity.history
                    .map(item => ({
                        date: item.date || item.recorded_date,
                        price: Number(item.price)
                    }))
                    .filter(item =>
                        item.date &&
                        Number.isFinite(item.price)
                    )
            }

            if (history.length === 0) {
                throw new Error(
                    `Belum ada data histori harga untuk ${activeCommodity.name}.`
                )
            }

            const response = await fetch('/api/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    commodityId: activeCommodity.id,
                    commodityName: activeCommodity.name,
                    region: activeCommodity.region || 'Jawa Barat',
                    history,
                    horizonDays: Number(horizon)
                })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data?.error || 'Gagal memproses prediksi.'
                )
            }

            setResult(data)

            toast.success(
                `Estimasi ${activeCommodity.name} untuk ${horizon} hari selesai.`
            )

            await loadSavedPredictions()
        } catch (error) {
            console.error('PREDICTION ERROR:', error)

            toast.error(
                error?.message ||
                'Gagal memproses estimasi harga.'
            )
        } finally {
            setLoading(false)
        }
    }

    const isUp = result?.direction === 'Naik'
    const isDown = result?.direction === 'Turun'
    const isStable = result?.direction === 'Stabil'

    if (loadingInitial) {
        return (
            <div className="w-full flex items-center justify-center py-20">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                    <RefreshCw
                        size={16}
                        className="animate-spin"
                    />
                    Memuat data prediksi...
                </div>
            </div>
        )
    }

    return (
        <div className="w-full min-w-0 space-y-6">

            {/* HEADER */}
            <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
                    Prediksi Harga Saat Panen (Jawa Barat)
                </h1>

                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Estimasi harga komoditas jika panen dilakukan
                    3 hari, 6 hari, atau 8 hari ke depan.
                </p>

                <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                    Prediksi menggunakan pola pergerakan harga historis
                    dan bukan harga aktual masa depan.
                </p>
            </div>

            {/* PARAMETER */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-5">

                <div className="pb-3 border-b border-slate-100">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Parameter Estimasi Waktu Panen
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    {/* KOMODITAS */}
                    <div>
                        <label className="block text-xs text-slate-500 mb-1.5">
                            Pilih Komoditas
                        </label>

                        <div className="relative">
                            <select
                                value={selectedCommodityId}
                                onChange={handleCommodityChange}
                                className="
                                    w-full
                                    appearance-none
                                    border border-slate-200
                                    rounded-md
                                    bg-white
                                    text-slate-700
                                    text-xs sm:text-sm
                                    px-3 py-2.5
                                    pr-9
                                    outline-none
                                    focus:border-green-600
                                    focus:ring-1
                                    focus:ring-green-600
                                    cursor-pointer
                                "
                            >
                                {commodities.length === 0 && (
                                    <option value="">
                                        Tidak ada komoditas
                                    </option>
                                )}

                                {commodities.map(commodity => (
                                    <option
                                        key={commodity.id}
                                        value={commodity.id}
                                    >
                                        {commodity.name}
                                        {' '}
                                        ({commodity.region || 'Jawa Barat'})
                                    </option>
                                ))}
                            </select>

                            <ChevronDown
                                size={15}
                                className="
                                    absolute
                                    right-3
                                    top-1/2
                                    -translate-y-1/2
                                    text-slate-400
                                    pointer-events-none
                                "
                            />
                        </div>
                    </div>

                    {/* HORIZON */}
                    <div>
                        <label className="block text-xs text-slate-500 mb-1.5">
                            Horizon Waktu Panen
                        </label>

                        <div className="
                            flex
                            items-center
                            gap-1
                            border border-slate-200
                            rounded-md
                            p-1
                            bg-white
                            h-10
                        ">
                            {[3, 6, 8].map(days => (
                                <button
                                    key={days}
                                    type="button"
                                    onClick={() => handleHorizonChange(days)}
                                    className={`
                                        flex-1
                                        h-full
                                        rounded
                                        text-xs
                                        transition
                                        cursor-pointer
                                        ${
                                            horizon === days
                                                ? 'bg-green-600 text-white font-semibold'
                                                : 'text-slate-600 hover:bg-slate-50'
                                        }
                                    `}
                                >
                                    {days} Hari
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* BUTTON */}
                    <div className="flex items-end">
                        <button
                            type="button"
                            onClick={handlePredict}
                            disabled={
                                loading ||
                                !activeCommodity ||
                                commodities.length === 0
                            }
                            className="
                                w-full
                                h-10
                                bg-green-600
                                hover:bg-green-700
                                disabled:bg-green-600
                                disabled:opacity-50
                                text-white
                                text-xs sm:text-sm
                                rounded-md
                                px-4
                                font-medium
                                transition
                                flex
                                items-center
                                justify-center
                                gap-2
                                cursor-pointer
                            "
                        >
                            {loading && (
                                <RefreshCw
                                    size={15}
                                    className="animate-spin"
                                />
                            )}

                            {loading
                                ? 'Menghitung...'
                                : 'Hitung Estimasi Panen'
                            }
                        </button>
                    </div>
                </div>

                {/* HASIL */}
                {result && (
                    <div className="pt-5 border-t border-slate-100 space-y-4">

                        {/* TARGET */}
                        <div className="
                            flex
                            flex-col
                            sm:flex-row
                            sm:items-center
                            sm:justify-between
                            gap-2
                            p-3
                            rounded-lg
                            bg-green-50
                            border border-green-100
                        ">
                            <div>
                                <p className="text-[11px] text-green-700">
                                    Target Waktu Panen
                                </p>

                                <p className="text-sm font-bold text-green-900">
                                    {result.horizon || horizon} hari lagi
                                </p>
                            </div>

                            <div className="text-left sm:text-right">
                                <p className="text-[11px] text-green-700">
                                    Perkiraan Tanggal
                                </p>

                                <p className="text-sm font-bold text-green-900">
                                    {formatDateIndo(
                                        result.predictedDate ||
                                        result.predicted_date
                                    )}
                                </p>
                            </div>
                        </div>

                        {/* METRICS */}
                        <div className="
                            grid
                            grid-cols-2
                            lg:grid-cols-4
                            gap-3
                        ">

                            {/* CURRENT */}
                            <div className="
                                p-3
                                rounded-lg
                                border border-slate-200
                                bg-slate-50
                            ">
                                <p className="text-[11px] text-slate-500 mb-1">
                                    Harga Saat Ini
                                </p>

                                <p className="
                                    text-sm sm:text-base
                                    font-bold
                                    text-slate-900
                                ">
                                    Rp{formatRupiah(
                                        Number(result.currentPrice)
                                    )}
                                    /kg
                                </p>
                            </div>

                            {/* PREDICTED */}
                            <div className="
                                p-3
                                rounded-lg
                                border border-green-200
                                bg-green-50
                            ">
                                <p className="
                                    text-[11px]
                                    text-green-700
                                    mb-1
                                    font-medium
                                ">
                                    Estimasi Saat Panen
                                </p>

                                <p className="
                                    text-sm sm:text-base
                                    font-extrabold
                                    text-green-900
                                ">
                                    Rp{formatRupiah(
                                        Number(result.predictedPrice)
                                    )}
                                    /kg
                                </p>
                            </div>

                            {/* RANGE */}
                            <div className="
                                p-3
                                rounded-lg
                                border border-slate-200
                                bg-slate-50
                            ">
                                <p className="text-[11px] text-slate-500 mb-1">
                                    Kisaran Harga
                                </p>

                                <p className="
                                    text-xs sm:text-sm
                                    font-bold
                                    text-slate-800
                                ">
                                    Rp{formatRupiah(
                                        Number(result.minPrice)
                                    )}
                                    {' – '}
                                    Rp{formatRupiah(
                                        Number(result.maxPrice)
                                    )}
                                    /kg
                                </p>
                            </div>

                            {/* DIRECTION */}
                            <div className="
                                p-3
                                rounded-lg
                                border border-slate-200
                                bg-slate-50
                            ">
                                <p className="text-[11px] text-slate-500 mb-1">
                                    Arah & Perubahan
                                </p>

                                <p className={`
                                    text-sm
                                    font-bold
                                    ${
                                        isUp
                                            ? 'text-emerald-600'
                                            : isDown
                                                ? 'text-rose-600'
                                                : 'text-slate-800'
                                    }
                                `}>
                                    {result.direction || 'Stabil'}
                                    {' '}
                                    (
                                    {Number(result.changePercent) >= 0
                                        ? `+${result.changePercent}%`
                                        : `${result.changePercent}%`
                                    }
                                    )
                                </p>
                            </div>
                        </div>

                        {/* INSIGHT */}
                        <div className="
                            p-4
                            bg-slate-50
                            rounded-lg
                            border border-slate-200
                            space-y-3
                        ">
                            <div>
                                <p className="
                                    text-xs
                                    font-semibold
                                    text-slate-900
                                ">
                                    Insight untuk Petani
                                </p>

                                <p className="
                                    text-xs
                                    text-slate-600
                                    mt-1
                                    leading-relaxed
                                ">
                                    {result.insight}
                                </p>
                            </div>

                            <div className="
                                pt-3
                                border-t border-slate-200
                                flex
                                flex-col
                                sm:flex-row
                                sm:items-center
                                sm:justify-between
                                gap-2
                            ">
                                <div className="text-xs text-slate-500">
                                    Rekomendasi:{' '}

                                    <strong className="text-slate-800">
                                        {result.recommendation || 'Pantau'}
                                    </strong>

                                    {result.harvestAdvice && (
                                        <span>
                                            {' '}
                                            ({result.harvestAdvice})
                                        </span>
                                    )}
                                </div>

                                <div className="
                                    inline-flex
                                    w-fit
                                    items-center
                                    bg-white
                                    border border-slate-200
                                    rounded
                                    px-2 py-1
                                    text-[11px]
                                    font-medium
                                    text-slate-600
                                ">
                                    Confidence:
                                    {' '}
                                    {result.confidence ?? 0}%
                                </div>
                            </div>
                        </div>

                        {/* MODEL */}
                        <div className="
                            flex
                            flex-col
                            sm:flex-row
                            sm:items-center
                            sm:justify-between
                            gap-1
                            text-[10px]
                            text-slate-400
                        ">
                            <span>
                                Model:{' '}
                                {result.model_name ||
                                    'TitikTani Forecast v1.0'}
                            </span>

                            <span className="italic">
                                {DISCLAIMER_TEXT}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* HISTORY */}
            <div className="
                border border-slate-200
                rounded-lg
                bg-white
                overflow-hidden
                min-w-0
            ">
                <div className="
                    p-4
                    border-b border-slate-100
                ">
                    <h2 className="
                        text-sm
                        font-semibold
                        text-slate-800
                    ">
                        Tabel Estimasi Panen Tersimpan
                    </h2>

                    <p className="
                        text-[11px]
                        text-slate-400
                        mt-0.5
                    ">
                        Riwayat hasil prediksi yang telah dihitung.
                    </p>
                </div>

                {savedPredictions.length > 0 ? (
                    <div className="w-full overflow-x-auto">
                        <table className="
                            w-full
                            min-w-[650px]
                            text-left
                            text-xs
                        ">
                            <thead className="
                                bg-slate-50
                                text-slate-500
                                border-b border-slate-200
                            ">
                                <tr>
                                    <th className="py-3 px-4 font-medium">
                                        Komoditas
                                    </th>

                                    <th className="py-3 px-4 font-medium">
                                        Horizon
                                    </th>

                                    <th className="py-3 px-4 font-medium">
                                        Target Panen
                                    </th>

                                    <th className="py-3 px-4 font-medium">
                                        Estimasi Harga
                                    </th>

                                    <th className="py-3 px-4 font-medium">
                                        Arah
                                    </th>

                                    <th className="py-3 px-4 font-medium">
                                        Confidence
                                    </th>

                                    <th className="py-3 px-4 font-medium">
                                        Model
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="
                                divide-y
                                divide-slate-100
                                text-slate-700
                            ">
                                {savedPredictions.map((row, index) => {
                                    const savedDirection =
                                        row.direction ||
                                        row.trend ||
                                        'Stabil'

                                    return (
                                        <tr
                                            key={row.id || index}
                                            className="
                                                hover:bg-slate-50
                                                transition
                                            "
                                        >
                                            <td className="
                                                py-3 px-4
                                                font-medium
                                                text-slate-800
                                                whitespace-nowrap
                                            ">
                                                {row.commodities?.name ||
                                                    row.commodity_name ||
                                                    'Komoditas'}
                                            </td>

                                            <td className="
                                                py-3 px-4
                                                whitespace-nowrap
                                            ">
                                                {row.horizon
                                                    ? `${row.horizon} Hari`
                                                    : '-'}
                                            </td>

                                            <td className="
                                                py-3 px-4
                                                whitespace-nowrap
                                            ">
                                                {formatDateShort(
                                                    row.predicted_date
                                                )}
                                            </td>

                                            <td className="
                                                py-3 px-4
                                                font-semibold
                                                text-slate-900
                                                whitespace-nowrap
                                            ">
                                                Rp
                                                {formatRupiah(
                                                    Number(
                                                        row.predicted_price
                                                    )
                                                )}
                                                /kg
                                            </td>

                                            <td className="
                                                py-3 px-4
                                                font-medium
                                                whitespace-nowrap
                                            ">
                                                <span className={
                                                    savedDirection === 'Naik'
                                                        ? 'text-emerald-600'
                                                        : savedDirection === 'Turun'
                                                            ? 'text-rose-600'
                                                            : 'text-slate-600'
                                                }>
                                                    {savedDirection}
                                                </span>
                                            </td>

                                            <td className="
                                                py-3 px-4
                                                whitespace-nowrap
                                            ">
                                                {row.confidence ?? '-'}%
                                            </td>

                                            <td className="
                                                py-3 px-4
                                                text-slate-500
                                                whitespace-nowrap
                                            ">
                                                {row.model_name ||
                                                    'TitikTani Forecast v1.0'}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="
                        p-10
                        text-center
                        text-xs
                        text-slate-400
                    ">
                        Belum ada riwayat estimasi tersimpan.
                    </div>
                )}
            </div>
        </div>
    )
}