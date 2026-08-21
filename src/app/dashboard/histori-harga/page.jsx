'use client'

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { RefreshCw, Calendar, ChevronDown } from 'lucide-react'

export default function HistoryPage() {
    const [commodities, setCommodities] = useState([])
    const [history, setHistory] = useState([])
    const [selectedCommodityId, setSelectedCommodityId] = useState(null)
    const [loading, setLoading] = useState(true)

    const currency = 'Rp'
    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) return '0'
        return val.toLocaleString('id-ID')
    }

    useEffect(() => {
        async function loadData() {
            setLoading(true)
            try {
                const { data: coms, error: comsErr } = await supabase.from('commodities').select('*').order('name')
                if (comsErr) {
                    console.error('HISTORI COMMODITIES ERROR:', comsErr)
                } else if (coms && coms.length > 0) {
                    setCommodities(coms)
                    setSelectedCommodityId(coms[0].id)
                }

                const { data: prices, error: pricesErr } = await supabase
                    .from('commodity_prices')
                    .select('*')
                    .order('recorded_date', { ascending: false })

                if (pricesErr) {
                    console.error('HISTORI PRICES ERROR:', pricesErr)
                } else if (prices && prices.length > 0) {
                    setHistory(prices)
                }
            } catch (err) {
                console.error('GAGAL LOAD DATA HISTORI:', err)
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
        <div className="space-y-6 w-full min-w-0">
            <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
                    Histori Harga Komoditas
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Catatan rekaman pergerakan 96 data harga harian komoditas pangan sentra Jawa Barat (13 - 20 Agustus 2026).
                </p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                    Sumber data: Dashboard Jabar Harga Pangan Provinsi Jawa Barat.
                </p>
            </div>

            {/* Filter Selector */}
            <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Pilih Komoditas:</label>
                    <div className="relative w-full sm:min-w-64">
                        <select
                            value={selectedCommodityId || ''}
                            onChange={(e) => setSelectedCommodityId(e.target.value)}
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

                <p className="text-xs text-slate-500 shrink-0">
                    Total: <strong className="text-slate-800">{filteredHistory.length}</strong> rekaman harian
                </p>
            </div>

            {/* Data Table */}
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden min-w-0">
                <div className="p-3.5 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Log Harga: {activeCommodity?.name}
                    </h2>
                    <span className="text-xs text-slate-500">
                        Wilayah: Jawa Barat &bull; Satuan: /{activeCommodity?.unit || 'kg'}
                    </span>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                        <RefreshCw size={14} className="animate-spin inline mr-2" /> Memuat data histori...
                    </div>
                ) : filteredHistory.length > 0 ? (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-[500px] text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                                <tr>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Tanggal</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Harga Tercatat</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Perubahan</th>
                                    <th className="py-3 px-4 font-medium whitespace-nowrap">Keterangan</th>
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
                                            <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Calendar size={13} className="text-slate-400 shrink-0" />
                                                    {row.recorded_date}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                                                Rp{formatRupiah(currentPrice)}
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                {idx === filteredHistory.length - 1 ? (
                                                    <span className="text-slate-400">-</span>
                                                ) : diff > 0 ? (
                                                    <span className="text-green-600 font-medium">
                                                        +Rp{formatRupiah(diff)} (+{pct}%)
                                                    </span>
                                                ) : diff < 0 ? (
                                                    <span className="text-rose-500 font-medium">
                                                        -Rp{formatRupiah(Math.abs(diff))} ({pct}%)
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-500">Stabil (0%)</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                                                Sentra Jawa Barat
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
