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
    <search>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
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
          className="luxury-input !min-h-[40px] !w-52 !rounded-full !text-sm"
        />
        <select
          name="sort"
          value={sort}
          onChange={(e) => handleSortChange(e.target.value)}
          aria-label="Sort products"
          className="luxury-select !min-h-[40px] !w-auto !rounded-full !text-sm"
        >
          <option value="featured">Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Highest Rated</option>
        </select>
        <button type="submit" className="btn-luxury-dark !min-h-[40px] !px-4 !text-xs">
          Apply
        </button>
      </form>
    </search>
  );
}
