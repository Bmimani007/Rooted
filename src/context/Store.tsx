import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartLine, User } from '../types';
import { read, write, subscribe } from '../services/storage';
import { getProduct, effectivePrice, users, ADMIN } from '../services/productService';
import { track } from '../services/analytics';

interface Toast { id: number; text: string; action?: { label: string; to: string } }
interface StoreValue {
  cart: CartLine[]; cartCount: number; subtotal: number;
  addToCart: (productId: string, o?: { variantId?: string; qty?: number; mode?: 'buy' | 'trial'; silent?: boolean }) => void;
  setQty: (key: string, qty: number) => void; removeLine: (key: string) => void; clearCart: () => void;
  coupon: string; setCoupon: (c: string) => void;
  wishlist: string[]; toggleWish: (id: string) => void;
  user: User | null; login: (email: string, password: string) => string | null; signup: (name: string, email: string) => void; logout: () => void;
  miniCart: boolean; setMiniCart: (b: boolean) => void; careOpen: boolean; setCareOpen: (b: boolean) => void;
  quickView: string | null; setQuickView: (id: string | null) => void;
  toasts: Toast[]; toast: (text: string, action?: Toast['action']) => void;
  version: number;
}
const Ctx = createContext<StoreValue>(null as unknown as StoreValue);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  useEffect(() => subscribe(() => setVersion((v) => v + 1)), []);
  const cart = read<CartLine[]>('cart', []);
  const wishlist = read<string[]>('wishlist', []);
  const user = read<User | null>('user', null);
  const coupon = read<string>('coupon', '');
  const [miniCart, setMiniCart] = useState(false);
  const [careOpen, setCareOpen] = useState(false);
  const [quickView, setQuickView] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((text: string, action?: Toast['action']) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const addToCart: StoreValue['addToCart'] = (productId, o = {}) => {
    const p = getProduct(productId); if (!p) return;
    const mode = o.mode ?? 'buy'; const variantId = o.variantId ?? (p.variants[0]?.id);
    const key = `${productId}:${variantId ?? '-'}:${mode}`;
    const cur = read<CartLine[]>('cart', []);
    const ex = cur.find((l) => l.key === key);
    const next = ex ? cur.map((l) => (l.key === key ? { ...l, qty: mode === 'trial' ? 1 : Math.min(20, l.qty + (o.qty ?? 1)) } : l)) : [...cur, { key, productId, variantId, qty: mode === 'trial' ? 1 : o.qty ?? 1, mode }];
    write('cart', next);
    track('add_to_cart', { product_id: productId, name: p.name, value: effectivePrice(p, variantId), mode });
    if (!o.silent) { setMiniCart(true); }
  };
  const value: StoreValue = {
    cart, wishlist, user, coupon, miniCart, setMiniCart, careOpen, setCareOpen, quickView, setQuickView, toasts, toast, version,
    cartCount: cart.reduce((t, l) => t + l.qty, 0),
    subtotal: cart.reduce((t, l) => { const p = getProduct(l.productId); return p ? t + (l.mode === 'trial' ? p.plant?.trialDeposit ?? 0 : effectivePrice(p, l.variantId)) * l.qty : t; }, 0),
    addToCart,
    setQty: (key, qty) => write('cart', read<CartLine[]>('cart', []).map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l))),
    removeLine: (key) => write('cart', read<CartLine[]>('cart', []).filter((l) => l.key !== key)),
    clearCart: () => { write('cart', []); write('coupon', ''); },
    setCoupon: (c) => write('coupon', c),
    toggleWish: (id) => {
      const w = read<string[]>('wishlist', []);
      const on = w.includes(id);
      write('wishlist', on ? w.filter((x) => x !== id) : [...w, id]);
      toast(on ? 'Removed from your wishlist' : 'Saved to your wishlist', on ? undefined : { label: 'View', to: '/account/wishlist' });
    },
    login: (email, password) => {
      const e = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(e)) return 'Please enter a valid email address.';
      if (e === ADMIN.email) { if (password !== ADMIN.password) return 'Wrong password for the admin account.'; write('user', { email: e, name: 'Store Admin', isAdmin: true, createdAt: new Date().toISOString() }); return null; }
      if (password.length < 4) return 'Password must be at least 4 characters (any password works in this demo).';
      const u = users.get(e);
      write('user', u ?? { email: e, name: e.split('@')[0].replace(/\W/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()), createdAt: new Date().toISOString() });
      if (!u) users.add({ id: e, email: e, name: e.split('@')[0], createdAt: new Date().toISOString() });
      return null;
    },
    signup: (name, email) => {
      const e = email.trim().toLowerCase(); const u = { id: e, email: e, name, createdAt: new Date().toISOString() };
      if (!users.get(e)) users.add(u);
      write('user', u);
    },
    logout: () => write('user', null),
  };
  return <Ctx.Provider value={useMemo(() => value, [version, miniCart, careOpen, quickView, toasts])}>{children}</Ctx.Provider>;
}
