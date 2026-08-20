'use client'

import { useState, useMemo, useEffect, Suspense } from 'react'
import { ChevronDown, RefreshCw, Sparkles } from 'lucide-react'
import { 
    ResponsiveContainer, 
    LineChart, 
    Line, 
    XAxis, 
    YAxis, 
    Tooltip, 
    CartesianGrid, 
    ReferenceLine 
} from 'recharts'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'
import CommodityInfo from '@/components/dashboard/CommodityInfo'

function DashboardAnalisisContent() {
    // 1. Data State
    const [commodities, setCommodities] = useState([])
    const [historyPrices, setHistoryPrices] = useState([])
    const [loadingData, setLoadingData] = useState(true)

    // 2. Filter State
    const [selectedCommodityId, setSelectedCommodityId] = useState(null)
    const [selectedCategory, setSelectedCategory] = useState('Semua')
    const [timeRange, setTimeRange] = useState(8) // 7, 8, 30 hari

    // 3. AI Prediction State
    const [predictionHorizon, setPredictionHorizon] = useState(3) // 3, 6, 8 hari
    const [aiLoading, setAiLoading] = useState(false)
    const [aiResult, setAiResult] = useState(null)

    const currency = 'Rp'

    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) return '0'
        return val.toLocaleString('id-ID')
    }

    const formatDateShort = (dateStr) => {
        if (!dateStr) return ''
        const d = new Date(dateStr)
        return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    }

    // Load Database Records
    useEffect(() => {
        let isMounted = true

        async function loadData() {
            setLoadingData(true)
            try {
                const { data: comData, error: comError } = await supabase
                    .from('commodities')
                    .select('*')
                    .order('name', { ascending: true })

                if (comError) {
                    console.error('DASHBOARD COMMODITIES ERROR:', comError)
                } else if (isMounted && comData && comData.length > 0) {
                    setCommodities(comData)
                    setSelectedCommodityId(comData[0].id)
                }

                const { data: histData, error: histError } = await supabase
                    .from('commodity_prices')
                    .select('*')
                    .order('recorded_date', { ascending: true })

                if (histError) {
                    console.error('DASHBOARD HISTORY ERROR:', histError)
                } else if (isMounted && histData && histData.length > 0) {
                    setHistoryPrices(histData)
                }
            } catch (err) {
                console.error('GAGAL LOAD DATA DASHBOARD:', err)
            } finally {
                if (isMounted) {
                    setLoadingData(false)
                }
            }
        }

        loadData()

        return () => {
            isMounted = false
        }
    }, [])

    // Categories list
    const categories = useMemo(() => {
        const set = new Set(commodities.map(c => c.category).filter(Boolean))
        return ['Semua', ...Array.from(set)]
    }, [commodities])

    // Filtered commodities for dropdown
    const selectableCommodities = useMemo(() => {
        return commodities.filter(c => {
            if (selectedCategory !== 'Semua' && c.category !== selectedCategory) return false
            return true
        })
    }, [commodities, selectedCategory])

    // Keep selectedCommodityId synced
    useEffect(() => {
        if (selectableCommodities.length > 0) {
            const exists = selectableCommodities.some(c => c.id === selectedCommodityId)
            if (!exists) {
                setSelectedCommodityId(selectableCommodities[0].id)
                setAiResult(null)
            }
        }
    }, [selectableCommodities, selectedCommodityId])

    // Active Commodity Object
    const activeCommodity = useMemo(() => {
        if (!commodities.length) return null
        return commodities.find(c => c.id === selectedCommodityId) || commodities[0]
    }, [commodities, selectedCommodityId])

    // Historical prices for active commodity and timeRange
    const commodityHistory = useMemo(() => {
        if (!selectedCommodityId || !historyPrices.length) return []
        const filtered = historyPrices
            .filter(h => h.commodity_id === selectedCommodityId)
            .sort((a, b) => new Date(a.recorded_date) - new Date(b.recorded_date))

        if (timeRange && timeRange > 0) {
            return filtered.slice(-timeRange)
        }
        return filtered
    }, [historyPrices, selectedCommodityId, timeRange])

    // Compute key KPIs directly from historical records
    const kpiData = useMemo(() => {
        if (!commodityHistory || commodityHistory.length === 0) {
            const price = activeCommodity?.price || 0
            return {
                todayPrice: price,
                yesterdayPrice: price,
                diff: 0,
                percentChange: 0,
                avg7: price,
                avg30: price,
                high: price,
                low: price,
                trend: activeCommodity?.trend || 'Stabil',
                recommendation: activeCommodity?.recommendation || 'Pantau'
            }
        }

        const len = commodityHistory.length
        const todayPrice = Number(commodityHistory[len - 1].price)
        const yesterdayPrice = len > 1 ? Number(commodityHistory[len - 2].price) : todayPrice
        const diff = todayPrice - yesterdayPrice
        const percentChange = yesterdayPrice > 0 ? Number(((diff / yesterdayPrice) * 100).toFixed(2)) : 0

        const latestDateLabel = formatDateShort(commodityHistory[len - 1].recorded_date) || '20 Agu'
        const prevDateLabel = len > 1 ? formatDateShort(commodityHistory[len - 2].recorded_date) : '19 Agu'

        // 7-day average
        const last7 = commodityHistory.slice(-7)
        const avg7 = Math.round(last7.reduce((acc, curr) => acc + Number(curr.price), 0) / (last7.length || 1))

        // Range average
        const avgRange = Math.round(commodityHistory.reduce((acc, curr) => acc + Number(curr.price), 0) / (commodityHistory.length || 1))

        // High & Low in current range
        const pricesOnly = commodityHistory.map(h => Number(h.price))
        const high = Math.max(...pricesOnly)
        const low = Math.min(...pricesOnly)

        // Trend calculation
        let trend = 'Stabil'
        const firstPriceRange = Number(commodityHistory[0].price)
        const rangePercent = firstPriceRange > 0 ? ((todayPrice - firstPriceRange) / firstPriceRange) * 100 : 0
        if (rangePercent > 2) trend = 'Naik'
        else if (rangePercent < -2) trend = 'Turun'

        // Recommendation calculation
        let recommendation = 'Pantau'
        if (trend === 'Naik') recommendation = 'Tahan Stok'
        else if (trend === 'Turun') recommendation = 'Jual Sekarang'

        return {
            todayPrice,
            yesterdayPrice,
            diff,
            percentChange,
            avg7,
            avg30: avgRange,
            high,
            low,
            trend,
            recommendation,
            latestDateLabel,
            prevDateLabel
        }
    }, [commodityHistory, activeCommodity])

    // Trigger AI prediction
    const handleRunPrediction = async () => {
        if (!activeCommodity) return

        setAiLoading(true)
        try {
            const historyPayload = commodityHistory.map(h => ({
                date: h.recorded_date,
                price: Number(h.price)
            }))

            const res = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    commodityId: activeCommodity.id,
                    commodityName: activeCommodity.name,
                    region: 'Jawa Barat',
                    history: historyPayload,
                    horizonDays: Number(predictionHorizon)
                })
            })

            const json = await res.json()
            if (!res.ok) {
                throw new Error(json.error || 'Gagal memproses prediksi AI.')
            }

            setAiResult(json)
            toast.success(`Prediksi harga ${activeCommodity.name} selesai.`)
        } catch (err) {
            console.error('Error prediction:', err)
            toast.error(err.message || 'Gagal menjalankan prediksi.')
        } finally {
            setAiLoading(false)
        }
    }

    // Chart data
    const combinedChartData = useMemo(() => {
        const data = []

        commodityHistory.forEach((h, index) => {
            const isLatest = index === commodityHistory.length - 1
            data.push({
                date: h.recorded_date,
                displayDate: formatDateShort(h.recorded_date),
                actualPrice: Number(h.price),
                predictedPrice: isLatest && aiResult ? Number(h.price) : null
            })
        })

        if (aiResult && aiResult.predictions && aiResult.predictions.length > 0) {
            aiResult.predictions.forEach(p => {
                data.push({
                    date: p.date,
                    displayDate: formatDateShort(p.date),
                    actualPrice: null,
                    predictedPrice: Number(p.price)
                })
            })
        }

        return data
    }, [commodityHistory, aiResult])

    // Custom Tooltip
    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            const currentItem = payload[0]?.payload
            return (
                <div className="bg-white p-2.5 sm:p-3 rounded-md border border-slate-200 shadow-md text-xs space-y-1 z-50">
                    <p className="font-semibold text-slate-700 border-b border-slate-100 pb-1">
                        {label || currentItem?.date}
                    </p>
                    {currentItem?.actualPrice !== null && (
                        <div className="flex items-center justify-between gap-3 text-slate-600">
                            <span>Harga Aktual:</span>
                            <span className="font-semibold text-slate-800">
                                {currency} {formatRupiah(currentItem?.actualPrice)}
                            </span>
                        </div>
                    )}
                    {currentItem?.predictedPrice !== null && (
                        <div className="flex items-center justify-between gap-3 text-slate-600">
                            <span>Prediksi AI:</span>
                            <span className="font-semibold text-slate-800">
                                {currency} {formatRupiah(currentItem?.predictedPrice)}
                            </span>
                        </div>
                    )}
                </div>
            )
        }
        return null
    }

    return (
        <div className="space-y-6 w-full min-w-0">
            {/* Header Dashboard */}
            <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
                    Dashboard Analisis Jawa Barat
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Pantau pergerakan harga dan tren 12 komoditas pangan sentra Jawa Barat.
                </p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                    Sumber data: Badan Pangan & Sentra Pasar Jawa Barat
                </p>
            </div>

            {/* Filter Row */}
            <div className="border border-slate-200 rounded-lg p-3 sm:p-4 bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    {/* Komoditas */}
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">
                            Pilih Komoditas
                        </label>
                        <div className="relative">
                            <select
                                value={selectedCommodityId || ''}
                                onChange={(e) => setSelectedCommodityId(e.target.value)}
                                className="w-full appearance-none h-10 border border-slate-200 rounded-md text-xs sm:text-sm bg-white text-slate-700 px-3 py-2 pr-8 outline-none focus:border-green-600 cursor-pointer truncate"
                            >
                                {selectableCommodities.map(c => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    {/* Kategori */}
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">
                            Kategori
                        </label>
                        <div className="relative">
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="w-full appearance-none h-10 border border-slate-200 rounded-md text-xs sm:text-sm bg-white text-slate-700 px-3 py-2 pr-8 outline-none focus:border-green-600 cursor-pointer truncate"
                            >
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    {/* Periode */}
                    <div>
                        <label className="block text-xs text-slate-500 mb-1">
                            Rentang Histori
                        </label>
                        <div className="flex items-center h-10 gap-1 border border-slate-200 rounded-md p-1 bg-white">
                            {[7, 8].map(days => (
                                <button
                                    key={days}
                                    onClick={() => setTimeRange(days)}
                                    className={`flex-1 h-full flex items-center justify-center text-xs rounded transition cursor-pointer ${
                                        timeRange === days
                                            ? 'bg-green-600 text-white font-medium shadow-2xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {days} Hari Terakhir
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Ringkasan Harga (KPI Cards) */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {/* 1. Harga Hari Ini */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Harga Hari Ini ({kpiData.latestDateLabel || '20 Agu'})</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800 mt-1 truncate">
                        {currency} {formatRupiah(kpiData.todayPrice)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1 truncate">
                        /{activeCommodity?.unit || 'kg'} &bull; Jawa Barat
                    </p>
                </div>

                {/* 2. Harga Kemarin */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Harga Kemarin ({kpiData.prevDateLabel || '19 Agu'})</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800 mt-1 truncate">
                        {currency} {formatRupiah(kpiData.yesterdayPrice)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                        Hari sebelumnya
                    </p>
                </div>

                {/* 3. Perubahan */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Perubahan Harian</p>
                    <p className={`text-base sm:text-lg font-semibold mt-1 truncate ${
                        kpiData.diff > 0 ? 'text-green-600' : kpiData.diff < 0 ? 'text-rose-500' : 'text-slate-700'
                    }`}>
                        {kpiData.percentChange > 0 ? `+${kpiData.percentChange}%` : `${kpiData.percentChange}%`}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1 truncate">
                        {kpiData.diff > 0 ? '+' : ''}{currency} {formatRupiah(kpiData.diff)}
                    </p>
                </div>

                {/* 4. Rata-rata 7 Hari */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Rata-rata 7 Hari</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800 mt-1 truncate">
                        {currency} {formatRupiah(kpiData.avg7)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                        Rata-rata sepekan
                    </p>
                </div>

                {/* 5. Tertinggi */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Tertinggi (8 Hari)</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800 mt-1 truncate">
                        {currency} {formatRupiah(kpiData.high)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                        Periode historis
                    </p>
                </div>

                {/* 6. Terendah */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Terendah (8 Hari)</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800 mt-1 truncate">
                        {currency} {formatRupiah(kpiData.low)}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                        Periode historis
                    </p>
                </div>

                {/* 7. Tren */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Tren</p>
                    <p className={`text-base sm:text-lg font-semibold mt-1 ${
                        kpiData.trend === 'Naik' ? 'text-green-600' : kpiData.trend === 'Turun' ? 'text-rose-500' : 'text-slate-700'
                    }`}>
                        {kpiData.trend}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                        Arah harga pasar
                    </p>
                </div>

                {/* 8. Rekomendasi */}
                <div className="border border-slate-200 rounded-lg p-3.5 sm:p-4 bg-white flex flex-col justify-between min-w-0">
                    <p className="text-xs text-slate-500">Rekomendasi</p>
                    <p className="text-base sm:text-lg font-semibold text-slate-800 mt-1 truncate">
                        {kpiData.recommendation}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                        Keputusan jual
                    </p>
                </div>
            </div>

            {/* Section Grafik Harga */}
            <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div>
                        <h2 className="text-base font-semibold text-slate-800">
                            Pergerakan Harga & Forecast
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {activeCommodity?.name} &bull; Jawa Barat &bull; Histori 8 hari + kelanjutan proyeksi
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-600">
                            <span className="size-2 rounded-full bg-green-600 inline-block shrink-0" />
                            <span>Harga Aktual</span>
                        </div>
                        {aiResult && (
                            <div className="flex items-center gap-1.5 text-slate-600">
                                <span className="w-3 h-0.5 border-t border-dashed border-slate-500 inline-block shrink-0" />
                                <span>Prediksi (3/6/8 Hari)</span>
                            </div>
                        )}
                        <div className="flex items-center gap-1.5 text-slate-400">
                            <span className="w-3 h-0.5 border-t border-dashed border-slate-300 inline-block shrink-0" />
                            <span>Rata-rata 7H</span>
                        </div>
                    </div>
                </div>

                {/* Chart Responsive Container */}
                <div className="h-64 sm:h-72 lg:h-80 w-full pt-4 min-w-0">
                    {loadingData ? (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                            <RefreshCw size={14} className="animate-spin mr-2" /> Memuat data...
                        </div>
                    ) : combinedChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={combinedChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                <XAxis 
                                    dataKey="displayDate" 
                                    tick={{ fill: '#64748b', fontSize: 11 }} 
                                    axisLine={{ stroke: '#e2e8f0' }}
                                    tickLine={false}
                                />
                                <YAxis 
                                    domain={['auto', 'auto']}
                                    tick={{ fill: '#64748b', fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(val) => `${Math.round(val / 1000)}k`}
                                />
                                <Tooltip content={<CustomTooltip />} />

                                {/* Actual Price Line */}
                                <Line
                                    type="monotone"
                                    dataKey="actualPrice"
                                    name="Harga Aktual"
                                    stroke="#16a34a"
                                    strokeWidth={2}
                                    dot={{ r: 2.5, fill: '#16a34a' }}
                                    activeDot={{ r: 4, fill: '#16a34a' }}
                                />

                                {/* Predicted Price Line */}
                                {aiResult && (
                                    <Line
                                        type="monotone"
                                        dataKey="predictedPrice"
                                        name="Prediksi"
                                        stroke="#64748b"
                                        strokeWidth={1.5}
                                        strokeDasharray="4 4"
                                        dot={{ r: 2.5, fill: '#64748b' }}
                                        activeDot={{ r: 4, fill: '#64748b' }}
                                    />
                                )}

                                {/* Reference Line */}
                                <ReferenceLine 
                                    y={kpiData.avg7} 
                                    stroke="#cbd5e1" 
                                    strokeDasharray="3 3" 
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                            Tidak ada data pergerakan harga.
                        </div>
                    )}
                </div>
            </div>

            {/* Section Prediksi AI */}
            <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                        <h2 className="text-base font-semibold text-slate-800">
                            Prediksi Harga (3, 6, 8 Hari)
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Perkirakan pergerakan harga komoditas Jawa Barat berdasarkan data tren historis.
                        </p>
                    </div>

                    {/* Controls */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="flex items-center gap-1 border border-slate-200 rounded-md p-1 bg-white">
                            {[3, 6, 8].map(days => (
                                <button
                                    key={days}
                                    onClick={() => setPredictionHorizon(days)}
                                    className={`flex-1 sm:flex-none px-3 py-1.5 text-xs rounded transition cursor-pointer ${
                                        predictionHorizon === days
                                            ? 'bg-green-600 text-white font-medium shadow-2xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {days} Hari
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={handleRunPrediction}
                            disabled={aiLoading}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm rounded-md px-4 py-2 font-medium transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-2xs"
                        >
                            {aiLoading ? (
                                <>
                                    <RefreshCw size={14} className="animate-spin" />
                                    <span>Memproses...</span>
                                </>
                            ) : (
                                <span>Jalankan Prediksi</span>
                            )}
                        </button>
                    </div>
                </div>

                {/* AI Output Summary */}
                {aiResult ? (
                    <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                            <div className="p-3.5 border border-slate-200 rounded-lg bg-white">
                                <p className="text-xs text-slate-500">Tren</p>
                                <p className={`text-base font-semibold mt-1 capitalize ${
                                    aiResult.trend === 'naik' ? 'text-green-600' : aiResult.trend === 'turun' ? 'text-rose-500' : 'text-slate-700'
                                }`}>
                                    {aiResult.trend}
                                </p>
                            </div>

                            <div className="p-3.5 border border-slate-200 rounded-lg bg-white">
                                <p className="text-xs text-slate-500">Confidence</p>
                                <p className="text-base font-semibold text-slate-800 mt-1">
                                    {aiResult.confidence}%
                                </p>
                            </div>

                            <div className="p-3.5 border border-slate-200 rounded-lg bg-white">
                                <p className="text-xs text-slate-500">Rekomendasi</p>
                                <p className="text-base font-semibold text-slate-800 mt-1">
                                    {aiResult.recommendation}
                                </p>
                            </div>
                        </div>

                        {/* Rincian Prediksi */}
                        {aiResult.predictions && (
                            <div className="pt-2">
                                <p className="text-xs font-semibold text-slate-600 mb-2">
                                    Rincian Perkiraan Harian ({aiResult.commodity})
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-2">
                                    {aiResult.predictions.map((p, i) => (
                                        <div key={i} className="p-2 sm:p-2.5 border border-slate-200 rounded-md bg-white text-center">
                                            <p className="text-[10px] text-slate-500 font-medium truncate">
                                                {formatDateShort(p.date)}
                                            </p>
                                            <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">
                                                {currency} {formatRupiah(p.price)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="mt-4 p-4 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-500">
                        Pilih periode (3, 6, 8 Hari) dan klik <strong className="text-slate-700">"Jalankan Prediksi"</strong> untuk melihat perkiraan harga.
                    </div>
                )}
            </div>

            {/* Commodity Info Card */}
            <CommodityInfo 
                commodity={activeCommodity} 
                lastUpdated={commodityHistory.length > 0 ? formatDateShort(commodityHistory[commodityHistory.length - 1].recorded_date) : '20 Agu'} 
            />
        </div>
    )
}

export default function DashboardPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Memuat Dashboard Analisis...</div>}>
            <DashboardAnalisisContent />
        </Suspense>
    )
}
