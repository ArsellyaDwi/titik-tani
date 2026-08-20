'use client'
import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export default function Banner() {
    const [isOpen, setIsOpen] = React.useState(true);

    return isOpen && (
        <div className="w-full px-3 sm:px-6 py-2 font-medium text-xs sm:text-sm text-white text-center bg-gradient-to-r from-emerald-600 via-green-600 to-teal-700 shadow-2xs overflow-hidden">
            <div className='flex items-center justify-between max-w-7xl mx-auto gap-2 sm:gap-4'>
                <div className='flex items-center gap-1.5 sm:gap-2 min-w-0 text-left sm:text-center flex-1'>
                    <p className='truncate text-[11px] sm:text-xs md:text-sm'>
                        <span className='font-bold underline decoration-emerald-300'>Info Pasar:</span> Data tren harga harian 12 komoditas pangan sentra Jawa Barat.
                    </p>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                    <Link 
                        href="/komoditas" 
                        prefetch={true}
                        className="group font-semibold text-[11px] sm:text-xs text-green-900 bg-white hover:bg-green-50 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full flex items-center gap-1 transition shrink-0 whitespace-nowrap"
                    >
                        <span>Pantau Pasar</span>
                        <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform duration-200" />
                    </Link>
                    <button 
                        onClick={() => setIsOpen(false)} 
                        type="button" 
                        className="text-white hover:text-emerald-200 p-1 shrink-0" 
                        aria-label="Close banner"
                    >
                        <svg width="11" height="11" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect y="12.532" width="17.498" height="2.1" rx="1.05" transform="rotate(-45.74 0 12.532)" fill="currentColor" />
                            <rect x="12.533" y="13.915" width="17.498" height="2.1" rx="1.05" transform="rotate(-135.74 12.533 13.915)" fill="currentColor" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};
