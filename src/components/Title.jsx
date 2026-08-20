import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

const Title = ({ title, description, href, visibleButton = true }) => {
    return (
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200/80'>
            <div>
                <h2 className='text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight'>
                    {title}
                </h2>
                {description && (
                    <p className='text-slate-500 text-xs sm:text-sm mt-1.5 max-w-xl font-normal leading-relaxed'>
                        {description}
                    </p>
                )}
            </div>
            {visibleButton && href && (
                <Link
                    href={href}
                    prefetch={true}
                    className='group inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-green-700 hover:text-green-800 transition shrink-0'
                >
                    <span>Lihat Semua</span>
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform duration-200" />
                </Link>
            )}
        </div>
    )
}

export default Title
