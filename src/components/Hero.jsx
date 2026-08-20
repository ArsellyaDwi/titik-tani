'use client'
import { ArrowRightIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import CategoriesMarquee from './CategoriesMarquee'

const Hero = ({ commodities }) => {
    return (
        <div className="w-full px-4 sm:px-6">
            <div className='flex flex-col xl:flex-row gap-6 sm:gap-7 max-w-7xl mx-auto my-6 sm:my-10'>
                {/* Main Hero Card */}
                <div className='relative flex-1 flex flex-col md:flex-row items-center md:items-end justify-between bg-green-200 rounded-3xl xl:min-h-100 overflow-hidden'>
                    {/* Left Text & Actions */}
                    <div className='p-6 sm:p-10 lg:p-14 z-10 w-full md:max-w-xl'>
                        <h1 className='text-[28px] sm:text-[34px] lg:text-[44px] leading-[1.2] mb-3 sm:mb-4 font-semibold text-slate-800 max-w-sm sm:max-w-xl'>
                            Tahu Kapan Waktu Terbaik <span className='bg-gradient-to-r from-green-700 to-emerald-600 bg-clip-text text-transparent'>Menjual Panen.</span>
                        </h1>
                        
                        <p className='text-slate-700 text-sm sm:text-base max-w-lg mb-6 leading-relaxed'>
                            Pantau harga komoditas, lihat tren pasar, dan dapatkan insight untuk membantu menentukan waktu jual yang lebih tepat.
                        </p>

                        <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-6 mt-4'>
                            <Link 
                                href='/dashboard' 
                                prefetch={true}
                                className='bg-slate-800 text-white text-sm font-medium py-3 px-6 sm:py-3.5 sm:px-8 rounded-xl hover:bg-slate-900 transition shadow-xs flex items-center justify-center text-center'
                            >
                                Dashboard Analisis
                            </Link>
                            <Link 
                                href='/komoditas' 
                                prefetch={true}
                                className='group bg-white/80 backdrop-blur-xs text-slate-800 text-sm font-medium py-3 px-6 sm:py-3.5 sm:px-8 rounded-xl hover:bg-white transition border border-green-300 flex items-center justify-center gap-2'
                            >
                                <span>Komoditas</span>
                                <ArrowRightIcon size={16} className='group-hover:translate-x-1 transition-transform duration-200' />
                            </Link>
                        </div>
                    </div>

                    {/* ONLY ONE FARMER IMAGE ACROSS ALL BREAKPOINTS */}
                    <div className='w-full md:w-auto flex justify-center md:justify-end md:self-end px-4 md:px-0 md:pr-4 lg:pr-8 mix-blend-multiply pointer-events-none mt-2 md:mt-0'>
                        <Image 
                            className='w-auto h-52 sm:h-64 md:h-72 lg:h-80 max-w-[260px] sm:max-w-[300px] md:max-w-none object-contain drop-shadow-sm' 
                            src={"/assets/images/petani.png"} 
                            alt="Petani Titik Tani" 
                            width={320} 
                            height={320} 
                            priority 
                            referrerPolicy="no-referrer" 
                        />
                    </div>
                </div>

                {/* Side Promo Cards */}
                <div className='flex flex-col sm:grid sm:grid-cols-2 xl:flex xl:flex-col gap-3.5 w-full xl:max-w-[316px] text-sm text-slate-600'>
                    {/* Card 1: Tren Naik */}
                    <Link href='/komoditas?trend=Naik' prefetch={true} className='flex-1 flex items-center justify-between w-full bg-orange-200 rounded-3xl p-4 px-5 sm:p-5 sm:px-6 group transition'>
                        <div className="min-w-0 pr-2">
                            <div className='text-orange-800 text-xs font-bold uppercase tracking-wider mb-0.5'>
                                TREN NAIK
                            </div>
                            <p className='text-[19px] sm:text-[22px] lg:text-[24px] leading-tight font-semibold text-slate-800'>
                                Rekomendasi Tahan Stok
                            </p>
                            <p className='flex items-center gap-1.5 mt-2 text-slate-700 font-medium text-xs group-hover:text-orange-900'>
                                <span>Lihat Komoditas</span>
                                <ArrowRightIcon className='group-hover:translate-x-1 transition-transform duration-200 shrink-0' size={14} />
                            </p>
                        </div>
                        {/* Commodity Image */}
                        <div className='flex items-center justify-center shrink-0 mix-blend-multiply'>
                            <Image 
                                className='size-16 sm:size-20 object-contain rounded-xl' 
                                src={"/assets/images/rekomendasi_stok.jpg"} 
                                alt="Komoditas Tani" 
                                width={80} 
                                height={80} 
                                referrerPolicy="no-referrer" 
                            />
                        </div>
                    </Link>

                    {/* Card 2: Jawa Barat */}
                    <Link href='/dashboard' prefetch={true} className='flex-1 flex items-center justify-between w-full bg-blue-200 rounded-3xl p-4 px-5 sm:p-5 sm:px-6 group transition'>
                        <div className="min-w-0 pr-2">
                            <div className='text-blue-800 text-xs font-bold uppercase tracking-wider mb-0.5'>
                                JAWA BARAT
                            </div>
                            <p className='text-[19px] sm:text-[22px] lg:text-[24px] leading-tight font-semibold text-slate-800'>
                                Sentra Pangan Jawa Barat
                            </p>
                            <p className='flex items-center gap-1.5 mt-2 text-slate-700 font-medium text-xs group-hover:text-blue-900'>
                                <span>Dashboard Analisis</span>
                                <ArrowRightIcon className='group-hover:translate-x-1 transition-transform duration-200 shrink-0' size={14} />
                            </p>
                        </div>
                        {/* Java Produce Image */}
                        <div className='flex items-center justify-center shrink-0 mix-blend-multiply'>
                            <Image 
                                className='size-16 sm:size-20 object-contain rounded-xl' 
                                src={"/assets/images/peta_jawa.png"} 
                                alt="Data Pasar Jawa Barat" 
                                width={80} 
                                height={80} 
                                referrerPolicy="no-referrer" 
                            />
                        </div>
                    </Link>
                </div>
            </div>
            
            <CategoriesMarquee commodities={commodities} />
        </div>
    )
}

export default Hero
