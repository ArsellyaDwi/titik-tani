'use client'

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Share2 } from "lucide-react";
import toast from "react-hot-toast";
import OrdersAreaChart from "./OrdersAreaChart";
import { generatePrediction, formatRupiah, formatDateIndo, DISCLAIMER_TEXT } from "@/lib/prediction";

const ProductDetails = ({ product }) => {
    if (!product) return null;

    const [imgSrc, setImgSrc] = useState(
        product.image_url || (product.slug ? `/assets/images/${product.slug}.jpg` : '/assets/images/placeholder.jpg')
    );

    useEffect(() => {
        if (product) {
            setImgSrc(product.image_url || (product.slug ? `/assets/images/${product.slug}.jpg` : '/assets/images/placeholder.jpg'));
        }
    }, [product?.image_url, product?.slug]);

    // Selected prediction horizon: 3, 6, 8 hari
    const [selectedHorizon, setSelectedHorizon] = useState(3);

    const changePercent = product.change_percent !== undefined 
        ? Number(product.change_percent) 
        : (product.analysis?.changePercentage !== undefined ? Number(product.analysis.changePercentage) : 0);

    const trend = product.trend || product.analysis?.trend || 'Stabil';
    const recommendation = product.recommendation || product.analysis?.recommendation || 'Pantau';
    const analysisText = product.analysis?.explanation || (typeof product.analysis === 'string' ? product.analysis : null) || 'Insight berdasarkan tren harga: Pergerakan harga masih dalam rentang fluktuasi harian wajar di Jawa Barat.';

    const isUp = trend === 'Naik' || changePercent > 0;
    const isDown = trend === 'Turun' || changePercent < 0;

    // Riwayat harga
    const historyData = useMemo(() => {
        return product.historicalPrices || product.history || [];
    }, [product]);

    // Generate/lookup prediksi untuk 3 horizon (3, 6, 8 hari)
    const predictionsByHorizon = useMemo(() => {
        const h3 = generatePrediction(historyData, 3, product.id);
        const h6 = generatePrediction(historyData, 6, product.id);
        const h8 = generatePrediction(historyData, 8, product.id);

        return {
            3: h3,
            6: h6,
            8: h8
        };
    }, [historyData, product.id]);

    const activePred = predictionsByHorizon[selectedHorizon] || predictionsByHorizon[3];

    // Theme untuk Rekomendasi
    let recTheme = {
        bg: 'bg-emerald-50/60 border-emerald-200/60 text-slate-800',
        badge: 'bg-emerald-600 text-white',
        title: 'Rekomendasi: TUNGGU (Potensi Kenaikan Harga Saat Panen)',
        desc: product.analysis?.harvestAdvice || analysisText
    };

    if (recommendation === 'Jual Sekarang') {
        recTheme = {
            bg: 'bg-rose-50/60 border-rose-200/60 text-slate-800',
            badge: 'bg-rose-500 text-white',
            title: 'Rekomendasi: JUAL SEKARANG (Waktu Tepat Menjual)',
            desc: product.analysis?.harvestAdvice || analysisText
        };
    } else if (recommendation === 'Pantau' || recommendation === 'Pantau Harga') {
        recTheme = {
            bg: 'bg-sky-50/50 border-sky-200/60 text-slate-800',
            badge: 'bg-sky-500 text-white',
            title: 'Rekomendasi: PANTAU (Kondisi Pasar Normal)',
            desc: product.analysis?.harvestAdvice || analysisText
        };
    }

    // Arah harga aktif (Naik, Turun, Stabil)
    const predDirection = activePred?.direction || 'Stabil';
    const isPredUp = predDirection === 'Naik';
    const isPredDown = predDirection === 'Turun';

    const handleShare = () => {
        if (typeof window !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href);
            toast.success('Tautan komoditas disalin ke clipboard!');
        }
    };

    return (
        <div className="space-y-6 sm:space-y-8 w-full min-w-0">
            {/* Top Navigation Back */}
            <div className="flex items-center justify-between gap-3">
                <Link href="/komoditas" prefetch={true} className="group inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 hover:text-green-700 font-medium transition">
                    <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform duration-200 shrink-0" />
                    <span className="truncate">Kembali ke Katalog Komoditas</span>
                </Link>
                <button 
                    onClick={handleShare}
                    className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition shrink-0 cursor-pointer"
                >
                    <Share2 size={13} />
                    <span>Bagikan</span>
                </button>
            </div>

            {/* Top Section: Image & Main Info */}
            <div className="flex flex-col lg:flex-row gap-6 lg:gap-12 items-start w-full min-w-0">
                {/* Images Container */}
                <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 w-full lg:w-auto items-center justify-center">
                    <div className="flex justify-center items-center h-64 sm:h-80 md:h-96 w-full max-w-sm mx-auto p-3 bg-white border border-slate-100 rounded-2xl">
                        <Image 
                            src={imgSrc || '/assets/images/placeholder.jpg'} 
                            alt={product.name} 
                            width={600} 
                            height={600} 
                            className="w-full h-full object-cover rounded-xl transition-transform duration-300 hover:scale-105" 
                            priority 
                            onError={() => {
                                setImgSrc('/assets/images/placeholder.jpg')
                            }}
                            referrerPolicy="no-referrer" 
                        />
                    </div>
                </div>

                {/* Main Details & Recommendations */}
                <div className="flex-1 w-full min-w-0">
                    {/* Category & Region */}
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            {product.category}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                            Jawa Barat
                        </span>
                    </div>

                    <h1 className="text-xl sm:text-3xl lg:text-4xl font-bold text-slate-800 tracking-tight">
                        {product.name}
                    </h1>

                    {/* Price Header */}
                    <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3 my-3 sm:my-4">
                        <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900">
                            Rp{formatRupiah(product.price)}
                        </span>
                        <span className="text-slate-500 font-medium text-xs sm:text-sm">
                            / {product.unit || 'kg'}
                        </span>

                        {/* Trend badge */}
                        <span className={`text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full ${
                            isUp ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' : isDown ? 'bg-rose-50 text-rose-700 border border-rose-200/60' : 'bg-slate-100 text-slate-800'
                        }`}>
                            {changePercent >= 0 ? `+${changePercent}%` : `${changePercent}%`} (Tren: {trend})
                        </span>
                    </div>

                    {/* Recommendation Card */}
                    <div className={`p-4 sm:p-5 rounded-2xl border ${recTheme.bg} my-4 sm:my-6`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${recTheme.badge}`}>
                                {recommendation}
                            </span>
                            <div className="text-[11px] font-semibold text-slate-600 bg-white/90 px-2.5 py-1 rounded-lg border border-slate-200/70">
                                Rekomendasi Titik Tani
                            </div>
                        </div>
                        <h4 className="font-semibold text-sm sm:text-base mt-2 text-slate-800">{recTheme.title}</h4>
                        <p className="text-xs sm:text-sm mt-1 leading-relaxed text-slate-600">{recTheme.desc}</p>
                    </div>

                    {/* Quick Metadata */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 my-4 text-xs">
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                            <p className="text-slate-500 mb-1">Kategori</p>
                            <p className="font-semibold text-slate-800 text-xs sm:text-sm truncate">
                                {product.category}
                            </p>
                        </div>
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                            <p className="text-slate-500 mb-1">Wilayah Sentra</p>
                            <p className="font-semibold text-slate-800 text-xs sm:text-sm truncate">
                                Jawa Barat
                            </p>
                        </div>
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl col-span-2 sm:col-span-1">
                            <p className="text-slate-500 mb-1">Satuan Ukur</p>
                            <p className="font-semibold text-slate-800 text-xs sm:text-sm truncate">
                                {product.unit || 'kg'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Price Chart Section */}
            <div className="pt-4">
                <OrdersAreaChart 
                    data={product.historicalPrices || product.history || []} 
                    prediction={activePred}
                    title={`Grafik Tren & Proyeksi Panen ${product.name}`}
                    unit={product.unit || 'kg'}
                />
            </div>
        </div>
    );
};

export default ProductDetails;
