// Storefront state: cart, wishlist, promo code and mock orders.
// Persisted under its own localStorage key so the admin demo data stays untouched.

import { productById, promoCodes } from './data.js';

const KEY = 'rosta-shop-v1';
export const FREE_SHIPPING = 1500000;
export const STANDARD_SHIPPING = 49000;

const emptyState = () => ({ cart: [], wishlist: [], promo: null, orders: [] });

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw?.v === 1 && raw.state && Array.isArray(raw.state.cart)) {
      return { ...emptyState(), ...raw.state };
    }
  } catch {
    /* corrupted data falls back to an empty shop */
  }
  return emptyState();
}

let state = load();
const listeners = new Set();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, state }));
  } catch {
    /* private mode / quota: keep working in memory */
  }
  listeners.forEach((fn) => fn(state));
}

export const itemKey = (id, variant = '') => `${id}||${variant}`;

/* ───────── Selectors ───────── */

export function cartLines(s = state) {
  return s.cart
    .map((item) => {
      const product = productById(item.id);
      if (!product) return null;
      return { ...item, product, lineTotal: product.price * item.qty };
    })
    .filter(Boolean);
}

export const cartCount = (s = state) => s.cart.reduce((n, i) => n + i.qty, 0);
export const cartSubtotal = (s = state) => s.cart.reduce((n, i) => n + (productById(i.id)?.price ?? 0) * i.qty, 0);
export const cartSavings = (s = state) =>
  s.cart.reduce((n, i) => {
    const p = productById(i.id);
    return n + (p?.oldPrice ? (p.oldPrice - p.price) * i.qty : 0);
  }, 0);

export function findPromo(code) {
  return promoCodes.find((p) => p.code.toLowerCase() === String(code ?? '').trim().toLowerCase()) ?? null;
}

/** «۸۰۰ هزار تومان» / «۱ میلیون تومان» — natural wording for minimum-spend hints. */
export function minSpendLabel(promo) {
  const min = promo?.min ?? 0;
  if (min >= 1000000) {
    const m = min / 1000000;
    const n = Number.isInteger(m) ? m.toLocaleString('fa-IR') : m.toLocaleString('fa-IR', { maximumFractionDigits: 1 });
    return `${n} میلیون تومان`;
  }
  return `${(min / 1000).toLocaleString('fa-IR')} هزار تومان`;
}

export function promoDiscount(s = state) {
  const promo = s.promo ? findPromo(s.promo.code) : null;
  if (!promo) return 0;
  const sub = cartSubtotal(s);
  if (sub < promo.min) return 0;
  if (promo.type === 'percent') return Math.min(promo.max, Math.round((sub * promo.value) / 100));
  return Math.min(promo.max, promo.value);
}

export function promoHint(s = state) {
  if (!s.promo) return '';
  const promo = findPromo(s.promo.code);
  if (!promo) return '';
  const sub = cartSubtotal(s);
  if (sub < promo.min) {
    return `این کد برای خرید بالای ${minSpendLabel(promo)} فعال می‌شود.`;
  }
  return promo.label;
}

/* ───────── Mutations ───────── */

export const shop = {
  get state() {
    return state;
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  addToCart(id, { variant = '', qty = 1 } = {}) {
    const key = itemKey(id, variant);
    const existing = state.cart.find((i) => i.key === key);
    if (existing) existing.qty = Math.min(20, existing.qty + qty);
    else state.cart.push({ key, id, variant, qty: Math.min(20, Math.max(1, qty)) });
    save();
  },

  setQty(key, qty) {
    const item = state.cart.find((i) => i.key === key);
    if (!item) return;
    const next = Math.max(0, Math.min(20, Math.round(qty) || 0));
    if (next === 0) state.cart = state.cart.filter((i) => i.key !== key);
    else item.qty = next;
    save();
  },

  removeItem(key) {
    state.cart = state.cart.filter((i) => i.key !== key);
    save();
  },

  clearCart() {
    state.cart = [];
    state.promo = null;
    save();
  },

  toggleWishlist(id) {
    const has = state.wishlist.includes(id);
    state.wishlist = has ? state.wishlist.filter((x) => x !== id) : [id, ...state.wishlist];
    save();
    return !has;
  },

  applyPromo(code) {
    const promo = findPromo(code);
    if (!promo) return { ok: false, message: 'کد تخفیف معتبر نیست.' };
    if (cartSubtotal() < promo.min) {
      return {
        ok: false,
        message: `این کد برای خرید بالای ${minSpendLabel(promo)} است.`,
      };
    }
    state.promo = { code: promo.code };
    save();
    return { ok: true, message: `کد «${promo.code}» اعمال شد؛ ${promo.label}.` };
  },

  removePromo() {
    state.promo = null;
    save();
  },

  placeOrder(order) {
    state.orders = [order, ...state.orders].slice(0, 20);
    state.cart = [];
    state.promo = null;
    save();
  },
};

export const orderNumber = (seq) => `AV-۱۴۰۵-${String(seq).padStart(4, '0').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])}`;
