'use client'
import React, { useState } from 'react'
import Title from './Title'
import toast from 'react-hot-toast'

const Newsletter = () => {
    const [email, setEmail] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        if (email.trim()) {
            toast.success('Berhasil berlangganan notifikasi harga pasar harian!')
            setEmail('')
        }
    }

    return (
        <div className='flex flex-col items-center px-4 sm:px-6 my-14 sm:my-24 max-w-7xl mx-auto w-full'>
            <Title 
                title="Langganan Ringkasan Pasar Harian" 
                description="Dapatkan laporan fluktuasi harga komoditas pangan dan rekomendasi waktu jual langsung ke email Anda setiap pagi." 
                visibleButton={false} 
            />
            <form onSubmit={handleSubmit} className='flex flex-col min-[480px]:flex-row items-stretch min-[480px]:items-center bg-slate-100 text-sm p-1.5 rounded-2xl min-[480px]:rounded-full w-full max-w-xl my-6 sm:my-8 border border-slate-200 gap-2 min-[480px]:gap-0 shadow-2xs'>
                <input 
                    className='flex-1 px-4 sm:pl-5 py-2.5 min-[480px]:py-0 outline-none bg-transparent text-slate-700 placeholder-slate-400 text-xs sm:text-sm min-w-0' 
                    type="email" 
                    placeholder='Masukkan alamat email Anda' 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <button type="submit" className='font-semibold bg-green-600 hover:bg-green-700 text-white px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl min-[480px]:rounded-full transition text-xs sm:text-sm shrink-0 cursor-pointer shadow-2xs text-center'>
                    Dapatkan Update
                </button>
            </form>
        </div>
    )
}

export default Newsletter
