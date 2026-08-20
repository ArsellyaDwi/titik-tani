'use client'
import { useState } from "react"
import { TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react"

const ProductDescription = ({ product }) => {
    if (!product) return null
    const [activeTab, setActiveTab] = useState('Deskripsi')

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || 'Rp'
    const changePercent = product.change_percent !== undefined 
        ? Number(product.change_percent) 
        : (product.analysis?.changePercentage !== undefined ? Number(product.analysis.changePercentage) : 0)

    const trend = product.trend || product.analysis?.trend || 'Stabil'
    const recommendation = product.recommendation || product.analysis?.recommendation || 'Pantau'
    const analysisText = typeof product.analysis === 'string' 
        ? product.analysis 
        : (product.analysis?.explanation || product.analysis?.insight || "Pergerakan harga komoditas ini dipantau secara berkala di pasar sentra Jawa Barat untuk memberikan rekomendasi waktu jual yang optimal bagi petani.")

    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) {
            if (typeof val === 'string') return val
            return '0'
        }
        return val.toLocaleString('id-ID')
    }

    const isUp = trend?.toLowerCase() === 'naik' || changePercent > 0
    const isDown = trend?.toLowerCase() === 'turun' || changePercent < 0
    const changeFormatted = changePercent !== 0 
        ? (changePercent >= 0 ? `+${changePercent}%` : `${changePercent}%`)
        : '0%'

    return (
        <div className="my-8 sm:my-14 text-sm text-slate-600 w-full min-w-0">
            {/* Minimal Clean Tabs */}
            <div className="flex border-b border-slate-200 mb-6 sm:mb-8 max-w-2xl gap-6 sm:gap-8">
                {['Deskripsi', 'Analisis Harga'].map((tab) => (
                    <button
                        key={tab}
                        className={`pb-3 font-medium text-xs sm:text-sm transition relative cursor-pointer ${
                            tab === activeTab
                                ? 'text-green-600 font-semibold after:content-[\'\'] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-green-600 after:rounded-full'
                                : 'text-slate-400 hover:text-slate-700'
                        }`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab: Deskripsi */}
            {activeTab === 'Deskripsi' && (
                <div className="max-w-2xl">
                    <p className="leading-relaxed text-slate-700 text-xs sm:text-base font-normal">
                        {product.description || "Informasi deskripsi komoditas belum tersedia."}
                    </p>
                    <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 text-xs">
                        <div>
                            <span className="text-slate-400 block">Kategori</span>
                            <span className="font-semibold text-slate-800 mt-1 block truncate">{product.category || 'Pangan'}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">Wilayah Sentra</span>
                            <span className="font-semibold text-slate-800 mt-1 block truncate">{product.region || 'Jawa Barat'}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">Satuan Ukur</span>
                            <span className="font-semibold text-slate-800 mt-1 block truncate">{product.unit || 'kg'}</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab: Analisis Harga */}
            {activeTab === 'Analisis Harga' && (
                <div className="max-w-3xl">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8">
                        <div>
                            <p className="text-xs text-slate-400">
                                Harga Terkini
                            </p>
                            <p className="text-lg sm:text-xl font-semibold text-slate-900 mt-1 sm:mt-2 truncate">
                                {currency} {formatRupiah(product.price)}
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {product.unit ? (product.unit.startsWith('per') ? product.unit : `per ${product.unit}`) : 'per kg'}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-slate-400">
                                Tren Harga
                            </p>
                            <div className="flex items-center gap-1.5 mt-1 sm:mt-2">
                                {isUp && <TrendingUp size={18} className="text-emerald-600 shrink-0" />}
                                {isDown && <TrendingDown size={18} className="text-rose-600 shrink-0" />}
                                {!isUp && !isDown && <Minus size={18} className="text-slate-400 shrink-0" />}
                                <p className={`font-semibold text-sm sm:text-base ${isUp ? 'text-emerald-700' : isDown ? 'text-rose-700' : 'text-slate-900'}`}>
                                    {changeFormatted}
                                </p>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 truncate">
                                {trend} &bull; {product.region || 'Jawa Barat'}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-slate-400">
                                Rekomendasi Waktu Jual
                            </p>
                            <p className="text-base sm:text-lg font-semibold text-slate-900 mt-1 sm:mt-2 truncate">
                                {recommendation}
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Berdasarkan data pasar
                            </p>
                        </div>
                    </div>

                    {/* Analisis Pasar Section */}
                    <div className="mt-8 pt-6 border-t border-slate-200">
                        <div className="flex items-center gap-2 mb-3">
                            <BarChart3
                                size={18}
                                className="text-green-600 shrink-0"
                            />
                            <p className="font-semibold text-slate-900 text-sm sm:text-base">
                                Analisis Pasar Terkini
                            </p>
                        </div>

                        <p className="leading-relaxed max-w-2xl text-slate-700 text-xs sm:text-sm">
                            {analysisText}
                        </p>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ProductDescription
