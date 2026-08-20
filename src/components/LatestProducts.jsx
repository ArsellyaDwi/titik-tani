'use client'

import { useState, useEffect } from 'react'
import Title from './Title'
import ProductCard from './ProductCard'
import { supabase } from '@/lib/supabase'

export default function LatestProducts({ commodities, loading: parentLoading, errorMessage: parentError }) {
    const isManagedByParent = commodities !== undefined
    const [localProducts, setLocalProducts] = useState([])
    const [localLoading, setLocalLoading] = useState(!isManagedByParent)
    const [localError, setLocalError] = useState('')

    const products = isManagedByParent ? commodities.slice(0, 8) : localProducts
    const loading = isManagedByParent ? parentLoading : localLoading
    const errorMessage = isManagedByParent ? parentError : localError

    useEffect(() => {
        if (isManagedByParent) return

        let isMounted = true
        async function fetchLatest() {
            setLocalLoading(true)
            setLocalError('')

            try {
                const { data, error } = await supabase
                    .from('commodities')
                    .select('*')
                    .order('name', { ascending: true })
                    .limit(8)

                if (error) throw error

                if (isMounted) {
                    setLocalProducts(data || [])
                }
            } catch (err) {
                console.error('GAGAL FETCH COMMODITIES:', err)
                if (isMounted) {
                    setLocalProducts([])
                    setLocalError(err?.message || 'Data komoditas belum dapat dimuat.')
                }
            } finally {
                if (isMounted) {
                    setLocalLoading(false)
                }
            }
        }

        fetchLatest()
        return () => { isMounted = false }
    }, [isManagedByParent])

    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full min-w-0">
            <Title
                title="Pembaruan Harga Komoditas"
                description="Daftar pemantauan harga 12 komoditas pangan pokok dan hortikultura Jawa Barat."
                href="/komoditas"
                visibleButton={true}
            />

            {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 mt-6">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <div key={i} className="h-64 sm:h-72 bg-slate-100 animate-pulse rounded-2xl" />
                    ))}
                </div>
            ) : errorMessage ? (
                <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl mt-6 p-6">
                    <p className="text-sm font-medium text-slate-700">Data komoditas belum dapat dimuat.</p>
                    <p className="text-xs text-slate-400 mt-1">{errorMessage}</p>
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl mt-6 p-6">
                    <p className="text-sm font-medium text-slate-700">Belum ada data komoditas.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 mt-6">
                    {products.map((item) => (
                        <ProductCard key={item.id} product={item} />
                    ))}
                </div>
            )}
        </section>
    )
}


