import { useState, useEffect, useCallback } from 'react';
import { CartItem, OrderRecord } from '../types/bookstore';

const CART_STORAGE_KEY = 'kopkar_alfalah_cart_v1';
const ORDERS_STORAGE_KEY = 'kopkar_alfalah_orders_v1';
const PROMO_STORAGE_KEY = 'kopkar_alfalah_promo_v1';

export function useBookstoreStorage() {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });

  const [promoCode, setPromoCode] = useState<string | null>(() => {
    try {
      return localStorage.getItem(PROMO_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      if (promoCode) {
        localStorage.setItem(PROMO_STORAGE_KEY, promoCode);
      } else {
        localStorage.removeItem(PROMO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [promoCode]);

  const addToCart = useCallback((bookId: string, quantity = 1, maxStock = 99) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.bookId === bookId);
      if (existing) {
        return prev.map((item) =>
          item.bookId === bookId
            ? { ...item, quantity: Math.min(item.quantity + quantity, maxStock) }
            : item
        );
      }
      return [...prev, { bookId, quantity: Math.min(quantity, maxStock) }];
    });
  }, []);

  const updateQuantity = useCallback((bookId: string, quantity: number, maxStock = 99) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.bookId !== bookId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.bookId === bookId ? { ...item, quantity: Math.min(quantity, maxStock) } : item
      )
    );
  }, []);

  const removeFromCart = useCallback((bookId: string) => {
    setCart((prev) => prev.filter((item) => item.bookId !== bookId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode(null);
  }, []);

  const addOrder = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
  }, []);

  return {
    cart,
    orders,
    promoCode,
    setPromoCode,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    addOrder,
  };
}
