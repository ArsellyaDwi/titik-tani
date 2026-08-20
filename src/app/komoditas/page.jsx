'use client'
import { Suspense, useState, useMemo, useEffect } from "react"
import ProductCard from "@/components/ProductCard"
import { Search, RotateCcw, ChevronDown } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"

function KomoditasContent() {
    const searchParams = useSearchParams()
    const router = useRouter()

    const initialSearch = searchParams.get('search') || ''
    const initialCategory = searchParams.get('category') || 'Semua'
    const initialTrend = searchParams.get('trend') || 'Semua'
    const initialRec = searchParams.get('recommendation') || 'Semua'

    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [errorMessage, setErrorMessage] = useState('')

    const [searchTerm, setSearchTerm] = useState(initialSearch)
    const [selectedCategory, setSelectedCategory] = useState(initialCategory)
    const [selectedTrend, setSelectedTrend] = useState(initialTrend)
    const [selectedRec, setSelectedRec] = useState(initialRec)
    const [sortBy, setSortBy] = useState('popular')

    // Fetch commodities from Supabase
    useEffect(() => {
        let isMounted = true

        async function fetchCommodities() {
            setLoading(true)
            setErrorMessage('')
            try {
                const { data, error } = await supabase
                    .from('commodities')
                    .select('*')
                    .order('name', { ascending: true })

                console.log('SUPABASE COMMODITIES DATA:', data)
                console.log('SUPABASE COMMODITIES ERROR:', error)

                if (error) {
                    throw error
                }

                if (isMounted) {
                    setProducts(data || [])
                }
            } catch (err) {
                console.error('GAGAL FETCH COMMODITIES:', err)
                if (isMounted) {
                    setProducts([])
                    setErrorMessage(err?.message || 'Data komoditas gagal dimuat')
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchCommodities()

        return () => {
            isMounted = false
        }
    }, [])

    useEffect(() => {
        if (searchParams.get('search')) setSearchTerm(searchParams.get('search'))
        if (searchParams.get('category')) setSelectedCategory(searchParams.get('category'))
        if (searchParams.get('trend')) setSelectedTrend(searchParams.get('trend'))
        if (searchParams.get('recommendation')) setSelectedRec(searchParams.get('recommendation'))
    }, [searchParams])

    const categories = useMemo(() => {
        const set = new Set(products.map(p => p.category).filter(Boolean))
        return ['Semua', ...Array.from(set)]
    }, [products])

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase()
                const matchesName = p.name?.toLowerCase().includes(term)
                const matchesCat = p.category?.toLowerCase().includes(term)
                if (!matchesName && !matchesCat) return false
            }

            if (selectedCategory !== 'Semua' && p.category !== selectedCategory) {
                return false
            }

            if (selectedTrend !== 'Semua') {
                const trend = p.trend || p.analysis?.trend
                if (trend !== selectedTrend) return false
            }

            if (selectedRec !== 'Semua') {
                const rec = p.recommendation || p.analysis?.recommendation
                if (rec !== selectedRec) return false
            }

            return true
        }).sort((a, b) => {
            if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0)
            if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0)
            if (sortBy === 'change-desc') return Math.abs(b.change_percent || 0) - Math.abs(a.change_percent || 0)
            return 0
        })
    }, [products, searchTerm, selectedCategory, selectedTrend, selectedRec, sortBy])

    const handleReset = () => {
        setSearchTerm('')
        setSelectedCategory('Semua')
        setSelectedTrend('Semua')
        setSelectedRec('Semua')
        setSortBy('popular')
        router.push('/komoditas')
    }

    const hasActiveFilters = searchTerm !== '' || selectedCategory !== 'Semua' || selectedTrend !== 'Semua' || selectedRec !== 'Semua'

    return (
        <div className="min-h-[75vh] w-full px-4 sm:px-6 py-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <h1 className="text-2xl font-semibold text-slate-800">
                            Komoditas Pangan Jawa Barat
                        </h1>
                        <p className="text-slate-500 text-xs sm:text-sm mt-1">
                            Pantau harga dan rekomendasi 12 komoditas pangan sentra Jawa Barat.
                        </p>
                    </div>

                    <div className="relative self-start sm:self-auto shrink-0">
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="appearance-none bg-white border border-slate-200 text-slate-700 text-xs sm:text-sm rounded-lg px-3 py-2 pr-8 outline-none focus:border-green-600 cursor-pointer"
                        >
                            <option value="popular">Urutan: Standar</option>
                            <option value="price-asc">Harga: Terendah &rarr; Tertinggi</option>
                            <option value="price-desc">Harga: Tertinggi &rarr; Terendah</option>
                            <option value="change-desc">Fluktuasi % Tertinggi</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>
                </div>

                {/* Filter Row */}
                <div className="border border-slate-200 rounded-lg p-3 sm:p-4 bg-white space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="sm:col-span-2 lg:col-span-2 relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Cari nama komoditas atau kategori..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-md text-xs sm:text-sm text-slate-700 outline-none focus:border-green-600"
                            />
                        </div>

                        <div className="relative">
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="w-full appearance-none bg-white border border-slate-200 text-slate-700 text-xs sm:text-sm rounded-md px-3 py-2 pr-8 outline-none focus:border-green-600 cursor-pointer"
                            >
                                <option value="Semua">Semua Kategori</option>
                                {categories.filter(c => c !== 'Semua').map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>

                        <div className="relative">
                            <select
                                value={selectedTrend}
                                onChange={(e) => setSelectedTrend(e.target.value)}
                                className="w-full appearance-none bg-white border border-slate-200 text-slate-700 text-xs sm:text-sm rounded-md px-3 py-2 pr-8 outline-none focus:border-green-600 cursor-pointer"
                            >
                                <option value="Semua">Semua Tren</option>
                                <option value="Naik">Tren: Naik</option>
                                <option value="Turun">Tren: Turun</option>
                                <option value="Stabil">Tren: Stabil</option>
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    </div>

                    {hasActiveFilters && (
                        <div className="pt-2 flex justify-end">
                            <button
                                onClick={handleReset}
                                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-md transition cursor-pointer"
                            >
                                <RotateCcw size={12} /> Reset Filter
                            </button>
                        </div>
                    )}
                </div>

                {/* List Count */}
                <div className="text-xs text-slate-500">
                    {loading ? 'Memuat data komoditas...' : `Menampilkan ${filteredProducts.length} komoditas Jawa Barat`}
                </div>

                {/* Products Grid: 2 columns on mobile, 2 on sm, 3 on md, 4 on lg */}
                {loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 mb-16 sm:mb-24">
                        {[...Array(8)].map((_, i) => (
                            <div key={i} className="h-56 bg-slate-100 rounded-2xl animate-pulse" />
                        ))}
                    </div>
                ) : errorMessage ? (
                    <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl mb-24 p-6">
                        <p className="text-sm font-medium text-slate-700">Data komoditas belum dapat dimuat.</p>
                        <p className="text-xs text-slate-500 mt-1 mb-4">{errorMessage}</p>
                    </div>
                ) : filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 mb-16 sm:mb-24">
                        {filteredProducts.map((product) => (
                            <ProductCard key={product.id || product.slug} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl mb-24 p-6">
                        <p className="text-sm font-medium text-slate-700">Tidak ada komoditas yang cocok</p>
                        <p className="text-xs text-slate-500 mt-1 mb-4">Coba sesuaikan kata kunci atau filter pencarian.</p>
                        <button
                            onClick={handleReset}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs px-4 py-2 rounded-lg transition cursor-pointer"
                        >
                            Reset Filter
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

export default function KomoditasPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Memuat data komoditas...</div>}>
            <KomoditasContent />
        </Suspense>
    )
}
