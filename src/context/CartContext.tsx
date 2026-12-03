import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product } from '@/types';

const CART_STORAGE_KEY = 'xevie-cart-v1';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  hasPreorder: boolean;
  hasSale: boolean;
  addItem: (product: Product, selectedOptions: Record<string, string>, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeCartKey(productId: number, selectedOptions: Record<string, string>): string {
  const sorted = Object.keys(selectedOptions)
    .sort()
    .map((k) => `${k}:${selectedOptions[k]}`)
    .join('|');
  return `${productId}::${sorted}`;
}

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage error
    }
  }, [items]);

  const addItem = useCallback(
    (product: Product, selectedOptions: Record<string, string>, quantity = 1) => {
      if (product.zone === 'giveaway') return;
      const key = makeCartKey(product.id, selectedOptions);
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          const maxQty = product.zone === 'sale' && product.stock !== null ? product.stock : 99;
          const nextQty = Math.min(maxQty, existing.quantity + quantity);
          return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            zone: product.zone,
            price: product.price,
            image: product.images[0] || '',
            selectedOptions,
            quantity: Math.max(1, quantity),
            isDemo: product.is_demo,
          },
        ];
      });
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(99, quantity) } : i)));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const hasPreorder = items.some((i) => i.zone === 'preorder');
    const hasSale = items.some((i) => i.zone === 'sale');
    return {
      items,
      totalItems,
      subtotal,
      hasPreorder,
      hasSale,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
