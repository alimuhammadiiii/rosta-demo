// Derived domain rules shared by every page: stock and expiry status, inventory value,
// sales velocity, customer groups and the recent-activity feed.

import { num, sum } from './format.js';
import { addDays, daysFromToday, startOfDay } from './jalali.js';

/* ───────── Stock ───────── */

export function stockStatus(product) {
  if (product.stock <= 0) return { key: 'out', label: 'ناموجود', tone: 'danger', dot: 'bg-danger-500' };
  if (product.stock <= product.minStock) return { key: 'low', label: 'کم‌موجودی', tone: 'warning', dot: 'bg-warning-500' };
  return { key: 'ok', label: `${num(product.stock)} موجود`, tone: 'success', dot: 'bg-success-500' };
}

export const isLowStock = (p) => p.stock > 0 && p.stock <= p.minStock;
export const isOutOfStock = (p) => p.stock <= 0;
export const lowStockProducts = (products) => products.filter((p) => p.stock <= p.minStock);

/* ───────── Expiry ───────── */

export function expiryStatus(product, warnDays = 90, now = new Date()) {
  if (!product.expiry) return { key: 'none', daysLeft: null, label: 'بدون تاریخ انقضا', tone: 'neutral' };
  const daysLeft = daysFromToday(new Date(product.expiry), now);
  if (daysLeft < 0) return { key: 'expired', daysLeft, label: 'منقضی‌شده', tone: 'danger' };
  if (daysLeft <= 30) return { key: 'soon', daysLeft, label: `${num(daysLeft)} روز تا انقضا`, tone: 'danger' };
  if (daysLeft <= warnDays) return { key: 'warn', daysLeft, label: `${num(daysLeft)} روز تا انقضا`, tone: 'warning' };
  return { key: 'ok', daysLeft, label: `${num(daysLeft)} روز تا انقضا`, tone: 'neutral' };
}

export const isExpired = (p, now = new Date()) => p.expiry && daysFromToday(new Date(p.expiry), now) < 0;
export const isNearExpiry = (p, warnDays = 90, now = new Date()) => {
  if (!p.expiry) return false;
  const d = daysFromToday(new Date(p.expiry), now);
  return d >= 0 && d <= warnDays;
};

export const nearExpiryProducts = (products, warnDays = 90, now = new Date()) =>
  products.filter((p) => isNearExpiry(p, warnDays, now)).sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

export const expiredProducts = (products, now = new Date()) =>
  products.filter((p) => isExpired(p, now)).sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

/* ───────── Money ───────── */

export const inventoryValue = (products) => sum(products, (p) => p.stock * p.purchasePrice);
export const retailValue = (products) => sum(products, (p) => p.stock * p.salePrice);
export const productMargin = (p) => p.salePrice - p.purchasePrice;
export const marginPercent = (p) => (p.salePrice ? ((p.salePrice - p.purchasePrice) / p.salePrice) * 100 : 0);

/** Overall stock health 0–100 for a product (used by reorder suggestions). */
export const stockHealth = (p) => (p.minStock ? Math.min(100, (p.stock / (p.minStock * 2.5)) * 100) : 100);

/* ───────── Sales ───────── */

export const saleProfit = (sale) => sale.items.reduce((a, it) => a + (it.price - (it.cost ?? 0)) * it.qty, 0) - (sale.discount ?? 0);

export const salesOnDay = (sales, day) => {
  const t0 = startOfDay(day).getTime();
  const t1 = addDays(startOfDay(day), 1).getTime();
  return sales.filter((s) => {
    const t = new Date(s.date).getTime();
    return t >= t0 && t < t1;
  });
};

export const salesInRange = (sales, from, to) => {
  const t0 = startOfDay(from).getTime();
  const t1 = addDays(startOfDay(to), 1).getTime();
  return sales.filter((s) => {
    const t = new Date(s.date).getTime();
    return t >= t0 && t < t1;
  });
};

/** Units sold per product id in a list of sales. */
export function unitsSoldByProduct(sales) {
  const map = new Map();
  sales.forEach((s) => s.items.forEach((it) => map.set(it.productId, (map.get(it.productId) ?? 0) + it.qty)));
  return map;
}

/** Average units sold per day for a product over the last `days` days. */
export function dailyVelocity(productId, sales, days = 30, now = new Date()) {
  const recent = salesInRange(sales, addDays(startOfDay(now), -(days - 1)), now);
  const sold = recent.reduce((a, s) => a + s.items.filter((it) => it.productId === productId).reduce((x, it) => x + it.qty, 0), 0);
  return sold / days;
}

/** Reorder suggestion: enough stock to cover ~4 weeks, never below 2× min stock. */
export function reorderSuggestion(p, sales, now = new Date()) {
  const velocity = dailyVelocity(p.id, sales, 30, now);
  const target = Math.max(p.minStock * 2, Math.ceil(velocity * 28));
  const qty = Math.max(0, target - p.stock);
  return { qty, velocity, target };
}

/* ───────── Customers ───────── */

export const CUSTOMER_GROUPS = [
  { id: 'loyal', label: 'مشتریان وفادار', description: 'خرید بالای ۶۰ میلیون تومان یا بیش از ۴۰ فاکتور', tone: 'plum' },
  { id: 'regular', label: 'مشتریان عادی', description: 'خریدکنندگان فعال معمولی', tone: 'neutral' },
  { id: 'new', label: 'مشتریان جدید', description: 'عضویت در ۴۵ روز گذشته', tone: 'info' },
  { id: 'inactive', label: 'مشتریان غیرفعال', description: 'بدون خرید در ۴۵ روز گذشته', tone: 'warning' },
];

export const customerGroupLabel = (id) => CUSTOMER_GROUPS.find((g) => g.id === id)?.label ?? 'مشتری';
export const customerGroupTone = (id) => CUSTOMER_GROUPS.find((g) => g.id === id)?.tone ?? 'neutral';

/* ───────── Activity feed ───────── */

export function recentActivity(state, limit = 8) {
  const items = [];
  state.sales.slice(-40).forEach((s) =>
    items.push({
      date: s.date,
      type: 'sale',
      text: `فاکتور ${num(s.no)} ثبت شد`,
      detail: `${s.items.reduce((a, it) => a + it.qty, 0)} قلم کالا`,
      href: '#/sales',
      tone: 'success',
    })
  );
  state.purchases.forEach((p) =>
    items.push({
      date: p.status === 'received' ? p.date : p.date,
      type: 'purchase',
      text: p.status === 'received' ? `سفارش خرید ${p.no} دریافت شد` : `سفارش خرید ${p.no} ثبت شد`,
      detail: state.suppliers.find((s) => s.id === p.supplierId)?.name ?? '',
      href: '#/purchases',
      tone: 'info',
    })
  );
  state.stockHistory
    .filter((h) => h.type === 'adjust')
    .forEach((h) =>
      items.push({
        date: h.date,
        type: 'adjust',
        text: `تعدیل موجودی: ${state.products.find((p) => p.id === h.productId)?.nameFa ?? ''}`,
        detail: h.note ?? '',
        href: '#/inventory',
        tone: 'warning',
      })
    );
  state.sms.history.slice(0, 5).forEach((m) =>
    items.push({ date: m.date, type: 'sms', text: `ارسال پیامک به ${num(m.recipients)} مخاطب`, detail: m.audience, href: '#/sms', tone: 'blush' })
  );
  return items.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit);
}

/* ───────── Alerts ───────── */

export function alerts(state, now = new Date()) {
  const warnDays = state.settings.expiryWarnDays ?? 90;
  const low = lowStockProducts(state.products);
  const near = nearExpiryProducts(state.products, warnDays, now);
  const expired = expiredProducts(state.products, now);
  const pending = state.purchases.filter((p) => p.status === 'pending');
  const list = [];
  if (expired.length) list.push({ tone: 'danger', iconName: 'alert-triangle', text: `${num(expired.length)} محصول منقضی‌شده`, href: '#/inventory?tab=expired' });
  if (near.length) list.push({ tone: 'warning', iconName: 'clock', text: `${num(near.length)} محصول نزدیک به انقضا`, href: '#/inventory?tab=expiry' });
  if (low.length) list.push({ tone: 'warning', iconName: 'box', text: `${num(low.length)} محصول کم‌موجودی`, href: '#/inventory?tab=low' });
  if (pending.length) list.push({ tone: 'info', iconName: 'truck', text: `${num(pending.length)} سفارش خرید در انتظار دریافت`, href: '#/purchases' });
  return list;
}
