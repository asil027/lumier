'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export function ShopFilterBar({
  categorySlug,
  bestseller,
  newArrival,
  initialQuery,
  initialSort,
}: {
  categorySlug?: string;
  bestseller: boolean;
  newArrival: boolean;
  initialQuery: string;
  initialSort: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort || 'featured');

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setSort(initialSort || 'featured');
  }, [initialSort]);

  const navigateWithParams = (nextQuery: string, nextSort: string) => {
    const sp = new URLSearchParams();
    if (categorySlug) sp.set('category', categorySlug);
    if (bestseller) sp.set('bestseller', '1');
    if (newArrival) sp.set('newArrival', '1');
    if (nextQuery.trim()) sp.set('q', nextQuery.trim());
    if (nextSort && nextSort !== 'featured') sp.set('sort', nextSort);
    const qs = sp.toString();
    router.push(qs ? `/shop?${qs}` : '/shop');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithParams(query, sort);
  };

  const handleSortChange = (nextSort: string) => {
    setSort(nextSort);
    navigateWithParams(query, nextSort);
  };

  return (
    <search className="w-full lg:w-auto">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-2 min-[460px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
        <label htmlFor="shop-search" className="visually-hidden">
          Filter products by keyword
        </label>
        <input
          id="shop-search"
          type="search"
          name="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search shades or formulas..."
          className="luxury-input min-[460px]:col-span-2 !min-h-[42px] w-full !rounded-full !text-sm sm:w-52 md:w-56"
        />
        <select
          name="sort"
          value={sort}
          onChange={(e) => handleSortChange(e.target.value)}
          aria-label="Sort products"
          className="luxury-select !min-h-[42px] w-full !rounded-full !text-sm sm:w-auto"
        >
          <option value="featured">Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Highest Rated</option>
        </select>
        <button type="submit" className="btn-luxury-dark !min-h-[42px] w-full !px-5 !text-xs sm:w-auto">
          Apply
        </button>
      </form>
    </search>
  );
}
