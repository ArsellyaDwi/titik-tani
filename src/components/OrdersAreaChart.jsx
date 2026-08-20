'use client'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp } from 'lucide-react'

export default function OrdersAreaChart({ 
    data = [],
    prediction = null,
    title = "Pergerakan Harga & Proyeksi Tren", 
    color = "#16a34a",
    unit = "kg"
}) {
    const currency = 'Rp'

    // Format tanggal ke Bahasa Indonesia (DD MMM)
    const formatDateShort = (dateStr) => {
        if (!dateStr) return ''
        const parts = dateStr.split('-')
        if (parts.length === 3) {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
            const mIdx = parseInt(parts[1], 10) - 1
            return `${parseInt(parts[2], 10)} ${months[mIdx] || parts[1]}`
        }
        return dateStr
    }

    // Historical Points
    const chartData = (data || []).map(item => ({
        date: formatDateShort(item.date || item.recorded_date),
        fullDate: item.date || item.recorded_date || '',
        price: Number(item.price) || 0,
        type: 'Historis',
        source: item.source || 'Sentra Pasar Jawa Barat'
    }))

    // Jika ada selected prediction, tambahkan titik prediksi
    if (prediction && prediction.predicted_date && prediction.predicted_price) {
        chartData.push({
            date: formatDateShort(prediction.predicted_date),
            fullDate: prediction.predicted_date,
            price: Number(prediction.predicted_price),
            type: 'Prediksi',
            confidence: prediction.confidence,
            source: `${prediction.model_name || 'TitikTani Forecast v1.0'} (Confidence ${prediction.confidence}%)`
        })
    }

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const dataPoint = payload[0].payload
            const isPred = dataPoint.type === 'Prediksi'
            return (
                <div className="bg-white p-3 border border-slate-200 rounded-xl shadow-lg text-xs">
                    <div className="flex items-center justify-between gap-3 mb-1">
                        <span className="text-slate-500 font-medium">{dataPoint.fullDate}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            isPred ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-700'
                        }`}>
                            {dataPoint.type}
                        </span>
                    </div>
                    <p className="text-slate-900 font-bold text-sm">
                        {currency}{dataPoint.price.toLocaleString('id-ID')} <span className="text-slate-500 text-xs font-normal">/{unit}</span>
                    </p>
                    <p className="text-slate-400 text-[10px] mt-1">
                        {dataPoint.source}
                    </p>
                </div>
            )
        }
        return null
    }

    const prices = chartData.map(d => d.price)
    const minPrice = prices.length ? Math.floor(Math.min(...prices) * 0.96) : 0
    const maxPrice = prices.length ? Math.ceil(Math.max(...prices) * 1.04) : 100000

    return (
        <div className="w-full bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 text-xs shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <TrendingUp size={18} className="text-green-600" />
                        {title}
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                        Data historis harian Jawa Barat & kelanjutan proyeksi forecast
                    </p>
                </div>
            </div>

            <div className="h-[280px] sm:h-[320px] w-full">
                {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <defs>
                                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                                    <stop offset="95%" stopColor={color} stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                            <XAxis 
                                dataKey="date" 
                                stroke="#94a3b8" 
                                tickLine={false} 
                                tick={{ fontSize: 11 }}
                            />
                            <YAxis 
                                domain={[minPrice, maxPrice]}
                                stroke="#94a3b8" 
                                tickLine={false} 
                                tick={{ fontSize: 11 }}
                                tickFormatter={(val) => `${Math.round(val / 1000)}k`}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Area 
                                type="monotone" 
                                dataKey="price" 
                                stroke={color} 
                                strokeWidth={2.5}
                                fillOpacity={1} 
                                fill="url(#priceGradient)" 
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-slate-400">
                        Data historis belum tersedia.
                    </div>
                )}
            </div>
        </div>
    )
}
