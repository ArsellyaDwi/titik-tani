'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function ComparisonPage() {
    const [commodities, setCommodities] = useState([])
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
                const { data } = await supabase.from('commodities').select('*').order('name')
                if (data) setCommodities(data)
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [])

    return (
        <div className="max-w-6xl space-y-6">
            <div>
                <h1 className="text-2xl font-semibold text-slate-800">
                    Perbandingan Harga Komoditas
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    Komparasi harga dan status pasar 12 komoditas pangan sentra Jawa Barat.
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                    Sumber data: Dashboard Jabar Harga Pangan Provinsi Jawa Barat.
                </p>
            </div>

            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-800">
                        Tabel Komparasi Komoditas
                    </h2>
                    <span className="text-xs text-slate-500">
                        Total {commodities.length} Komoditas
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                            <tr>
                                <th className="py-3 px-4 font-medium">Nama Komoditas</th>
                                <th className="py-3 px-4 font-medium">Kategori</th>
                                <th className="py-3 px-4 font-medium">Wilayah Sentra</th>
                                <th className="py-3 px-4 font-medium">Harga Terkini</th>
                                <th className="py-3 px-4 font-medium">Tren</th>
                                <th className="py-3 px-4 font-medium">Rekomendasi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {commodities.map((item) => {
                                const trend = (item.trend || 'Stabil').toLowerCase()
                                return (
                                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                                        <td className="py-3 px-4 font-semibold text-slate-800">
                                            {item.name}
                                        </td>
                                        <td className="py-3 px-4 text-slate-500">
                                            {item.category}
                                        </td>
                                        <td className="py-3 px-4 text-slate-600">
                                            {item.region}
                                        </td>
                                        <td className="py-3 px-4 font-semibold text-slate-900">
                                            {currency} {formatRupiah(Number(item.price))}/{item.unit || 'kg'}
                                        </td>
                                        <td className="py-3 px-4 font-medium">
                                            {trend === 'naik' ? (
                                                <span className="text-green-600">
                                                    Naik (+{item.change_percent}%)
                                                </span>
                                            ) : trend === 'turun' ? (
                                                <span className="text-rose-500">
                                                    Turun ({item.change_percent}%)
                                                </span>
                                            ) : (
                                                <span className="text-slate-500">
                                                    Stabil
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 font-medium text-slate-800">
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
