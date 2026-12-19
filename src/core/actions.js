// All state mutations live here so every page changes data the same way:
// a sale reduces stock and writes history, a purchase receipt increases it, etc.
// Each action performs a single store.set() → one persist + one re-render.

import { PAYMENT_METHODS } from '../data/seed.js';

const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Returns { products, stockHistory, nextIds } with the given stock movements applied. */
function withStockMovements(state, movements, { type, note = null, ref = null, date = new Date() }) {
  const base = state.nextIds.history ?? 1;
  const products = state.products.map((p) => {
    const own = movements.filter((m) => m.productId === p.id);
    if (!own.length) return p;
    const delta = own.reduce((a, m) => a + m.delta, 0);
    let variantStock = p.variantStock;
    own.forEach((m) => {
      if (m.variant != null && variantStock && m.variant in variantStock) {
        variantStock = { ...variantStock, [m.variant]: Math.max(0, (variantStock[m.variant] ?? 0) + m.delta) };
      }
    });
    return { ...p, stock: Math.max(0, p.stock + delta), variantStock };
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const entries = movements.map((m, i) => ({
    id: `h_${base + i}`,
    productId: m.productId,
    date: date.toISOString(),
    type,
    delta: m.delta,
    qtyAfter: byId.get(m.productId)?.stock ?? 0,
    note,
    ref,
    variant: m.variant ?? null,
  }));
  return { products, stockHistory: [...entries.reverse(), ...state.stockHistory], nextIds: { ...state.nextIds, history: base + movements.length } };
}

/* ───────── Stock ───────── */

export function adjustStock(store, { productId, delta, note, variant }) {
  const type = delta >= 0 ? 'adjust-in' : 'adjust-out';
  store.set((state) => withStockMovements(state, [{ productId, delta, variant }], { type, note, date: new Date() }));
}

/* ───────── Sales ───────── */

function withTodayStats(dailyStats, sale, date) {
  const key = dayKey(date);
  const stats = [...dailyStats];
  const last = stats[stats.length - 1];
  const profit = sale.total - sale.cost;
  if (last && last.date === key) {
    stats[stats.length - 1] = { ...last, total: last.total + sale.total, profit: last.profit + profit, invoices: last.invoices + 1 };
  } else {
    stats.push({ date: key, total: sale.total, profit, invoices: 1 });
  }
  return stats;
}

/**
 * records a sale: items [{ productId, variant, qty, price, cost }], reduces stock,
 * writes stock history, updates customer statistics and daily totals.
 */
export function recordSale(store, { items, customerId = null, payment = 'pos', discount = 0, date = new Date() }) {
  const state = store.get();
  const no = state.nextIds.sale;
  const subtotal = items.reduce((a, it) => a + it.qty * it.price, 0);
  const cost = items.reduce((a, it) => a + it.qty * it.cost, 0);
  const sale = { id: `sale_${no}`, no, date: date.toISOString(), items, customerId, discount, subtotal, cost, total: subtotal - discount, payment, paymentLabel: PAYMENT_METHODS[payment] ?? payment };
  const stock = withStockMovements(state, items.map((it) => ({ productId: it.productId, delta: -it.qty, variant: it.variant ?? null })), { type: 'sale', ref: sale.no, date });
  store.set({
    ...stock,
    sales: [...state.sales, sale],
    nextIds: { ...stock.nextIds, sale: no + 1 },
    dailyStats: withTodayStats(state.dailyStats, sale, date),
    customers: state.customers.map((c) =>
      c.id === customerId ? { ...c, orders: c.orders + 1, totalSpend: c.totalSpend + sale.total, lastPurchase: sale.date, group: c.group === 'inactive' ? 'regular' : c.group } : c
    ),
  });
  return sale;
}

/* ───────── Purchases ───────── */

export function createPurchase(store, { supplierId, items, note = '', date = new Date() }) {
  const state = store.get();
  const no = state.nextIds.purchase;
  const purchase = {
    id: `po_${no}`,
    no: `PO-${no}`,
    supplierId: Number(supplierId),
    date: date.toISOString(),
    items: items.map((it) => ({ productId: it.productId, qty: it.qty, unitCost: it.unitCost })),
    total: items.reduce((a, it) => a + it.qty * it.unitCost, 0),
    status: 'pending',
    receivedAt: null,
    note,
  };
  store.set({
    purchases: [...state.purchases, purchase],
    nextIds: { ...state.nextIds, purchase: no + 1 },
    products: state.products.map((p) => {
      const line = items.find((it) => it.productId === p.id);
      return line && line.unitCost && line.unitCost !== p.purchasePrice ? { ...p, purchasePrice: line.unitCost } : p;
    }),
  });
  return purchase;
}

/** Marks a purchase order as received and increases stock accordingly. */
export function receivePurchase(store, purchaseId, { date = new Date(), receivedItems } = {}) {
  const state = store.get();
  const po = state.purchases.find((p) => p.id === purchaseId);
  if (!po || po.status === 'received') return null;
  const lines = receivedItems ?? po.items.map((it) => ({ ...it, received: true }));
  const received = lines.filter((l) => l.received && l.qty > 0);
  if (!received.length) return null;
  const stock = withStockMovements(state, received.map((it) => ({ productId: it.productId, delta: it.qty })), { type: 'purchase', ref: po.no, date });
  store.set({
    ...stock,
    purchases: state.purchases.map((p) =>
      p.id === purchaseId ? { ...p, status: 'received', receivedAt: date.toISOString(), items: lines.map(({ received: _r, ...rest }) => rest), total: lines.reduce((a, it) => a + it.qty * it.unitCost, 0) } : p
    ),
    products: stock.products.map((p) => {
      const line = received.find((it) => it.productId === p.id);
      return line && line.unitCost && line.unitCost !== p.purchasePrice ? { ...p, purchasePrice: line.unitCost } : p;
    }),
  });
  return po;
}

/* ───────── Products ───────── */

/** Creates (no id) or updates a product. Returns the saved product. */
export function saveProduct(store, data) {
  const state = store.get();
  if (data.id) {
    const product = { ...state.products.find((p) => p.id === data.id), ...data };
    store.update('products', (list) => list.map((p) => (p.id === data.id ? product : p)));
    return product;
  }
  const id = state.nextIds.product;
  const product = { ...data, id, createdAt: new Date().toISOString() };
  store.set({ products: [...state.products, product], nextIds: { ...state.nextIds, product: id + 1 } });
  return product;
}

export function deleteProduct(store, id) {
  store.update('products', (list) => list.filter((p) => p.id !== id));
}

/* ───────── Customers ───────── */

export function saveCustomer(store, data) {
  const state = store.get();
  if (data.id) {
    const customer = { ...state.customers.find((c) => c.id === data.id), ...data };
    store.update('customers', (list) => list.map((c) => (c.id === data.id ? customer : c)));
    return customer;
  }
  const id = state.nextIds.customer;
  const customer = { ...data, id, joinDate: new Date().toISOString(), group: 'new', totalSpend: 0, orders: 0, lastPurchase: null };
  store.set({ customers: [...state.customers, customer], nextIds: { ...state.nextIds, customer: id + 1 } });
  return customer;
}

/* ───────── SMS ───────── */

/** Simulated send: nothing leaves the browser. Returns the history record. */
export function sendSms(store, { templateId, text, recipients, audienceLabel, date = new Date() }) {
  const state = store.get();
  const id = state.nextIds.sms ?? state.sms.history.length + 1;
  const pagePrice = state.settings.smsPagePrice ?? 290;
  const pages = smsPageCount(text.length);
  const cost = recipients * pages * pagePrice;
  const record = { id: `sms_${id}`, date: date.toISOString(), templateId, audience: audienceLabel, recipients, pages, cost, status: 'sent', sample: text.slice(0, 80) };
  store.set({
    sms: { ...state.sms, credit: Math.max(0, state.sms.credit - cost), totalSent: state.sms.totalSent + recipients, history: [record, ...state.sms.history] },
    nextIds: { ...state.nextIds, sms: id + 1 },
  });
  return record;
}

/** Persian text (Unicode): 70 chars for the first page, 67 for each following page. */
export function smsPageCount(length) {
  if (length <= 70) return 1;
  return 1 + Math.ceil((length - 70) / 67);
}
