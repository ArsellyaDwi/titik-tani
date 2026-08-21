'use client'

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { 
    ResponsiveContainer, 
    BarChart, 
    Bar, 
    XAxis, 
    YAxis, 
    Tooltip, 
    CartesianGrid 
} from 'recharts'
import { RefreshCw, Filter } from 'lucide-react'

export default function ComparisonPage() {
    const [commodities, setCommodities] = useState([])
    const [selectedCategory, setSelectedCategory] = useState('Semua')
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
                const { data, error } = await supabase.from('commodities').select('*').order('name')
                if (error) {
                    console.error('PERBANDINGAN COMMODITIES ERROR:', error)
                } else if (data && data.length > 0) {
                    setCommodities(data)
                }
            } catch (err) {
                console.error('GAGAL LOAD DATA PERBANDINGAN:', err)
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [])

    const categories = useMemo(() => {
        const set = new Set(commodities.map(c => c.category).filter(Boolean))
        return ['Semua', ...Array.from(set)]
    }, [commodities])

    const filteredCommodities = useMemo(() => {
        if (selectedCategory === 'Semua') return commodities
        return commodities.filter(c => c.category === selectedCategory)
    }, [commodities, selectedCategory])

    const chartData = useMemo(() => {
        return filteredCommodities.map(c => ({
            name: c.name.length > 14 ? `${c.name.slice(0, 12)}...` : c.name,
            fullName: c.name,
            price: Number(c.price),
            region: 'Jawa Barat'
        }))
    }, [filteredCommodities])

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload
            return (
                <div className="bg-white p-2.5 sm:p-3 rounded-lg border border-slate-200 shadow-md text-xs">
                    <p className="font-semibold text-slate-800">{data.fullName}</p>
                    <p className="text-slate-500 text-[11px] mt-0.5">Jawa Barat</p>
                    <p className="text-green-700 font-bold mt-1 text-sm">
                        {currency} {formatRupiah(data.price)}
                    </p>
                </div>
            )
        }
        return null
    }

    return (
        <div className="space-y-6 w-full min-w-0">
            <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
                    Perbandingan Harga Komoditas
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Komparasi harga dan status pasar 12 komoditas pangan sentra Jawa Barat.
                </p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                    Sumber data: Dashboard Jabar Harga Pangan Provinsi Jawa Barat.
                </p>
            </div>

            {/* Category Filter Pills */}
            <div className="border border-slate-200 rounded-lg p-3 sm:p-4 bg-white">
                <div className="flex items-center gap-2 mb-2.5 text-xs text-slate-500 font-medium">
                    <Filter size={13} />
                    <span>Filter Kategori:</span>
                </div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                                selectedCategory === cat
                                    ? 'bg-green-600 text-white shadow-2xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Comparison Visual Chart */}
            <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-slate-100">
                    <h2 className="text-sm sm:text-base font-semibold text-slate-800">
                        Grafik Perbandingan Harga Komoditas
                    </h2>
                    <span className="text-xs text-slate-400">
                        Satuan: Rp / kg
                    </span>
                </div>

                <div className="h-64 sm:h-72 w-full pt-4 min-w-0">
                    {loading ? (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                            <RefreshCw size={14} className="animate-spin mr-2" /> Memuat data perbandingan...
                        </div>
                    ) : chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                <XAxis 
                                    dataKey="name" 
                                    tick={{ fill: '#64748b', fontSize: 10 }} 
                                    interval={0}
                                    angle={-20}
                                    textAnchor="end"
                                    height={45}
                                    axisLine={{ stroke: '#e2e8f0' }}
                                    tickLine={false}
                                />
                                <YAxis 
                                    tick={{ fill: '#64748b', fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(val) => `${Math.round(val / 1000)}k`}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar 
                                    dataKey="price" 
                                    name="Harga Terkini" 
                                    fill="#16a34a" 
                                    radius={[4, 4, 0, 0]} 
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                            Tidak ada data untuk kategori ini.
                        </div>
                    )}
                </div>
            </div>

            {/* Comparison Table */}
            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden min-w-0">
                <div className="p-3.5 sm:p-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Tabel Komparasi Komoditas
                    </h2>
                    <span className="text-xs text-slate-500">
                        Total {filteredCommodities.length} Komoditas Jawa Barat
                    </span>
                </div>

                <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="py-3 px-4 font-medium whitespace-nowrap">Nama Komoditas</th>
                                <th className="py-3 px-4 font-medium whitespace-nowrap">Kategori</th>
                                <th className="py-3 px-4 font-medium whitespace-nowrap">Wilayah Sentra</th>
                                <th className="py-3 px-4 font-medium whitespace-nowrap">Harga Terkini</th>
                                <th className="py-3 px-4 font-medium whitespace-nowrap">Tren</th>
                                <th className="py-3 px-4 font-medium whitespace-nowrap">Rekomendasi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {filteredCommodities.map((item) => {
                                const trend = (item.trend || 'Stabil').toLowerCase()
                                const changeVal = item.change_percent !== undefined ? Number(item.change_percent) : 0
                                return (
                                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                                        <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                                            {item.name}
                                        </td>
                                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                            {item.category}
                                        </td>
                                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                            Jawa Barat
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                                            Rp{formatRupiah(Number(item.price))}/{item.unit || 'kg'}
                                        </td>
                                        <td className="py-3 px-4 font-medium whitespace-nowrap">
                                            {trend === 'naik' ? (
                                                <span className="text-green-600">
                                                    Naik ({changeVal >= 0 ? `+${changeVal}%` : `${changeVal}%`})
                                                </span>
                                            ) : trend === 'turun' ? (
                                                <span className="text-rose-500">
                                                    Turun ({changeVal}%)
                                                </span>
                                            ) : (
                                                <span className="text-slate-500">
                                                    Stabil ({changeVal}%)
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                                            {item.recommendation || 'Pantau'}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
