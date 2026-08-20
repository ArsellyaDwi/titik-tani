import DashboardSidebar from '@/components/dashboard/DashboardSidebar'

export default function DashboardLayout({ children }) {
    return (
        <div className="w-full flex-1 flex flex-col bg-white min-w-0">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full flex-1 flex flex-col lg:flex-row items-stretch">
                <DashboardSidebar />

                <div className="flex-1 min-w-0 w-full px-0 lg:pl-8 lg:pr-2 py-4 lg:py-7 bg-white">
                    {children}
                </div>
            </div>
        </div>
    )
}
