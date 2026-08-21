'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    LayoutDashboard,
    LineChart,
    BarChart3,
    Star,
    CloudSun,
    Menu,
    X
} from 'lucide-react'

export default function DashboardSidebar() {
    const pathname = usePathname()
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)

    const sidebarLinks = [
        {
            name: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard
        },
        {
            name: 'Histori Harga',
            href: '/dashboard/histori-harga',
            icon: LineChart
        },
        {
            name: 'Perbandingan',
            href: '/dashboard/perbandingan',
            icon: BarChart3
        },
        {
            name: 'Prediksi AI',
            href: '/dashboard/prediksi-ai',
            icon: Star
        },
        {
            name: 'Prediksi Cuaca',
            href: '/dashboard/prediksi-cuaca',
            icon: CloudSun
        }
    ]

    useEffect(() => {
        setMobileDrawerOpen(false)
    }, [pathname])

    const currentActive = sidebarLinks.find(link =>
        link.href === '/dashboard' ? pathname === '/dashboard' : pathname === link.href
    ) || sidebarLinks[0]

    const ActiveIcon = currentActive.icon

    return (
        <>
            {/* Mobile & Tablet Header Navigation Dropdown (< 1024px) */}
            <div className="lg:hidden w-full bg-white border-b border-slate-200 py-2.5 mb-4">
                <div className="flex items-center justify-between gap-3">
                    <button
                        onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
                        className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition cursor-pointer"
                        aria-label="Toggle dashboard menu"
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <ActiveIcon size={16} className="text-green-600 shrink-0" />
                            <span className="text-xs font-semibold text-slate-800 truncate">
                                {currentActive.name}
                            </span>
                        </div>
                        <div className="flex items-center gap-1 text-slate-500 shrink-0 text-xs">
                            <span>Menu Analisis</span>
                            {mobileDrawerOpen ? <X size={16} /> : <Menu size={16} />}
                        </div>
                    </button>
                </div>

                {/* Mobile Drawer Dropdown Items */}
                {mobileDrawerOpen && (
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                        {sidebarLinks.map((link) => {
                            const Icon = link.icon
                            const isActive = link.href === '/dashboard'
                                ? pathname === '/dashboard'
                                : pathname === link.href

                            return (
                                <Link
                                    key={link.name}
                                    href={link.href}
                                    prefetch={true}
                                    onClick={() => setMobileDrawerOpen(false)}
                                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition ${isActive
                                            ? 'bg-green-50 text-green-700 font-semibold'
                                            : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Icon size={16} className={isActive ? 'text-green-600' : 'text-slate-400'} />
                                        <span>{link.name}</span>
                                    </div>
                                    {isActive && <span className="size-1.5 rounded-full bg-green-600" />}
                                </Link>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Desktop Sidebar (>= 1024px lg:flex) */}
            <aside className="hidden lg:flex w-60 shrink-0 border-r border-slate-200 bg-white pr-6 self-stretch min-h-full flex-col">
                {/* Identity / Brand */}
                <div className="flex items-center gap-3 py-5 border-b border-slate-100">
                    <div className="bg-green-600 text-white size-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0">
                        TT
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-slate-800">
                            TitikTani
                        </p>
                        <p className="text-xs text-slate-400">
                            Analisis Pasar
                        </p>
                    </div>
                </div>

                {/* Nav Menu */}
                <div className="flex flex-col gap-1 py-4">
                    {sidebarLinks.map((link) => {
                        const Icon = link.icon
                        const isActive =
                            link.href === '/dashboard'
                                ? pathname === '/dashboard'
                                : pathname === link.href

                        return (
                            <Link
                                key={link.name}
                                href={link.href}
                                prefetch={true}
                                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition ${isActive
                                        ? 'bg-slate-100 text-slate-800 font-medium'
                                        : 'text-slate-500 hover:bg-slate-50'
                                    }`}
                            >
                                <Icon size={16} className={isActive ? 'text-green-600' : 'text-slate-400'} />
                                <span>{link.name}</span>
                                {isActive && (
                                    <span className="absolute bg-green-500 right-0 top-1.5 bottom-1.5 w-1.5 rounded-l" />
                                )}
                            </Link>
                        )
                    })}
                </div>
            </aside>
        </>
    )
}
