import './globals.css'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import Banner from '@/components/Banner'
import Providers from './providers'
import { Poppins } from 'next/font/google'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
})

export const metadata = {
  title: 'Titik Tani - Platform Analisis & Rekomendasi Waktu Jual Panen',
  description:
    'Platform Analisis & Rekomendasi Waktu Terbaik Menjual Panen Komoditas Pertanian Indonesia',
}

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body
        className={`${poppins.className} antialiased text-slate-800 bg-white min-h-screen flex flex-col`}
      >
        <Providers>
          <Banner />
          <Navbar />
          <main className="flex-1 flex flex-col">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}