'use client'
import Image from 'next/image'
import Link from 'next/link'
import React, { useState, useEffect } from 'react'

const ProductCard = ({ product }) => {
    const defaultImg = product?.image_url || (product?.slug ? `/assets/images/${product.slug}.jpg` : '/assets/images/placeholder.jpg')
    const [imgSrc, setImgSrc] = useState(defaultImg)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        if (product) {
            setImgSrc(product.image_url || (product.slug ? `/assets/images/${product.slug}.jpg` : '/assets/images/placeholder.jpg'))
        }
    }, [product?.image_url, product?.slug])

    if (!product) return null

    const formatRupiah = (val) => {
        if (typeof val !== 'number' || isNaN(val)) {
            if (typeof val === 'string') return val
            return '0'
        }
        return val.toLocaleString('id-ID')
    }

    const changePercent = product.change_percent !== undefined 
        ? Number(product.change_percent) 
        : (product.analysis?.changePercentage !== undefined ? Number(product.analysis.changePercentage) : 0)

    const trend = product.trend || product.analysis?.trend || 'Stabil'
    const isUp = trend === 'Naik' || changePercent > 0
    const isDown = trend === 'Turun' || changePercent < 0

    const targetLink = `/product/${product.slug || product.id}`

    return (
        <Link
            href={targetLink}
            prefetch={true}
            className="group block w-full min-w-0 select-none"
        >
            {/* Image Area with Smooth Scale on Hover */}
            <div className="relative flex items-center justify-center h-40 sm:h-48 md:h-52 w-full overflow-hidden rounded-xl bg-white border border-slate-100 p-2 sm:p-3">
                {isLoading && (
                    <div className="absolute inset-0 bg-slate-100/60 animate-pulse rounded-xl" />
                )}
                <Image
                    src={imgSrc || '/assets/images/placeholder.jpg'}
                    alt={product.name || "Komoditas Titik Tani"}
                    width={400}
                    height={400}
                    className={`
                        w-full
                        h-full
                        object-cover
                        rounded-lg
                        transition-all
                        duration-300
                        ease-out
                        group-hover:scale-105
                        ${isLoading ? 'opacity-0' : 'opacity-100'}
                    `}
                    onLoad={() => setIsLoading(false)}
                    onError={() => {
                        setImgSrc('/assets/images/placeholder.jpg')
                        setIsLoading(false)
                    }}
                    referrerPolicy="no-referrer" 
                />

                {/* Minimal soft indicator badge at top corner */}
                {changePercent !== 0 && (
                    <div className="absolute top-2.5 right-2.5 z-10">
                        <span className={`text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isUp 
                                ? 'text-emerald-700 bg-emerald-50/90 border border-emerald-200/50' 
                                : isDown 
                                    ? 'text-rose-700 bg-rose-50/90 border border-rose-200/50' 
                                    : 'text-slate-600 bg-slate-100/90'
                        }`}>
                            {changePercent >= 0 ? `+${changePercent}%` : `${changePercent}%`}
                        </span>
                    </div>
                )}
            </div>

            {/* Clean Commodity Details */}
            <div className="pt-2 sm:pt-2.5">
                <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800 text-xs sm:text-sm group-hover:text-green-700 transition-colors line-clamp-1">
                            {product.name}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
                            {product.category} &bull; Jawa Barat
                        </p>
                    </div>

                    <div className="text-right shrink-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 whitespace-nowrap">
                            Rp{formatRupiah(product.price)}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-slate-400 font-normal">
                            / {product.unit || 'kg'}
                        </p>
                    </div>
                </div>
            </div>
        </Link>
    )
}

export default ProductCard
