// Builds the complete demo data set relative to "today" so the dashboard, expiry
// alerts and sales charts always look alive. All information is fictional.

import { products as catalog, suppliers, brandById } from './catalog.js';
import { addDays, startOfDay, toJalaali, toGregorianDate } from '../core/jalali.js';
import { clamp } from '../core/format.js';

export const STORE = {
  name: 'فروشگاه زیبایی آوینا',
  owner: 'نگار محمدی',
  mobile: '09121112233',
  phone: '021-88664422',
  address: 'تهران، خیابان ولیعصر، روبروی پارک ملت، پلاک ۲۴۸۰',
  foundedYear: 1394,
};

export const PAYMENT_METHODS = {
  cash: 'نقدی',
  pos: 'کارتخوان',
  transfer: 'کارت به کارت',
};

export const SMS_TEMPLATES = [
  { id: 'discount', title: 'تخفیف ویژه', text: '{name} عزیز، تا پایان هفته ۲۰٪ تخفیف روی همه محصولات مراقبت پوست فقط در فروشگاه زیبایی آوینا. رستا منتظر شماست.' },
  { id: 'birthday', title: 'تبریک تولد', text: '{name} عزیز، تولدت مبارک! هدیه ویژه‌ات تا پایان ماه در فروشگاه زیبایی آوینا منتظرت است.' },
  { id: 'in-stock', title: 'موجودشدن محصول', text: '{name} عزیز، محصول موردعلاقه‌ات ({product}) در فروشگاه زیبایی آوینا موجود شد. جهت رزرو با شماره ۰۲۱-۸۸۶۶۴۴۲۲ تماس بگیرید.' },
  { id: 'thanks', title: 'تشکر از خرید', text: '{name} عزیز، از خرید شما متشکریم. امیدواریم از محصولات راضی بوده باشید. فروشگاه زیبایی آوینا' },
  { id: 'festival', title: 'اطلاع‌رسانی جشنواره', text: '{name} عزیز، جشنواره پاییزی زیبایی آوینا آغاز شد؛ تخفیف‌های تا ۳۰٪ روی برندهای محبوب. تا پایان هفته فرصت دارید.' },
];

/** Deterministic PRNG (mulberry32) — the demo data is stable across reloads. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const CUSTOMERS = [
  // [name, gender, joinedDaysAgo, weight, inactiveSinceDaysAgo|null, birthday mm/dd]
  ['مریم رضایی', 'f', 520, 3.2, null],
  ['سارا احمدی', 'f', 610, 3.0, null],
  ['نرگس کریمی', 'f', 380, 2.8, null],
  ['فاطمه حسینی', 'f', 450, 2.6, null],
  ['زهرا موسوی', 'f', 720, 2.4, null],
  ['الهام نادری', 'f', 300, 2.2, null],
  ['مینا صادقی', 'f', 240, 1.0, null],
  ['حنانه کاظمی', 'f', 200, 1.0, null],
  ['پریسا جعفری', 'f', 330, 1.0, null],
  ['شقایق رحیمی', 'f', 150, 1.0, null],
  ['نیلوفر عباسی', 'f', 410, 1.0, null],
  ['مهسا قاسمی', 'f', 190, 1.0, null],
  ['آیدا شریفی', 'f', 260, 1.0, null],
  ['سمانه اکبری', 'f', 350, 1.0, null],
  ['لیلا حسن‌زاده', 'f', 600, 0, 75],
  ['بهرام امینی', 'm', 480, 0, 120],
  ['کیان مرادی', 'm', 40, 1.4, null],
  ['رها یوسفی', 'f', 32, 1.4, null],
  ['گلاره فرهادی', 'f', 25, 1.3, null],
  ['درسا ملکی', 'f', 14, 1.2, null],
];

const MOBILE_PREFIXES = ['0912', '0919', '0933', '0935', '0937', '0901', '0902', '0903', '0920', '0921', '0990', '0991'];

export function buildSeed(now = new Date()) {
  const rand = rng(1405);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const today = startOfDay(now);
  const daysAgo = (n) => addDays(today, -n);
  const thisYear = toJalaali(today).jy;

  /* ───────── Products ───────── */
  const products = catalog.map((p, idx) => {
    let variantStock = null;
    if (p.variants.length) {
      let left = p.stock;
      const parts = p.variants.map((_, i) => {
        if (i === p.variants.length - 1) return left;
        const q = Math.floor(left * (0.3 + rand() * 0.45));
        left -= q;
        return q;
      });
      variantStock = Object.fromEntries(p.variants.map((v, i) => [v, parts[i]]));
    }
    return {
      ...p,
      unit: p.unit ?? 'عدد',
      supplierId: brandById(p.brandId).supplierId,
      expiry: addDays(today, p.expiryOffsetDays).toISOString(),
      createdAt: daysAgo(160 - idx * 2).toISOString(),
      variantStock,
    };
  });
  const productById = (id) => products.find((p) => p.id === Number(id));

  /* ───────── Customers ───────── */
  const customers = CUSTOMERS.map(([name, gender, joined, weight, inactiveSince], i) => {
    const mobile = `${pick(MOBILE_PREFIXES)}${String(2000000 + Math.floor(rand() * 7999999)).slice(0, 7)}`;
    let birth = null;
    if (i < 2) {
      // Two customers have a birthday in the coming week (drives the birthday SMS template).
      birth = addDays(today, 2 + i * 3);
    } else {
      birth = toGregorianDate(thisYear, 1 + Math.floor(rand() * 12), 1 + Math.floor(rand() * 28));
    }
    return {
      id: i + 1,
      name,
      gender,
      mobile,
      group: 'regular',
      joinDate: daysAgo(joined).toISOString(),
      birthDate: birth ? birth.toISOString() : null,
      weight,
      inactiveSince: inactiveSince == null ? null : daysAgo(inactiveSince).toISOString(),
      note: '',
      totalSpend: 0,
      orders: 0,
      lastPurchase: null,
    };
  });

  /* ───────── Sales (last 60 days + today so far) ───────── */
  const weightedProduct = (date) => {
    const eligible = products.filter((p) => new Date(p.expiry) >= date && !(p.id === 6 && date >= daysAgo(4)));
    const eligibleWeights = eligible.map((p) => Math.pow(p.popularity, 1.7));
    const total = eligibleWeights.reduce((a, b) => a + b, 0);
    let r = rand() * total;
    for (let i = 0; i < eligible.length; i++) {
      r -= eligibleWeights[i];
      if (r <= 0) return eligible[i];
    }
    return eligible[eligible.length - 1];
  };

  const salesDraft = [];
  for (let d = 60; d >= 0; d--) {
    const day = daysAgo(d);
    const dow = day.getDay(); // 0 = Sunday … 6 = Saturday
    const base = [13, 12, 13, 14, 12, 16, 6][dow];
    let count = Math.max(3, Math.round(base + (rand() - 0.5) * 6 + (60 - d) * 0.05));
    const maxMinute = d === 0 ? Math.min(21 * 60, now.getHours() * 60 + now.getMinutes()) : 21 * 60;
    if (d === 0) count = Math.max(2, Math.round(count * Math.sqrt(clamp((maxMinute - 600) / 660, 0.12, 1))));

    for (let i = 0; i < count; i++) {
      const minute = 600 + rand() * Math.max(30, maxMinute - 600);
      const date = new Date(day.getTime() + minute * 60000);

      const roll = rand();
      const itemCount = roll < 0.45 ? 1 : roll < 0.83 ? 2 : roll < 0.97 ? 3 : 4;
      const chosen = new Set();
      const items = [];
      for (let k = 0; k < itemCount; k++) {
        let p = weightedProduct(date);
        let guard = 0;
        while (chosen.has(p.id) && guard++ < 6) p = weightedProduct(date);
        if (chosen.has(p.id)) continue;
        chosen.add(p.id);
        const qty = p.salePrice < 600000 && rand() < 0.18 ? 2 : 1;
        const variant = p.variants.length ? p.variants[Math.floor(rand() * p.variants.length)] : null;
        items.push({ productId: p.id, variant, qty, price: p.salePrice, cost: p.purchasePrice });
      }
      const subtotal = items.reduce((a, it) => a + it.qty * it.price, 0);
      const discount = rand() < 0.08 ? Math.round(subtotal * (0.05 + rand() * 0.05) / 1000) * 1000 : 0;

      let customer = null;
      if (rand() < 0.72) {
        const eligible = customers.filter(
          (c) => new Date(c.joinDate) <= date && (!c.inactiveSince || new Date(c.inactiveSince) > date)
        );
        const totalW = eligible.reduce((a, c) => a + c.weight, 0);
        let r = rand() * totalW;
        customer = eligible[eligible.length - 1];
        for (const c of eligible) {
          r -= c.weight;
          if (r <= 0) {
            customer = c;
            break;
          }
        }
      }
      const payments = ['pos', 'pos', 'cash', 'cash', 'transfer'];
      salesDraft.push({ date, items, discount, customerId: customer ? customer.id : null, payment: pick(payments) });
    }
  }

  salesDraft.sort((a, b) => a.date - b.date);
  const sales = salesDraft.map((s, i) => {
    const subtotal = s.items.reduce((a, it) => a + it.qty * it.price, 0);
    const cost = s.items.reduce((a, it) => a + it.qty * it.cost, 0);
    const total = subtotal - s.discount;
    return {
      id: `sale_${i + 1}`,
      no: 10041 + i,
      date: s.date.toISOString(),
      items: s.items.map(({ cost: _c, ...rest }) => rest),
      customerId: s.customerId,
      discount: s.discount,
      subtotal,
      cost,
      total,
      payment: s.payment,
    };
  });

  // Customer statistics derived from the sales history
  sales.forEach((s) => {
    if (!s.customerId) return;
    const c = customers[s.customerId - 1];
    c.orders += 1;
    c.totalSpend += s.total;
    if (!c.lastPurchase || new Date(c.lastPurchase) < new Date(s.date)) c.lastPurchase = s.date;
  });
  customers.forEach((c) => {
    const daysSinceJoin = Math.round((today - startOfDay(new Date(c.joinDate))) / 86400000);
    if (c.inactiveSince || (c.lastPurchase && daysFrom(today, new Date(c.lastPurchase)) > 45)) c.group = 'inactive';
    else if (daysSinceJoin <= 45) c.group = 'new';
    else if (c.totalSpend >= 60000000 || c.orders >= 40) c.group = 'loyal';
    else c.group = 'regular';
  });

  /* ───────── Purchases ───────── */
  let poNo = 140;
  const purchase = (daysBack, supplierId, lines, status = 'received') => {
    const date = daysAgo(daysBack);
    const p = {
      id: `po_${poNo}`,
      no: `PO-${poNo}`,
      supplierId,
      date: date.toISOString(),
      items: lines.map(([productId, qty]) => ({ productId, qty, unitCost: productById(productId).purchasePrice })),
      status,
      receivedAt: status === 'received' ? date.toISOString() : null,
      note: '',
    };
    p.total = p.items.reduce((a, it) => a + it.qty * it.unitCost, 0);
    poNo += 1;
    return p;
  };
  const purchases = [
    purchase(54, 3, [[25, 24], [26, 12], [27, 16]]),
    purchase(47, 2, [[1, 14], [5, 12], [2, 8]]),
    purchase(38, 5, [[29, 18], [30, 12], [31, 14]]),
    purchase(27, 1, [[10, 12], [11, 10], [14, 14]]),
    purchase(19, 3, [[18, 22], [19, 18], [20, 14], [17, 16]]),
    purchase(5, 1, [[13, 15], [14, 12], [16, 12], [9, 10]]),
    purchase(3, 4, [[21, 30], [22, 10], [23, 12], [24, 6]]),
    purchase(1, 2, [[6, 24], [4, 12], [7, 8]], 'pending'),
    purchase(0, 1, [[12, 14], [10, 8], [9, 8]], 'pending'),
  ];

  /* ───────── Stock history (valid running balance for the last 7 days) ───────── */
  const movements = new Map();
  const push = (productId, m) => {
    if (!movements.has(productId)) movements.set(productId, []);
    movements.get(productId).push(m);
  };
  sales.forEach((s) =>
    s.items.forEach((it) =>
      push(it.productId, { date: new Date(s.date), type: 'sale', delta: -it.qty, ref: s.no, variant: it.variant })
    )
  );
  purchases
    .filter((p) => p.status === 'received')
    .forEach((p) =>
      p.items.forEach((it) =>
        push(it.productId, { date: new Date(p.date), type: 'purchase', delta: it.qty, ref: p.no })
      )
    );
  push(9, { date: daysAgo(2), type: 'adjust', delta: -1, ref: null, note: 'شکسته و غیرقابل فروش' });
  push(13, { date: daysAgo(4), type: 'adjust', delta: 1, ref: null, note: 'اصلاح شمارش انبار' });
  push(21, { date: daysAgo(1), type: 'adjust', delta: -2, ref: null, note: 'نمونه مصرفی ویترین' });

  let hid = 0;
  const stockHistory = [];
  const since = daysAgo(7);
  products.forEach((p) => {
    const list = (movements.get(p.id) ?? []).filter((m) => m.date >= since).sort((a, b) => b.date - a.date);
    let balance = p.stock;
    let earliest = null;
    for (const m of list) {
      if (balance - m.delta < 0) break;
      hid += 1;
      stockHistory.push({ id: `h_${hid}`, productId: p.id, date: m.date.toISOString(), type: m.type, delta: m.delta, qtyAfter: balance, note: m.note ?? null, ref: m.ref ?? null, variant: m.variant ?? null });
      earliest = m.date;
      balance -= m.delta;
    }
    if (balance > 0) {
      hid += 1;
      stockHistory.push({ id: `h_${hid}`, productId: p.id, date: (earliest ?? since).toISOString(), type: 'initial', delta: balance, qtyAfter: balance, note: 'موجودی اولیه ثبت‌شده', ref: null, variant: null });
    }
  });

  /* ───────── Daily aggregates (12 months, for the long-range charts) ───────── */
  const dailyStats = [];
  for (let d = 364; d >= 0; d--) {
    const day = daysAgo(d);
    const dow = day.getDay();
    if (d <= 60) {
      const daySales = sales.filter((s) => dayKey(new Date(s.date)) === dayKey(day));
      dailyStats.push({
        date: dayKey(day),
        total: daySales.reduce((a, s) => a + s.total, 0),
        profit: daySales.reduce((a, s) => a + s.total - s.cost, 0),
        invoices: daySales.length,
      });
    } else {
      const weekday = [13, 12, 13, 14, 12, 16, 6][dow];
      const invoices = Math.max(3, Math.round(weekday + (rand() - 0.5) * 6));
      const trend = 1 + (364 - d) * -0.0012; // gentle growth towards today
      const season = 1 + 0.12 * Math.sin((d / 365) * Math.PI * 2 * 2);
      const total = Math.round((invoices * 1350000 * trend * season * (0.88 + rand() * 0.24)) / 10000) * 10000;
      dailyStats.push({ date: dayKey(day), total, profit: Math.round(total * 0.36), invoices });
    }
  }

  /* ───────── SMS panel ───────── */
  const pagePrice = 290;
  const smsHistory = [
    [1, 'thanks', 'مشتریان خریدکننده هفته', 46, 'sent'],
    [3, 'in-stock', 'علاقه‌مندان سرام و ضدآفتاب', 28, 'sent'],
    [6, 'birthday', 'تولدهای ماه جاری', 9, 'sent'],
    [9, 'discount', 'مشتریان وفادار', 24, 'sent'],
    [13, 'festival', 'همه مشتریان فعال', 138, 'sent'],
    [17, 'thanks', 'مشتریان خریدکننده هفته', 51, 'sent'],
    [21, 'in-stock', 'مشتریان محصولات آرایشی', 19, 'sent'],
    [26, 'discount', 'مشتریان غیرفعال', 32, 'sent'],
    [29, 'festival', 'همه مشتریان', 186, 'sent'],
  ].map(([daysBack, template, audience, recipients, status], i) => {
    const pages = Math.ceil(SMS_TEMPLATES.find((t) => t.id === template).text.length / 70);
    return {
      id: `sms_${i + 1}`,
      date: daysAgo(daysBack).toISOString(),
      templateId: template,
      audience,
      recipients,
      pages,
      cost: recipients * pages * pagePrice,
      status,
    };
  });

  const lastSaleNo = sales[sales.length - 1]?.no ?? 10040;
  return {
    seededAt: now.toISOString(),
    store: { ...STORE },
    settings: { expiryWarnDays: 90, smsSender: '50004275', smsPagePrice: pagePrice },
    products,
    customers,
    suppliers: suppliers.map((s) => ({ ...s })),
    sales,
    purchases,
    stockHistory: stockHistory.sort((a, b) => new Date(b.date) - new Date(a.date)),
    dailyStats,
    sms: { credit: 1850000, totalSent: 1842, history: smsHistory },
    ui: { notificationsReadAt: null, viewMode: 'grid' },
    nextIds: { sale: lastSaleNo + 1, purchase: poNo, product: 33, customer: customers.length + 1, history: hid + 1, sms: smsHistory.length + 1 },
  };
}

function daysFrom(a, b) {
  return Math.round((startOfDay(a) - startOfDay(b)) / 86400000);
}
