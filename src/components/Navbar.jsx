'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'

const Navbar = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const pathname = usePathname()

    const navLinks = [
        { name: 'Beranda', href: '/' },
        { name: 'Komoditas', href: '/komoditas' },
        { name: 'Dashboard Analisis', href: '/dashboard' },
    ]

    // Close mobile menu on route change
    useEffect(() => {
        setMobileMenuOpen(false)
    }, [pathname])

    return (
        <nav className="sticky top-0 z-40 bg-white border-b border-slate-200 w-full">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                {/* Brand Logo */}
                <div className="flex items-center gap-4 sm:gap-6">
                    <Link href="/" className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                        <span className="bg-green-600 text-white size-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0">
                            TT
                        </span>
                        <span className="whitespace-nowrap">Titik<span className="text-green-600">Tani</span></span>
                    </Link>

                    {/* Desktop Navigation Links */}
                    <div className="hidden md:flex items-center gap-6 pl-6 border-l border-slate-200">
                        {navLinks.map((link) => {
                            const isActive = pathname === link.href || (link.href === '/dashboard' && pathname.startsWith('/dashboard'))
                            return (
                                <Link
                                    key={link.name}
                                    href={link.href}
                                    prefetch={true}
                                    className={`relative py-1 text-sm font-medium transition whitespace-nowrap ${
                                        isActive
                                            ? 'text-slate-900 font-semibold after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[2px] after:bg-green-600'
                                            : 'text-slate-600 hover:text-slate-900 after:absolute after:left-0 after:-bottom-1 after:h-[2px] after:w-0 after:bg-green-600 after:transition-all hover:after:w-full'
                                    }`}
                                >
                                    {link.name}
                                </Link>
                            )
                        })}
                    </div>
                </div>

                {/* Mobile Hamburger Button */}
                <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="md:hidden p-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                    aria-label="Toggle navigation menu"
                    aria-expanded={mobileMenuOpen}
                >
                    {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {/* Mobile Dropdown Menu */}
            {mobileMenuOpen && (
                <div className="md:hidden border-t border-slate-200 bg-white px-4 sm:px-6 py-3 space-y-1 shadow-md animate-in slide-in-from-top-2 duration-200">
                    {navLinks.map((link) => {
                        const isActive = pathname === link.href || (link.href === '/dashboard' && pathname.startsWith('/dashboard'))
                        return (
                            <Link
                                key={link.name}
                                href={link.href}
                                prefetch={true}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                                    isActive
                                        ? 'bg-green-50 text-green-700 font-semibold'
                                        : 'text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <span>{link.name}</span>
                                {isActive && <span className="size-1.5 rounded-full bg-green-600" />}
                            </Link>
                        )
                    })}
                </div>
            )}
        </nav>
    )
}

export default Navbar
