'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  Clock,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { Category, HomepageContent, OpeningHour, StoreSettings } from '@/lib/types';
import { formatPKR, getStoreOpenStatus } from '@/lib/format';
import { useStore } from './StoreContext';

export function SiteHeader({
  settings,
  homepage,
  openingHours,
  categories,
}: {
  settings: StoreSettings;
  homepage: HomepageContent;
  openingHours: OpeningHour[];
  categories: Category[];
}) {
  const {
    cartItems,
    cartCount,
    cartSubtotal,
    wishlistIds,
    cartDrawerOpen,
    setCartDrawerOpen,
    searchOpen,
    setSearchOpen,
    updateCartQty,
    removeFromCart,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopMenuOpen, setShopMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const cartDialogRef = useRef<HTMLDialogElement>(null);
  const searchDialogRef = useRef<HTMLDialogElement>(null);

  const todayStatus = getStoreOpenStatus(openingHours);

  useEffect(() => {
    const dlg = cartDialogRef.current;
    if (!dlg) return;
    if (cartDrawerOpen && !dlg.open) dlg.showModal();
    else if (!cartDrawerOpen && dlg.open) dlg.close();
  }, [cartDrawerOpen]);

  useEffect(() => {
    const dlg = searchDialogRef.current;
    if (!dlg) return;
    if (searchOpen && !dlg.open) dlg.showModal();
    else if (!searchOpen && dlg.open) dlg.close();
  }, [searchOpen]);

  const freeThreshold = settings.free_shipping_threshold_pkr || 2500;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* A. Announcement Bar */}
      {homepage.announcement_enabled === 1 && (
        <div className="border-b border-[#EEDBDB] bg-[#FBF0F0] px-4 py-2 text-xs text-[#292020]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 text-center">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Truck className="h-3.5 w-3.5 text-[#965C59]" aria-hidden="true" />
              {homepage.announcement_text}
            </span>
            <span className="hidden text-[#C7A9A9] sm:inline" aria-hidden="true">
              |
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#5D4B4B]">
              <Clock className="h-3.5 w-3.5 text-[#965C59]" aria-hidden="true" />
              <span>
                Open Today ({todayStatus.todayName}):{' '}
                <strong>{todayStatus.scheduleLabel}</strong> (PKT)
              </span>
            </span>
          </div>
        </div>
      )}

      {/* B. Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#F1DFDF] bg-[#FFF9F5]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EEDBDB] bg-white text-[#292020] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 text-center sm:text-left">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.store_name}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <div className="flex flex-col leading-none">
                <span className="font-serif-luxury text-xl font-semibold tracking-[0.16em] text-[#292020] sm:text-2xl">
                  {settings.store_name.replace(/makeup/i, '').trim() || 'LUMIÈRE'}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#965C59]">
                  MAKEUP
                </span>
              </div>
            )}
          </Link>

          {/* Primary Desktop Navigation (No admin link ever shown publicly) */}
          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-5 text-[13px] font-medium text-[#292020] xl:gap-6">
              <li>
                <Link href="/" className="py-1.5 transition hover:text-[#965C59]">
                  Home
                </Link>
              </li>
              <li
                className="relative"
                onMouseEnter={() => setShopMenuOpen(true)}
                onMouseLeave={() => setShopMenuOpen(false)}
              >
                <div className="flex items-center gap-1">
                  <Link href="/shop" className="py-1.5 transition hover:text-[#965C59]">
                    Shop
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShopMenuOpen((v) => !v)}
                    aria-expanded={shopMenuOpen}
                    aria-label="Toggle Shop categories menu"
                    className="rounded p-0.5 hover:text-[#965C59]"
                  >
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                {shopMenuOpen && (
                  <div className="absolute left-0 top-full z-50 w-60 rounded-2xl border border-[#EEDBDB] bg-white p-2.5 shadow-xl">
                    <ul className="space-y-0.5">
                      <li>
                        <Link
                          href="/shop"
                          onClick={() => setShopMenuOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#965C59] hover:bg-[#FBF0F0]"
                        >
                          All Cosmetics
                        </Link>
                      </li>
                      {categories.map((cat) => (
                        <li key={cat.id}>
                          <Link
                            href={`/shop?category=${cat.slug}`}
                            onClick={() => setShopMenuOpen(false)}
                            className="flex items-center justify-between rounded-xl px-3 py-1.5 text-sm text-[#292020] hover:bg-[#FBF0F0]"
                          >
                            <span>{cat.name}</span>
                            <span className="text-xs text-[#8D7878]">{cat.product_count ?? ''}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
              <li>
                <Link href="/shop?bestseller=1" className="py-1.5 transition hover:text-[#965C59]">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link href="/shop?newArrival=1" className="py-1.5 transition hover:text-[#965C59]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/shop?category=face-makeup" className="py-1.5 transition hover:text-[#965C59]">
                  Face Makeup
                </Link>
              </li>
              <li>
                <Link href="/shop?category=eye-makeup" className="py-1.5 transition hover:text-[#965C59]">
                  Eye Makeup
                </Link>
              </li>
              <li>
                <Link href="/shop?category=lipsticks" className="py-1.5 transition hover:text-[#965C59]">
                  Lips
                </Link>
              </li>
              <li>
                <Link href="/about" className="py-1.5 transition hover:text-[#965C59]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/reviews" className="py-1.5 transition hover:text-[#965C59]">
                  Reviews
                </Link>
              </li>
              <li>
                <Link href="/contact" className="py-1.5 transition hover:text-[#965C59]">
                  Contact
                </Link>
              </li>
            </ul>
          </nav>

          {/* Right Icon Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#292020] transition hover:bg-[#F4D5D5]/50"
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlistIds.length} saved items)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#292020] transition hover:bg-[#F4D5D5]/50"
            >
              <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
              {wishlistIds.length > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B77B78] px-1 text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label="Customer account"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#292020] transition hover:bg-[#F4D5D5]/50"
            >
              <User className="h-[18px] w-[18px]" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Shopping bag with ${cartCount} items`}
              className="relative flex h-10 items-center gap-1.5 rounded-full border border-[#EEDBDB] bg-white px-3 text-sm font-semibold text-[#292020] shadow-xs transition hover:border-[#B77B78]"
            >
              <ShoppingBag className="h-4 w-4 text-[#965C59]" aria-hidden="true" />
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#292020] px-1.5 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile Navigation"
            className="border-t border-[#F1DFDF] bg-white px-4 py-4 lg:hidden"
          >
            <ul className="grid gap-1 text-sm font-medium">
              {[
                { label: 'Home', href: '/' },
                { label: 'Shop All', href: '/shop' },
                { label: 'Best Sellers', href: '/shop?bestseller=1' },
                { label: 'New Arrivals', href: '/shop?newArrival=1' },
                { label: 'Face Makeup', href: '/shop?category=face-makeup' },
                { label: 'Eye Makeup', href: '/shop?category=eye-makeup' },
                { label: 'Lips', href: '/shop?category=lipsticks' },
                { label: 'About Us', href: '/about' },
                { label: 'Contact & Store Hours', href: '/contact' },
                { label: 'Write a Review', href: '/reviews' },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-[#292020] hover:bg-[#FBF0F0]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {/* Search Native Modal Dialog */}
      <dialog
        ref={searchDialogRef}
        aria-labelledby="search-dialog-title"
        closedby="any"
        onClose={() => setSearchOpen(false)}
        className="w-full max-w-xl"
      >
        <div className="p-6">
          <div className="flex items-center justify-between gap-4 border-b border-[#F1DFDF] pb-4">
            <h1 id="search-dialog-title" className="font-serif-luxury text-2xl font-semibold">
              Search Lumière Cosmetics
            </h1>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FBF0F0]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <search>
            <form
              action="/shop"
              method="GET"
              onSubmit={() => setSearchOpen(false)}
              className="mt-4 flex flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="header-search-input" className="visually-hidden">
                Search makeup products
              </label>
              <input
                id="header-search-input"
                type="search"
                name="q"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search foundation, velvet lipstick, brushes..."
                className="luxury-input flex-1"
              />
              <button type="submit" className="btn-luxury-dark whitespace-nowrap">
                Search
              </button>
            </form>
          </search>
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8D7878]">
              Popular Categories
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="rounded-full border border-[#EEDBDB] bg-[#FFF9F5] px-3.5 py-1.5 text-xs font-medium text-[#292020] hover:border-[#B77B78] hover:bg-[#FBF0F0]"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </dialog>

      {/* Shopping Bag Modal Dialog */}
      <dialog
        ref={cartDialogRef}
        aria-labelledby="bag-dialog-title"
        closedby="any"
        onClose={() => setCartDrawerOpen(false)}
        className="w-full max-w-lg"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-[#F1DFDF] px-6 py-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
              <h1 id="bag-dialog-title" className="font-serif-luxury text-2xl font-semibold">
                Your Beauty Bag ({cartCount})
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setCartDrawerOpen(false)}
              aria-label="Close shopping bag"
              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FBF0F0]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="border-b border-[#F5E7E7] bg-[#FBF0F0] px-6 py-2.5 text-xs text-[#292020]">
            {remainingForFree === 0 ? (
              <p className="flex items-center gap-1.5 font-medium text-[#7C4744]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                You unlocked complimentary Free Shipping across Pakistan!
              </p>
            ) : (
              <p>
                Add{' '}
                <strong>{formatPKR(remainingForFree, settings.currency_symbol)}</strong> more for
                Free Shipping!
              </p>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {cartItems.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-serif-luxury text-xl text-[#292020]">Your bag is empty</p>
                <p className="mt-1 text-sm text-[#6B5757]">
                  Explore our silky foundations, velvet lipsticks, and rose-gold brushes.
                </p>
                <Link
                  href="/shop"
                  onClick={() => setCartDrawerOpen(false)}
                  className="btn-luxury-rose mt-5"
                >
                  Explore Cosmetics
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[#F5E7E7]">
                {cartItems.map((item) => (
                  <li key={item.id} className="flex gap-3.5 py-3.5">
                    <img
                      src={item.image_url}
                      alt={item.product_name}
                      className="h-20 w-20 shrink-0 rounded-xl border border-[#F1DFDF] bg-[#FBF0F0] object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/product/${item.product_slug}`}
                            onClick={() => setCartDrawerOpen(false)}
                            className="font-serif-luxury text-base font-semibold text-[#292020] hover:text-[#965C59]"
                          >
                            {item.product_name}
                          </Link>
                          {item.shade_name && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6B5757]">
                              {item.hex_color && (
                                <span
                                  className="inline-block h-3 w-3 rounded-full border border-black/15"
                                  style={{ backgroundColor: item.hex_color }}
                                />
                              )}
                              {item.shade_name}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.product_name}`}
                          className="rounded p-1 text-[#8D7878] hover:bg-[#FBF0F0] hover:text-[#B42318]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[#EEDBDB] bg-[#FFF9F5]">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.product_name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F4D5D5]/50"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.product_name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F4D5D5]/50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#292020]">
                          {formatPKR(item.unit_price_pkr * item.quantity, settings.currency_symbol)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {cartItems.length > 0 && (
            <div className="border-t border-[#F1DFDF] bg-[#FFF9F5] px-6 py-4">
              <div className="flex items-center justify-between text-base font-semibold">
                <span>Subtotal</span>
                <span>{formatPKR(cartSubtotal, settings.currency_symbol)}</span>
              </div>
              <p className="mt-1 text-xs text-[#6B5757]">
                Shipping and Cash on Delivery / Online payment options calculated at checkout.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link
                  href="/cart"
                  onClick={() => setCartDrawerOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#292020] px-4 text-sm font-semibold text-[#292020] hover:bg-[#FBF0F0]"
                >
                  View Bag
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => setCartDrawerOpen(false)}
                  className="btn-luxury-dark text-center"
                >
                  Checkout
                </Link>
              </div>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
