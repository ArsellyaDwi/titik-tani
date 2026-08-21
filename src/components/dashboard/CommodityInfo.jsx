'use client'

export default function CommodityInfo({ commodity, lastUpdated }) {
    if (!commodity) return null

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || 'Rp'
    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) return '0'
        return val.toLocaleString('id-ID')
    }

    const trend = (commodity.trend || 'Stabil').toLowerCase()

    return (
        <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white mt-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-slate-100">
                <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-800 truncate">
                        {commodity.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {commodity.category || 'Pangan'} &bull; {commodity.region || 'Jawa Barat'}
                    </p>
                </div>

                <div className="text-[11px] sm:text-xs text-slate-400">
                    Sumber data: Dashboard Jabar Harga Pangan Provinsi Jawa Barat
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-3 text-xs">
                <div className="min-w-0">
                    <p className="text-slate-400">Harga Terbaru</p>
                    <p className="text-sm sm:text-base font-semibold text-slate-800 mt-0.5 truncate">
                        {currency} {formatRupiah(Number(commodity.price))}/{commodity.unit || 'kg'}
                    </p>
                </div>

                <div className="min-w-0">
                    <p className="text-slate-400">Tren Pasar</p>
                    <p className={`font-semibold mt-0.5 text-xs sm:text-sm truncate ${
                        trend === 'naik' ? 'text-green-600' : trend === 'turun' ? 'text-rose-500' : 'text-slate-600'
                    }`}>
                        {trend === 'naik' ? 'Naik' : trend === 'turun' ? 'Turun' : 'Stabil'}
                    </p>
                </div>

                <div className="min-w-0">
                    <p className="text-slate-400">Rekomendasi</p>
                    <p className="font-semibold text-slate-700 mt-0.5 text-xs sm:text-sm truncate">
                        {commodity.recommendation || 'Pantau'}
                    </p>
                </div>

                <div className="min-w-0">
                    <p className="text-slate-400">Pembaruan</p>
                    <p className="text-slate-600 mt-0.5 text-xs sm:text-sm truncate">
                        {lastUpdated || 'Hari Ini'}
                    </p>
                </div>
            </div>
        </div>
    )
}
