'use client';

import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '@/lib/types';
import { ProductCard } from './ProductCard';

export function BestsellersCarousel({
  products,
  currencySymbol = 'Rs.',
  title,
  subtitle,
}: {
  products: Product[];
  currencySymbol?: string;
  title: string;
  subtitle: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="text-center">
        <h2 className="section-divider-heading font-serif-luxury text-2xl font-semibold uppercase tracking-[0.14em] text-[#292020] sm:text-3xl sm:tracking-[0.18em]">
          {title}
        </h2>
        {subtitle && (
          <p className="mx-auto mt-2 max-w-xl text-xs text-[#6B5757] sm:mt-2.5 sm:text-sm">{subtitle}</p>
        )}
      </div>

      <div className="relative mt-6 sm:mt-8">
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 z-10 hidden items-center justify-between md:flex lg:-left-3 lg:-right-3">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous bestseller products"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#EEDBDB] bg-white/95 text-[#292020] shadow-md transition hover:border-[#B77B78] hover:bg-[#FBF0F0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next bestseller products"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#EEDBDB] bg-white/95 text-[#292020] shadow-md transition hover:border-[#B77B78] hover:bg-[#FBF0F0]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="Bestsellers list"
          className="carousel-track pb-2"
        >
          {products.map((product, idx) => (
            <div
              key={product.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${products.length}`}
              className="w-[74%] shrink-0 snap-start min-[460px]:w-[56%] sm:w-[46%] md:w-[31%] lg:w-[23.5%]"
            >
              <ProductCard product={product} currencySymbol={currencySymbol} compact />
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-center gap-3 md:hidden">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll to previous bestsellers"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EEDBDB] bg-white text-[#292020] shadow-xs hover:bg-[#FBF0F0]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-medium text-[#6B5757]">Swipe or tap arrows</span>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll to next bestsellers"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EEDBDB] bg-white text-[#292020] shadow-xs hover:bg-[#FBF0F0]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
