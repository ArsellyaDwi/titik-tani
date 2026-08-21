'use client'

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { RefreshCw, Calendar, ChevronDown } from 'lucide-react'

export default function HistoryPage() {
    const [commodities, setCommodities] = useState([])
    const [history, setHistory] = useState([])
    const [selectedCommodityId, setSelectedCommodityId] = useState(null)
    const [loading, setLoading] = useState(true)

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || 'Rp'
    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) return '0'
        return val.toLocaleString('id-ID')
    }

    useEffect(() => {
        async function loadData() {
            setLoading(true)
            try {
                const { data: coms } = await supabase.from('commodities').select('*').order('name')
                if (coms && coms.length > 0) {
                    setCommodities(coms)
                    setSelectedCommodityId(coms[0].id)
                }

                const { data: prices } = await supabase
                    .from('commodity_prices')
                    .select('*')
                    .order('recorded_date', { ascending: false })

                if (prices) setHistory(prices)
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [])

    const filteredHistory = useMemo(() => {
        if (!selectedCommodityId) return []
        return history.filter(h => h.commodity_id === selectedCommodityId)
    }, [history, selectedCommodityId])

    const activeCommodity = useMemo(() => {
        return commodities.find(c => c.id === selectedCommodityId)
    }, [commodities, selectedCommodityId])

    return (
        <div className="max-w-6xl space-y-6">
            <div>
                <h1 className="text-2xl font-semibold text-slate-800">
                    Histori Harga Komoditas
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Catatan rekaman pergerakan harga harian komoditas pangan.
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                    Sumber data: Dashboard Jabar Harga Pangan Provinsi Jawa Barat.
                </p>
            </div>

            {/* Filter Selector */}
            <div className="border border-slate-200 rounded-lg p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <label className="text-xs text-slate-500 font-medium">Pilih Komoditas:</label>
                    <div className="relative min-w-56">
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

                <p className="text-xs text-slate-500">
                    Total: <strong className="text-slate-800">{filteredHistory.length}</strong> rekaman harian
                </p>
            </div>

            {/* Data Table */}
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Log Harga: {activeCommodity?.name}
                    </h2>
                    <span className="text-xs text-slate-500">
                        Wilayah: {activeCommodity?.region} &bull; Satuan: /{activeCommodity?.unit || 'kg'}
                    </span>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                        <RefreshCw size={14} className="animate-spin inline mr-2" /> Memuat data histori...
                    </div>
                ) : filteredHistory.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                                <tr>
                                    <th className="py-3 px-4 font-medium">Tanggal</th>
                                    <th className="py-3 px-4 font-medium">Harga Tercatat</th>
                                    <th className="py-3 px-4 font-medium">Perubahan</th>
                                    <th className="py-3 px-4 font-medium">Keterangan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {filteredHistory.map((row, idx) => {
                                    const nextRow = filteredHistory[idx + 1]
                                    const prevPrice = nextRow ? Number(nextRow.price) : Number(row.price)
                                    const currentPrice = Number(row.price)
                                    const diff = currentPrice - prevPrice
                                    const pct = prevPrice > 0 ? ((diff / prevPrice) * 100).toFixed(1) : 0

                                    return (
                                        <tr key={row.id || idx} className="hover:bg-slate-50/80 transition">
                                            <td className="py-3 px-4 font-medium text-slate-800 flex items-center gap-1.5">
                                                <Calendar size={13} className="text-slate-400" />
                                                {row.recorded_date}
                                            </td>
                                            <td className="py-3 px-4 font-semibold text-slate-900">
                                                {currency} {formatRupiah(currentPrice)}
                                            </td>
                                            <td className="py-3 px-4">
                                                {idx === filteredHistory.length - 1 ? (
                                                    <span className="text-slate-400">-</span>
                                                ) : diff > 0 ? (
                                                    <span className="text-green-600 font-medium">
                                                        +{currency} {formatRupiah(diff)} (+{pct}%)
                                                    </span>
                                                ) : diff < 0 ? (
                                                    <span className="text-rose-500 font-medium">
                                                        -{currency} {formatRupiah(Math.abs(diff))} ({pct}%)
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-500">Stabil (0%)</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-slate-400">
                                                Data harga pangan
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-8 text-center text-xs text-slate-400">
                        Tidak ada catatan histori.
                    </div>
                )}
            </div>
        </div>
    )
}
