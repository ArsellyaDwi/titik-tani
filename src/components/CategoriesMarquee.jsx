'use client'

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const CategoriesMarquee = ({ commodities, categories: initialCategories }) => {
    const [categories, setCategories] = useState(() => {
        if (initialCategories && initialCategories.length > 0) return initialCategories;
        if (commodities && commodities.length > 0) {
            return Array.from(new Set(commodities.map(c => c.category).filter(Boolean)));
        }
        return [];
    });

    useEffect(() => {
        if (initialCategories && initialCategories.length > 0) {
            setCategories(initialCategories);
            return;
        }

        if (commodities && commodities.length > 0) {
            const uniqueCats = Array.from(
                new Set(commodities.map(item => item.category).filter(Boolean))
            );
            setCategories(uniqueCats);
            return;
        }

        // Fallback only if neither is passed from parent
        async function fetchCategories() {
            try {
                const { data, error } = await supabase
                    .from('commodities')
                    .select('category');
                
                if (error) {
                    console.error('CATEGORIES SUPABASE ERROR:', error);
                } else if (data && data.length > 0) {
                    const uniqueCats = Array.from(
                        new Set(data.map(item => item.category).filter(Boolean))
                    );
                    setCategories(uniqueCats);
                }
            } catch (err) {
                console.error("GAGAL FETCH CATEGORIES:", err);
            }
        }
        fetchCategories();
    }, [commodities, initialCategories]);

    if (categories.length === 0) {
        return null;
    }

    // Repeat items to fill marquee seamlessly
    const marqueeItems = [...categories, ...categories, ...categories, ...categories, ...categories, ...categories];

    return (
        <div className="overflow-hidden w-full relative max-w-7xl mx-auto select-none my-6 sm:my-10">
            <div className="absolute left-0 top-0 h-full w-12 sm:w-20 z-10 pointer-events-none bg-gradient-to-r from-white to-transparent" />
            <div className="flex min-w-[200%] animate-[marqueeScroll_16s_linear_infinite] sm:animate-[marqueeScroll_40s_linear_infinite] hover:[animation-play-state:paused] gap-2.5 sm:gap-3">
                {marqueeItems.map((cat, index) => (
                    <Link
                        href={`/komoditas?category=${encodeURIComponent(cat)}`}
                        prefetch={true}
                        key={index}
                        className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-slate-100/90 border border-slate-200/80 rounded-xl text-slate-600 text-xs sm:text-sm font-medium hover:bg-green-600 hover:text-white hover:border-green-600 transition-colors duration-200 whitespace-nowrap shrink-0 shadow-2xs"
                    >
                        {cat}
                    </Link>
                ))}
            </div>
            <div className="absolute right-0 top-0 h-full w-12 sm:w-20 md:w-32 z-10 pointer-events-none bg-gradient-to-l from-white to-transparent" />
        </div>
    );
};

export default CategoriesMarquee;



