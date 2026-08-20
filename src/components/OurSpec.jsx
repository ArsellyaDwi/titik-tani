import React from 'react'
import Title from './Title'

const specsData = [
    {
        title: "Analisis Tren Harga Terkini",
        description: "Pelacakan fluktuasi harga komoditas pasar harian berbasis data historis sentra pasar Jawa Barat.",
        accent: "#16a34a",
        label: "TREN"
    },
    {
        title: "Rekomendasi Waktu Jual Cerdas",
        description: "Algoritma titik jual (Tahan Stok / Jual Sekarang / Pantau) untuk memaksimalkan hasil panen petani.",
        accent: "#ea580c",
        label: "REKOMENDASI"
    },
    {
        title: "Tingkat Kepercayaan Terverifikasi",
        description: "Skor akurasi berbasis konsistensi data harga pasar induk dan laporan harga komoditas lapangan.",
        accent: "#2563eb",
        label: "AKURASI"
    }
]

const OurSpecs = () => {
    return (
        <div className='px-4 sm:px-6 my-12 sm:my-20 max-w-7xl mx-auto w-full'>
            <Title 
                visibleButton={false} 
                title='Keunggulan Titik Tani' 
                description="Membantu petani dan pelaku agribisnis mengambil keputusan penjualan hasil panen berbasis data akurat." 
            />

            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 gap-y-8 sm:gap-y-10 mt-8 sm:mt-12'>
                {specsData.map((spec, index) => {
                    return (
                        <div 
                            className='relative min-h-36 sm:min-h-44 p-6 sm:px-8 flex flex-col items-center justify-center w-full text-center border rounded-2xl transition hover:border-slate-300' 
                            style={{ backgroundColor: spec.accent + '0D', borderColor: spec.accent + '33' }} 
                            key={index}
                        >
                            <div 
                                className='absolute -top-3 text-white text-[10px] font-bold px-3 py-0.5 sm:py-1 rounded-full shadow-2xs' 
                                style={{ backgroundColor: spec.accent }}
                            >
                                {spec.label}
                            </div>
                            <h3 className='text-slate-800 font-semibold text-sm sm:text-base mt-2'>{spec.title}</h3>
                            <p className='text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed'>{spec.description}</p>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

export default OurSpecs
