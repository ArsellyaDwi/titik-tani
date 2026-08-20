/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        unoptimized: true
    },
    env: {
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://wcnqrsvkymzzhylvfgfx.supabase.co',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjbnFyc3ZreW16emh5bHZmZ2Z4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI5NDQzNjcsImV4cCI6MjA5ODUyMDM2N30.Ae55xUNnowcBS4FN1PZzgonBXxfoNPsaa_gK_np6nxs',
        NEXT_PUBLIC_CURRENCY_SYMBOL: 'Rp',
    }
};

export default nextConfig;

