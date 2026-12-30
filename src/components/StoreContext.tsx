'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CartItem, Product } from '@/lib/types';
import { subscribeCatalogChanged } from '@/lib/live-sync';

interface StoreContextValue {
  cartItems: CartItem[];
  wishlistIds: number[];
  wishlistProducts: Product[];
  cartCount: number;
  cartSubtotal: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: number, variantId?: number | null, quantity?: number) => Promise<boolean>;
  updateCartQty: (itemId: number, quantity: number) => Promise<void>;
  removeFromCart: (itemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items || []);
      }
    } catch {
      // ignore initial offline error
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch('/api/wishlist', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setWishlistProducts(data.items || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
    return subscribeCatalogChanged(() => {
      refreshCart();
      refreshWishlist();
    }, 0);
  }, [refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (productId: number, variantId: number | null = null, quantity = 1) => {
      try {
        const res = await fetch('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId, variantId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Could not add item to bag.');
          return false;
        }
        setCartItems(data.items || []);
        setCartDrawerOpen(true);
        showToast('Added to your Lumière shopping bag.');
        return true;
      } catch {
        showToast('Network error adding item.');
        return false;
      }
    },
    [showToast]
  );

  const updateCartQty = useCallback(async (itemId: number, quantity: number) => {
    const res = await fetch('/api/cart', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, quantity }),
    });
    if (res.ok) {
      const data = await res.json();
      setCartItems(data.items || []);
    }
  }, []);

  const removeFromCart = useCallback(
    async (itemId: number) => {
      const res = await fetch(`/api/cart?itemId=${itemId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items || []);
        showToast('Item removed from bag.');
      }
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        const data = await res.json();
        setWishlistProducts(data.items || []);
        showToast(data.saved ? 'Saved to your wishlist.' : 'Removed from wishlist.');
        return Boolean(data.saved);
      }
      return false;
    },
    [showToast]
  );

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cartItems.reduce((sum, i) => sum + i.unit_price_pkr * i.quantity, 0);
  const wishlistIds = wishlistProducts.map((p) => p.id);

  return (
    <StoreContext.Provider
      value={{
        cartItems,
        wishlistIds,
        wishlistProducts,
        cartCount,
        cartSubtotal,
        cartDrawerOpen,
        setCartDrawerOpen,
        searchOpen,
        setSearchOpen,
        toastMessage,
        showToast,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartQty,
        removeFromCart,
        toggleWishlist,
      }}
    >
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full border border-[#E9B7B8] bg-[#292020] px-5 py-3 text-sm font-medium text-[#FFF9F5] shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
