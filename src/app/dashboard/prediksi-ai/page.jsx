'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { RefreshCw, ChevronDown, Sparkles } from 'lucide-react'
import { formatRupiah, formatDateIndo, DISCLAIMER_TEXT } from '@/lib/prediction'
import toast from 'react-hot-toast'

export default function PredictionPage() {
    const [commodities, setCommodities] = useState([])
    const [selectedCommodityId, setSelectedCommodityId] = useState(null)
    const [horizon, setHorizon] = useState(3)
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState(null)
    const [savedPredictions, setSavedPredictions] = useState([])

    const formatDateShort = (dateStr) => {
        if (!dateStr) return ''
        const d = new Date(dateStr)
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    }

    useEffect(() => {
        async function loadInitial() {
            try {
                const { data: coms, error: comsErr } = await supabase.from('commodities').select('*').order('name')
                if (comsErr) {
                    console.error('PREDIKSI COMMODITIES ERROR:', comsErr)
                } else if (coms && coms.length > 0) {
                    setCommodities(coms)
                    setSelectedCommodityId(coms[0].id)
                }

                const { data: preds, error: predsErr } = await supabase
                    .from('price_predictions')
                    .select('*, commodities(name, region)')
                    .order('created_at', { ascending: false })
                    .limit(24)

                if (predsErr) {
                    console.error('PREDIKSI HISTORY ERROR:', predsErr)
                } else if (preds) {
                    setSavedPredictions(preds)
                }
            } catch (err) {
                console.error('GAGAL LOAD DATA PREDIKSI:', err)
            }
        }
        loadInitial()
    }, [])

    const activeCommodity = commodities.find(c => c.id === selectedCommodityId)

    const handlePredict = async () => {
        if (!activeCommodity) return
        setLoading(true)
        try {
            let history = []
            if (supabase) {
                const { data: hData } = await supabase
                    .from('commodity_prices')
                    .select('recorded_date, price')
                    .eq('commodity_id', activeCommodity.id)
                    .order('recorded_date', { ascending: true })

                if (hData && hData.length > 0) {
                    history = hData.map(h => ({ date: h.recorded_date, price: Number(h.price) }))
                }
            }

            if (history.length === 0 && activeCommodity.history) {
                history = activeCommodity.history.map(h => ({ date: h.date, price: Number(h.price) }))
            }

            const res = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commodityId: activeCommodity.id,
                    commodityName: activeCommodity.name,
                    region: 'Jawa Barat',
                    history,
                    horizonDays: Number(horizon)
                })
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Gagal memproses prediksi.')
            setResult(data)
            toast.success(`Estimasi panen ${activeCommodity.name} (${horizon} hari) selesai dihitung.`)

            if (supabase) {
                const { data: preds } = await supabase
                    .from('price_predictions')
                    .select('*, commodities(name, region)')
                    .order('created_at', { ascending: false })
                    .limit(24)
                if (preds) setSavedPredictions(preds)
            }
        } catch (err) {
            toast.error(err.message || 'Gagal memproses estimasi panen.')
        } finally {
            setLoading(false)
        }
    }

    const isUp = result?.direction === 'Naik'
    const isDown = result?.direction === 'Turun'

    return (
        <div className="space-y-6 w-full min-w-0">
            <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-800 flex items-center gap-2">
                    <Sparkles size={22} className="text-green-600" />
                    Prediksi Harga Saat Panen (Jawa Barat)
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Estimasi pergerakan harga komoditas jika panen dilakukan 3 hari, 6 hari, atau 8 hari ke depan.
                </p>
            </div>

            {/* Config Card */}
            <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white space-y-4 min-w-0">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Parameter Estimasi Waktu Panen
                    </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Pilih Komoditas</label>
                        <div className="relative">
                            <select
                                value={selectedCommodityId || ''}
                                onChange={(e) => {
                                    setSelectedCommodityId(e.target.value)
                                    setResult(null)
                                }}
                                className="w-full appearance-none border border-slate-200 rounded-md text-xs sm:text-sm bg-white text-slate-700 px-3 py-2 pr-8 outline-none focus:border-green-600 cursor-pointer truncate"
                            >
                                {commodities.map(c => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} (Jawa Barat)
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Horizon Waktu Panen</label>
                        <div className="flex items-center gap-1 border border-slate-200 rounded-md p-1 bg-white h-9 sm:h-10">
                            {[3, 6, 8].map(d => (
                                <button
                                    key={d}
                                    onClick={() => setHorizon(d)}
                                    className={`flex-1 h-full flex items-center justify-center text-xs rounded transition cursor-pointer ${
                                        horizon === d ? 'bg-green-600 text-white font-medium shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {d} Hari
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-end">
                        <button
                            onClick={handlePredict}
                            disabled={loading}
                            className="w-full bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm rounded-md px-4 py-2 sm:py-2.5 font-medium transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-2xs"
                        >
                            {loading ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />}
                            <span>Hitung Estimasi Panen</span>
                        </button>
                    </div>
                </div>

                {result && (
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                                <p className="text-slate-500 mb-1">Harga Saat Ini</p>
                                <p className="font-bold text-slate-900 text-sm sm:text-base">
                                    Rp{formatRupiah(result.currentPrice)}/kg
                                </p>
                            </div>
                            <div className="p-3 bg-green-50/60 rounded-lg border border-green-200">
                                <p className="text-green-700 font-medium mb-1">Estimasi Saat Panen</p>
                                <p className="font-extrabold text-green-900 text-sm sm:text-base">
                                    Rp{formatRupiah(result.predictedPrice)}/kg
                                </p>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                                <p className="text-slate-500 mb-1">Kisaran Harga</p>
                                <p className="font-bold text-slate-800 text-xs sm:text-sm">
                                    Rp{formatRupiah(result.minPrice)} – Rp{formatRupiah(result.maxPrice)}
                                </p>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                                <p className="text-slate-500 mb-1">Arah & Perubahan</p>
                                <p className={`font-bold text-sm ${
                                    isUp ? 'text-emerald-600' : isDown ? 'text-rose-600' : 'text-slate-800'
                                }`}>
                                    {result.direction} ({result.changePercent >= 0 ? `+${result.changePercent}%` : `${result.changePercent}%`})
                                </p>
                            </div>
                        </div>

                        {/* Insight & Rekomendasi */}
                        <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-2">
                            <div>
                                <span className="font-semibold text-slate-900">Insight untuk Petani ({result.horizon} Hari Panen - {formatDateIndo(result.predictedDate)}):</span>
                                <p className="mt-0.5 leading-relaxed">{result.insight}</p>
                            </div>
                            <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                                <span>Rekomendasi: <strong className="text-slate-800">{result.recommendation}</strong> ({result.harvestAdvice})</span>
                                <span className="font-medium bg-white px-2 py-0.5 rounded border border-slate-200">Confidence: {result.confidence}%</span>
                            </div>
                        </div>

                        <p className="text-[11px] text-slate-400 italic">
                            {DISCLAIMER_TEXT}
                        </p>
                    </div>
                )}
            </div>

            {/* Riwayat Prediksi */}
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden min-w-0">
                <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Tabel Estimasi Panen Tersimpan (Supabase)
                    </h2>
                </div>

                {savedPredictions.length > 0 ? (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-[480px] text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                                <tr>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Komoditas</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Target Tanggal Panen</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Estimasi Harga</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Confidence</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Model</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {savedPredictions.map((row, idx) => (
                                    <tr key={row.id || idx} className="hover:bg-slate-50/80 transition">
                                        <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                                            {row.commodities?.name || row.commodity_name || 'Komoditas'}
                                        </td>
                                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                            {formatDateShort(row.predicted_date)} ({row.predicted_date})
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                                            Rp{formatRupiah(Number(row.predicted_price))} / kg
                                        </td>
                                        <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                                            {row.confidence}%
                                        </td>
                                        <td className="py-3 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                                            {row.model_name || 'TitikTani Forecast v1.0'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-8 text-center text-xs text-slate-400">
                        Belum ada riwayat estimasi tersimpan.
                    </div>
                )}
            </div>
        </div>
    )
}
