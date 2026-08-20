'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Hero from '@/components/Hero'
import LatestProducts from '@/components/LatestProducts'
import BestSelling from '@/components/BestSelling'
import OurSpecs from '@/components/OurSpec'
import Newsletter from '@/components/Newsletter'

export default function HomePage() {
    const [commodities, setCommodities] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        let isMounted = true
        async function fetchCommodities() {
            setLoading(true)
            setError(null)
            try {
                console.log('SUPABASE URL EXISTS:', Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL))
                console.log('SUPABASE KEY EXISTS:', Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY))

                const { data, error } = await supabase
                    .from('commodities')
                    .select('*')
                    .order('name', { ascending: true })

                console.log('COMMODITIES DATA:', data)
                if (error) {
                    console.error('COMMODITIES ERROR:', error)
                    throw error
                }

                if (isMounted) {
                    setCommodities(data || [])
                }
            } catch (err) {
                console.error('SUPABASE ERROR:', err)
                if (isMounted) {
                    setError(err?.message || 'Data komoditas gagal dimuat.')
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchCommodities()
        return () => { isMounted = false }
    }, [])

    return (
        <div className="w-full">
            <Hero commodities={commodities} />
            <LatestProducts commodities={commodities} loading={loading} errorMessage={error} />
            <BestSelling commodities={commodities} loading={loading} errorMessage={error} />
            <OurSpecs />
            <Newsletter />
        </div>
    )
}

