'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { RefreshCw, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'

export default function PredictionPage() {
    const [commodities, setCommodities] = useState([])
    const [selectedCommodityId, setSelectedCommodityId] = useState(null)
    const [horizon, setHorizon] = useState(7)
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState(null)
    const [savedPredictions, setSavedPredictions] = useState([])

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || 'Rp'
    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) return '0'
        return val.toLocaleString('id-ID')
    }

    const formatDateShort = (dateStr) => {
        if (!dateStr) return ''
        const d = new Date(dateStr)
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    }

    useEffect(() => {
        async function loadInitial() {
            const { data: coms } = await supabase.from('commodities').select('*').order('name')
            if (coms && coms.length > 0) {
                setCommodities(coms)
                setSelectedCommodityId(coms[0].id)
            }

            const { data: preds } = await supabase
                .from('price_predictions')
                .select('*, commodities(name, region)')
                .order('created_at', { ascending: false })
                .limit(20)

            if (preds) setSavedPredictions(preds)
        }
        loadInitial()
    }, [])

    const activeCommodity = commodities.find(c => c.id === selectedCommodityId)

    const handlePredict = async () => {
        if (!activeCommodity) return
        setLoading(true)
        try {
            const { data: history } = await supabase
                .from('commodity_prices')
                .select('recorded_date, price')
                .eq('commodity_id', activeCommodity.id)
                .order('recorded_date', { ascending: true })

            const res = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commodityId: activeCommodity.id,
                    commodityName: activeCommodity.name,
                    region: activeCommodity.region,
                    history: history.map(h => ({ date: h.recorded_date, price: Number(h.price) })),
                    horizonDays: Number(horizon)
                })
            })

            const data = await res.json()
            if (!res.ok) throw new Error(data.error || 'Gagal memproses AI.')
            setResult(data)
            toast.success(`Prediksi ${activeCommodity.name} selesai.`)

            const { data: preds } = await supabase
                .from('price_predictions')
                .select('*, commodities(name, region)')
                .order('created_at', { ascending: false })
                .limit(20)
            if (preds) setSavedPredictions(preds)
        } catch (err) {
            toast.error(err.message || 'Gagal memproses prediksi.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-6xl space-y-6">
            <div>
                <h1 className="text-2xl font-semibold text-slate-800">
                    Prediksi Harga AI
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Perkiraan pergerakan harga komoditas pangan berdasarkan histori pergerakan harga.
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                    Sumber data: Dashboard Jabar Harga Pangan Provinsi Jawa Barat.
                </p>
            </div>

            {/* Config Card */}
            <div className="border border-slate-200 rounded-lg p-5 bg-white space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Parameter Prediksi
                    </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Pilih Komoditas</label>
                        <div className="relative">
                            <select
                                value={selectedCommodityId || ''}
                                onChange={(e) => setSelectedCommodityId(e.target.value)}
                                className="w-full border border-slate-200 rounded-md text-sm bg-white text-slate-700 px-3 py-2 pr-8 outline-none focus:border-green-600"
                            >
                                {commodities.map(c => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.region})
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-3 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs text-slate-500 mb-1">Periode Prediksi</label>
                        <div className="flex items-center gap-1 border border-slate-200 rounded-md p-1 bg-white">
                            {[3, 7, 14].map(d => (
                                <button
                                    key={d}
                                    onClick={() => setHorizon(d)}
                                    className={`flex-1 py-1 text-xs rounded transition ${
                                        horizon === d ? 'bg-green-600 text-white font-medium' : 'text-slate-600 hover:text-slate-900'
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
                            className="w-full bg-green-600 hover:bg-green-700 text-white text-sm rounded-md px-4 py-2 font-medium transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                            {loading ? <RefreshCw size={15} className="animate-spin" /> : null}
                            <span>Jalankan Prediksi</span>
                        </button>
                    </div>
                </div>

                {result && (
                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-3 bg-white rounded-lg border border-slate-200">
                            <p className="text-xs text-slate-400">Tren</p>
                            <p className={`text-base font-semibold mt-0.5 capitalize ${
                                result.trend === 'naik' ? 'text-green-600' : result.trend === 'turun' ? 'text-rose-500' : 'text-slate-700'
                            }`}>
                                {result.trend}
                            </p>
                        </div>
                        <div className="p-3 bg-white rounded-lg border border-slate-200">
                            <p className="text-xs text-slate-400">Confidence</p>
                            <p className="text-base font-semibold text-slate-800 mt-0.5">{result.confidence}%</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg border border-slate-200">
                            <p className="text-xs text-slate-400">Rekomendasi</p>
                            <p className="text-base font-semibold text-green-700 mt-0.5">{result.recommendation}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Riwayat Prediksi */}
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Riwayat Hasil Prediksi
                    </h2>
                </div>

                {savedPredictions.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                                <tr>
                                    <th className="py-3 px-4 font-medium">Tanggal Perkiraan</th>
                                    <th className="py-3 px-4 font-medium">Perkiraan Harga</th>
                                    <th className="py-3 px-4 font-medium">Confidence</th>
                                    <th className="py-3 px-4 font-medium">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {savedPredictions.map((row, idx) => (
                                    <tr key={row.id || idx} className="hover:bg-slate-50/80 transition">
                                        <td className="py-3 px-4 font-medium text-slate-800">
                                            {formatDateShort(row.predicted_date)} ({row.predicted_date})
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-slate-900">
                                            {currency} {formatRupiah(Number(row.predicted_price))}
                                        </td>
                                        <td className="py-3 px-4 font-medium text-slate-700">
                                            {row.confidence}%
                                        </td>
                                        <td className="py-3 px-4 text-slate-500">
                                            Selesai
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-8 text-center text-xs text-slate-400">
                        Belum ada riwayat prediksi tersimpan.
                    </div>
                )}
            </div>
        </div>
    )
}
