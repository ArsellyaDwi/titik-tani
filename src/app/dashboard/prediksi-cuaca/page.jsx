'use client'

import { useEffect, useMemo, useState } from 'react'
import {
    RefreshCw,
    MapPin,
    CloudSun,
    Droplets,
    CloudRain,
    Sun,
    Cloudy,
    AlertCircle
} from 'lucide-react'

const formatDate = (dateString) => {
    if (!dateString) return '-'

    const date = new Date(dateString.replace(' ', 'T'))

    return date.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Jakarta'
    })
}

const formatShortDate = (dateString) => {
    if (!dateString) return '-'

    const date = new Date(dateString.replace(' ', 'T'))

    return date.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Jakarta'
    })
}

const formatTime = (dateString) => {
    if (!dateString) return '-'

    const date = new Date(dateString.replace(' ', 'T'))

    return (
        date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta'
        }) + ' WIB'
    )
}

const getWeatherIcon = (condition) => {
    const text = String(condition || '').toLowerCase()

    if (text.includes('hujan')) {
        return CloudRain
    }

    if (text.includes('berawan')) {
        return Cloudy
    }

    if (text.includes('cerah')) {
        return Sun
    }

    return CloudSun
}

const getWeatherColor = (condition) => {
    const text = String(condition || '').toLowerCase()

    if (text.includes('hujan')) {
        return 'text-blue-500'
    }

    if (text.includes('berawan')) {
        return 'text-slate-500'
    }

    return 'text-amber-500'
}

const getDominantCondition = (items) => {
    if (!items?.length) return 'Belum tersedia'

    const conditions = items
        .map(item => item.cuaca)
        .filter(Boolean)

    if (!conditions.length) return 'Belum tersedia'

    const counter = {}

    conditions.forEach(condition => {
        counter[condition] = (counter[condition] || 0) + 1
    })

    return Object.entries(counter)
        .sort((a, b) => b[1] - a[1])[0][0]
}

const average = (items, field) => {
    const values = items
        .map(item => Number(item[field]))
        .filter(Number.isFinite)

    if (!values.length) return null

    return values.reduce((sum, value) => sum + value, 0) / values.length
}

export default function PredictionWeatherPage() {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState('')
    const [selectedWilayah, setSelectedWilayah] = useState('Jawa Barat')

    const loadWeather = async (isRefresh = false) => {
        try {
            setError('')

            if (isRefresh) {
                setRefreshing(true)
            } else {
                setLoading(true)
            }

            const response = await fetch('/api/weather', {
                cache: 'no-store'
            })

            if (!response.ok) {
                throw new Error('Gagal mengambil data cuaca.')
            }

            const result = await response.json()

            if (!result.success) {
                throw new Error(
                    result.message || 'Data cuaca tidak tersedia.'
                )
            }

            /*
             * Response API:
             *
             * {
             *   success: true,
             *   data: {
             *      wilayah: [],
             *      forecast: [],
             *      jumlah_wilayah: 27
             *   }
             * }
             */

            setData(result.data)
        } catch (err) {
            console.error('WEATHER PAGE ERROR:', err)
            setError(
                err.message || 'Gagal mengambil data cuaca.'
            )
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    useEffect(() => {
        loadWeather()
    }, [])

    /*
     * ==========================================
     * DATA DARI API
     * ==========================================
     */

    const wilayah = data?.wilayah || []

    const allForecast = useMemo(() => {
        if (!data?.forecast) return []

        return data.forecast.flatMap(item =>
            (item.forecast || []).map(weather => ({
                ...weather,
                wilayah: item.wilayah,
                code: item.code,
                district: item.district,
                village: item.village
            }))
        )
    }, [data])

    /*
     * ==========================================
     * FORECAST YANG DITAMPILKAN
     * ==========================================
     *
     * Jika memilih Jawa Barat:
     * gunakan seluruh 27 wilayah.
     *
     * Jika memilih salah satu wilayah:
     * gunakan wilayah tersebut saja.
     */

    const selectedForecast = useMemo(() => {
        if (!data?.forecast) return []

        if (selectedWilayah === 'Jawa Barat') {
            return allForecast
        }

        return allForecast.filter(
            item => item.wilayah === selectedWilayah
        )
    }, [
        data,
        allForecast,
        selectedWilayah
    ])

    /*
     * ==========================================
     * RATA-RATA JAWA BARAT
     * ==========================================
     *
     * BMKG memberikan data per titik.
     * Di sini kita hitung rata-rata 27 wilayah
     * untuk setiap waktu.
     */

    const provinceForecast = useMemo(() => {
        if (!allForecast.length) return []

        const grouped = {}

        allForecast.forEach(item => {
            if (!item.tanggal) return

            if (!grouped[item.tanggal]) {
                grouped[item.tanggal] = []
            }

            grouped[item.tanggal].push(item)
        })

        return Object.entries(grouped)
            .sort(
                (a, b) =>
                    new Date(a[0].replace(' ', 'T')) -
                    new Date(b[0].replace(' ', 'T'))
            )
            .map(([tanggal, items]) => ({
                tanggal,

                suhu: average(items, 'suhu'),

                kelembapan: average(
                    items,
                    'kelembapan'
                ),

                hujan: average(
                    items,
                    'hujan'
                ),

                angin: average(
                    items,
                    'angin'
                ),

                awan: average(
                    items,
                    'awan'
                ),

                cuaca:
                    getDominantCondition(items)
            }))
    }, [allForecast])

    /*
     * Forecast utama:
     *
     * Jawa Barat -> rata-rata 27 wilayah
     * Wilayah tertentu -> data wilayah tersebut
     */

    const forecast = useMemo(() => {
        if (selectedWilayah === 'Jawa Barat') {
            return provinceForecast
        }

        return selectedForecast
    }, [
        selectedWilayah,
        provinceForecast,
        selectedForecast
    ])

    /*
     * ==========================================
     * KONDISI SAAT INI
     * ==========================================
     */

    const currentWeather = forecast[0]

    const currentCondition = currentWeather
        ? currentWeather.cuaca || 'Belum tersedia'
        : 'Belum tersedia'

    const CurrentIcon =
        getWeatherIcon(currentCondition)

    /*
     * ==========================================
     * PRAKIRAAN 3 HARI
     * ==========================================
     */

    const dailyForecast = useMemo(() => {
        if (!forecast.length) return []

        const grouped = {}

        forecast.forEach(item => {
            if (!item.tanggal) return

            const date = new Date(
                item.tanggal.replace(' ', 'T')
            )

            const key = date.toLocaleDateString(
                'en-CA',
                {
                    timeZone: 'Asia/Jakarta'
                }
            )

            if (!grouped[key]) {
                grouped[key] = []
            }

            grouped[key].push(item)
        })

        return Object.entries(grouped)
            .slice(0, 3)
            .map(([_, items]) => ({
                tanggal: items[0].tanggal,

                suhu: average(
                    items,
                    'suhu'
                ),

                kelembapan: average(
                    items,
                    'kelembapan'
                ),

                hujan: average(
                    items,
                    'hujan'
                ),

                kondisi:
                    getDominantCondition(items)
            }))
    }, [forecast])

    /*
     * ==========================================
     * DETAIL
     * ==========================================
     */

    const detailForecast = useMemo(() => {
        return forecast.slice(0, 24)
    }, [forecast])

    /*
     * ==========================================
     * INDIKASI PANEN
     * ==========================================
     */

    const harvestCondition = useMemo(() => {
        if (!forecast.length) {
            return {
                title: 'Belum tersedia',
                description:
                    'Belum terdapat data cuaca yang dapat dianalisis.',
                color: 'slate'
            }
        }

        const rainValues = forecast
            .map(item => Number(item.hujan))
            .filter(Number.isFinite)

        const cloudValues = forecast
            .map(item => Number(item.awan))
            .filter(Number.isFinite)

        const averageRain = rainValues.length
            ? rainValues.reduce(
                (a, b) => a + b,
                0
            ) / rainValues.length
            : 0

        const averageCloud = cloudValues.length
            ? cloudValues.reduce(
                (a, b) => a + b,
                0
            ) / cloudValues.length
            : 0

        if (averageRain >= 5) {
            return {
                title: 'Perlu Waspada',
                description:
                    'Prakiraan menunjukkan potensi hujan yang cukup tinggi. Pertimbangkan untuk menyesuaikan waktu panen.',
                color: 'blue'
            }
        }

        if (averageCloud >= 75) {
            return {
                title: 'Cukup Berawan',
                description:
                    'Kondisi cenderung berawan. Aktivitas panen masih dapat dilakukan dengan memperhatikan perubahan cuaca.',
                color: 'amber'
            }
        }

        return {
            title: 'Kondisi Mendukung',
            description:
                'Prakiraan menunjukkan kondisi yang relatif mendukung untuk aktivitas panen.',
            color: 'green'
        }
    }, [forecast])

    const handleRefresh = () => {
        loadWeather(true)
    }

    return (
        <div className="space-y-6 w-full min-w-0">

            {/* ================= HEADER ================= */}

            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">

                <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-slate-800">
                        Prediksi Cuaca untuk Panen
                    </h1>

                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Informasi prakiraan cuaca untuk membantu menentukan waktu panen di wilayah Jawa Barat.
                    </p>
                </div>

                <button
                    onClick={handleRefresh}
                    disabled={loading || refreshing}
                    className="shrink-0 inline-flex items-center justify-center gap-2 px-3 py-2 border border-slate-200 rounded-md bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition disabled:opacity-50"
                >
                    <RefreshCw
                        size={14}
                        className={
                            refreshing
                                ? 'animate-spin'
                                : ''
                        }
                    />

                    {refreshing
                        ? 'Memuat...'
                        : 'Perbarui Data'}
                </button>
            </div>

            {/* ================= ERROR ================= */}

            {error && (
                <div className="border border-rose-200 bg-rose-50 rounded-lg p-4 flex gap-3">

                    <AlertCircle
                        size={18}
                        className="text-rose-500 shrink-0"
                    />

                    <div>
                        <p className="text-sm font-medium text-rose-800">
                            Gagal memuat data cuaca
                        </p>

                        <p className="text-xs text-rose-600 mt-1">
                            {error}
                        </p>
                    </div>
                </div>
            )}

            {/* ================= LOKASI ================= */}

            <div className="border border-slate-200 rounded-lg bg-white p-4 sm:p-5">

                <div className="flex items-center gap-2 mb-3">

                    <MapPin
                        size={17}
                        className="text-green-600"
                    />

                    <h2 className="text-sm font-semibold text-slate-800">
                        Lokasi Prakiraan
                    </h2>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                    <div>
                        <p className="text-base font-semibold text-slate-800">
                            {selectedWilayah}
                        </p>

                        <p className="text-xs text-slate-500 mt-1">
                            {loading
                                ? 'Memuat lokasi...'
                                : `${wilayah.length} titik kabupaten/kota Jawa Barat`
                            }
                        </p>
                    </div>

                    <select
                        value={selectedWilayah}
                        onChange={e =>
                            setSelectedWilayah(
                                e.target.value
                            )
                        }
                        className="border border-slate-200 rounded-md px-3 py-2 text-xs bg-white text-slate-700 outline-none focus:border-green-500"
                    >
                        <option value="Jawa Barat">
                            Jawa Barat
                        </option>

                        {wilayah.map(item => (
                            <option
                                key={item.code}
                                value={item.nama}
                            >
                                {item.nama}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* ================= KONDISI PANEN ================= */}

            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">

                <div className="p-4 sm:p-5 border-b border-slate-100">

                    <h2 className="text-sm font-semibold text-slate-800">
                        Indikasi Kondisi Panen
                    </h2>

                    <p className="text-xs text-slate-500 mt-1">
                        Ringkasan kondisi cuaca berdasarkan prakiraan BMKG.
                    </p>
                </div>

                <div className="p-4 sm:p-5">

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

                        {/* KONDISI */}

                        <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">

                            <div className="flex items-center gap-2 text-slate-500 mb-3">

                                <CurrentIcon
                                    size={17}
                                    className={getWeatherColor(
                                        currentCondition
                                    )}
                                />

                                <span className="text-xs">
                                    Kondisi Saat Ini
                                </span>
                            </div>

                            <p className="text-lg font-bold text-slate-800">
                                {loading
                                    ? 'Memuat...'
                                    : currentCondition
                                }
                            </p>
                        </div>

                        {/* SUHU */}

                        <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">

                            <div className="flex items-center gap-2 text-slate-500 mb-3">

                                <CloudSun
                                    size={17}
                                    className="text-amber-500"
                                />

                                <span className="text-xs">
                                    Suhu
                                </span>
                            </div>

                            <p className="text-lg font-bold text-slate-800">

                                {loading || !currentWeather
                                    ? '-'
                                    : `${Math.round(
                                        currentWeather.suhu
                                    )} °C`
                                }

                            </p>
                        </div>

                        {/* KELEMBAPAN */}

                        <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">

                            <div className="flex items-center gap-2 text-slate-500 mb-3">

                                <Droplets
                                    size={17}
                                    className="text-blue-500"
                                />

                                <span className="text-xs">
                                    Kelembapan
                                </span>
                            </div>

                            <p className="text-lg font-bold text-slate-800">

                                {loading || !currentWeather
                                    ? '-'
                                    : `${Math.round(
                                        currentWeather.kelembapan
                                    )}%`
                                }

                            </p>
                        </div>

                        {/* HUJAN */}

                        <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">

                            <div className="flex items-center gap-2 text-slate-500 mb-3">

                                <CloudRain
                                    size={17}
                                    className="text-blue-500"
                                />

                                <span className="text-xs">
                                    Curah Hujan
                                </span>
                            </div>

                            <p className="text-lg font-bold text-slate-800">

                                {loading || !currentWeather
                                    ? '-'
                                    : `${Number(
                                        currentWeather.hujan || 0
                                    ).toFixed(1)} mm`
                                }

                            </p>
                        </div>

                    </div>

                    {/* INDIKASI */}

                    {!loading && forecast.length > 0 && (

                        <div className="mt-4 p-4 rounded-lg border border-green-200 bg-green-50/50">

                            <div className="flex items-start gap-3">

                                <div className="size-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0">

                                    <Sun
                                        size={16}
                                        className="text-green-600"
                                    />

                                </div>

                                <div>

                                    <p className="text-xs font-semibold text-slate-800">

                                        Indikasi:

                                        <span className="text-green-700 ml-1">
                                            {harvestCondition.title}
                                        </span>

                                    </p>

                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                        {harvestCondition.description}
                                    </p>

                                </div>

                            </div>

                        </div>

                    )}
                </div>
            </div>

            {/* ================= 3 HARI ================= */}

            <div className="border border-slate-200 rounded-lg bg-white">

                <div className="p-4 sm:p-5 border-b border-slate-100">

                    <h2 className="text-sm font-semibold text-slate-800">
                        Prakiraan Beberapa Hari ke Depan
                    </h2>

                    <p className="text-xs text-slate-500 mt-1">
                        Ringkasan prakiraan berdasarkan data BMKG.
                    </p>

                </div>

                <div className="p-4 sm:p-5">

                    {loading ? (

                        <div className="text-center py-8 text-xs text-slate-400">
                            Memuat prakiraan cuaca...
                        </div>

                    ) : dailyForecast.length > 0 ? (

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                            {dailyForecast.map(
                                (day, index) => {

                                    const Icon =
                                        getWeatherIcon(
                                            day.kondisi
                                        )

                                    return (
                                        <div
                                            key={
                                                day.tanggal ||
                                                index
                                            }
                                            className="border border-slate-200 rounded-lg p-4 hover:border-green-200 transition"
                                        >

                                            <p className="text-xs font-semibold text-slate-700">
                                                {formatShortDate(
                                                    day.tanggal
                                                )}
                                            </p>

                                            <div className="flex items-center gap-3 mt-4">

                                                <Icon
                                                    size={27}
                                                    className={getWeatherColor(
                                                        day.kondisi
                                                    )}
                                                />

                                                <div>

                                                    <p className="text-xl font-bold text-slate-800">
                                                        {day.suhu !== null
                                                            ? `${Math.round(
                                                                day.suhu
                                                            )} °C`
                                                            : '-'
                                                        }
                                                    </p>

                                                    <p className="text-xs text-slate-500">
                                                        {day.kondisi}
                                                    </p>

                                                </div>

                                            </div>

                                            <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">

                                                <div>

                                                    <p className="text-[11px] text-slate-400">
                                                        Kelembapan
                                                    </p>

                                                    <p className="text-xs font-semibold text-slate-700 mt-1">

                                                        {day.kelembapan !== null
                                                            ? `${Math.round(
                                                                day.kelembapan
                                                            )}%`
                                                            : '-'
                                                        }

                                                    </p>

                                                </div>

                                                <div>

                                                    <p className="text-[11px] text-slate-400">
                                                        Hujan
                                                    </p>

                                                    <p className="text-xs font-semibold text-slate-700 mt-1">

                                                        {day.hujan !== null
                                                            ? `${Number(
                                                                day.hujan
                                                            ).toFixed(1)} mm`
                                                            : '0 mm'
                                                        }

                                                    </p>

                                                </div>

                                            </div>

                                        </div>
                                    )
                                }
                            )}

                        </div>

                    ) : (

                        <div className="text-center py-8 text-xs text-slate-400">
                            Data prakiraan cuaca belum tersedia.
                        </div>

                    )}

                </div>
            </div>

            {/* ================= DETAIL ================= */}

            <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">

                <div className="p-4 sm:p-5 border-b border-slate-100">

                    <h2 className="text-sm font-semibold text-slate-800">
                        Detail Prakiraan Cuaca
                    </h2>

                    <p className="text-xs text-slate-500 mt-1">
                        Kondisi cuaca berdasarkan waktu pengamatan.
                    </p>

                </div>

                <div className="w-full overflow-x-auto">

                    <table className="w-full min-w-[850px] text-left text-xs">

                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">

                            <tr>

                                <th className="py-3 px-4 font-medium">
                                    Waktu
                                </th>

                                <th className="py-3 px-4 font-medium">
                                    Kondisi
                                </th>

                                <th className="py-3 px-4 font-medium">
                                    Suhu
                                </th>

                                <th className="py-3 px-4 font-medium">
                                    Kelembapan
                                </th>

                                <th className="py-3 px-4 font-medium">
                                    Hujan
                                </th>

                                <th className="py-3 px-4 font-medium">
                                    Angin
                                </th>

                                <th className="py-3 px-4 font-medium">
                                    Wilayah
                                </th>

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-slate-100">

                            {loading ? (

                                Array.from({
                                    length: 8
                                }).map(
                                    (_, index) => (
                                        <tr key={index}>

                                            <td
                                                colSpan={7}
                                                className="py-4 px-4 text-center text-slate-300"
                                            >
                                                Memuat data...
                                            </td>

                                        </tr>
                                    )
                                )

                            ) : detailForecast.length > 0 ? (

                                detailForecast.map(
                                    (item, index) => {

                                        const Icon =
                                            getWeatherIcon(
                                                item.cuaca
                                            )

                                        return (
                                            <tr
                                                key={`${item.tanggal}-${item.wilayah}-${index}`}
                                                className="hover:bg-slate-50 transition"
                                            >

                                                <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                                                    {formatTime(
                                                        item.tanggal
                                                    )}
                                                </td>

                                                <td className="py-3 px-4 whitespace-nowrap">

                                                    <div className="flex items-center gap-2">

                                                        <Icon
                                                            size={15}
                                                            className={getWeatherColor(
                                                                item.cuaca
                                                            )}
                                                        />

                                                        <span className="text-slate-700">
                                                            {item.cuaca ||
                                                                '-'}
                                                        </span>

                                                    </div>

                                                </td>

                                                <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                                    {item.suhu ??
                                                        '-'} °C
                                                </td>

                                                <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                                    {item.kelembapan ??
                                                        '-'}%
                                                </td>

                                                <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                                    {item.hujan ??
                                                        0} mm
                                                </td>

                                                <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                                                    {item.angin ??
                                                        '-'} km/jam
                                                </td>

                                                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                                    {item.wilayah ||
                                                        '-'}
                                                </td>

                                            </tr>
                                        )
                                    }
                                )

                            ) : (

                                <tr>

                                    <td
                                        colSpan={7}
                                        className="py-10 text-center text-xs text-slate-400"
                                    >
                                        Data prakiraan cuaca belum tersedia.
                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>
            </div>

            {/* ================= TENTANG ================= */}

            <div className="border border-slate-200 rounded-lg bg-white p-4 sm:p-5">

                <div className="flex items-start gap-3">

                    <div className="size-8 rounded-lg bg-green-50 flex items-center justify-center shrink-0">

                        <CloudSun
                            size={17}
                            className="text-green-600"
                        />

                    </div>

                    <div>

                        <h2 className="text-sm font-semibold text-slate-800">
                            Tentang Informasi Cuaca
                        </h2>

                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            Data prakiraan cuaca bersumber dari BMKG.
                            Informasi ini digunakan sebagai bahan pertimbangan
                            tambahan dalam menentukan aktivitas panen.
                            Kondisi cuaca aktual di lapangan dapat berbeda
                            dari hasil prakiraan.
                        </p>

                    </div>

                </div>

            </div>

        </div>
    )
}