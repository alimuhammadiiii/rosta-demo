// Reports: sales, products, customers and purchases with charts and CSV export.

import { pageHeader, button, badge, card, tabs, statCard, kpiStrip, segmented, emptyState } from '../ui/primitives.js';
import { select } from '../ui/form.js';
import { lineChart, barChart, donutChart, rankingBars } from '../core/charts.js';
import { productThumb } from '../ui/product.js';
import { toast } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, moneyShort, num, dec, percent, toFa } from '../core/format.js';
import { inventoryValue, retailValue, salesInRange, unitsSoldByProduct, lowStockProducts, CUSTOMER_GROUPS } from '../core/domain.js';
import { categories, categoryById, brandById } from '../data/catalog.js';
import { replaceQuery } from '../core/router.js';
import { MONTHS, WEEKDAYS_SHORT, toJalaali, addDays, startOfDay } from '../core/jalali.js';
import { PAYMENT_METHODS } from '../data/seed.js';

const TABS = [
  { value: 'sales', label: 'فروش' },
  { value: 'products', label: 'محصولات' },
  { value: 'customers', label: 'مشتریان' },
  { value: 'purchases', label: 'خرید' },
];
const RANGES = [
  { value: '7d', label: '۷ روز' },
  { value: '30d', label: '۳۰ روز' },
  { value: '12m', label: '۱۲ ماه' },
];

const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const daySeries = (daily, n, weekday) =>
  daily.slice(-n).map((d) => {
    const date = parseKey(d.date);
    const j = toJalaali(date);
    return { label: weekday ? WEEKDAYS_SHORT[date.getDay()] : j.jd === 1 ? `۱ ${MONTHS[j.jm - 1]}` : toFa(j.jd), value: d.total };
  });
const monthSeries = (daily) => {
  const groups = new Map();
  daily.forEach((d) => {
    const j = toJalaali(parseKey(d.date));
    const key = `${j.jy}-${j.jm}`;
    const g = groups.get(key) ?? { label: MONTHS[j.jm - 1], value: 0 };
    g.value += d.total;
    groups.set(key, g);
  });
  return [...groups.values()].slice(-12);
};

const downloadCsv = (filename, rows) => {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('فایل گزارش دانلود شد', 'success');
};

export default {
  render({ store, root, query, path, listen }) {
    let tab = TABS.some((t) => t.value === query.tab) ? query.tab : 'sales';
    let range = RANGES.some((r) => r.value === query.range) ? query.range : '30d';
    let destroyers = [];
    let exportFn = null;

    root.innerHTML = `${pageHeader({
      title: 'گزارش‌ها',
      subtitle: 'تحلیل فروش، محصولات، مشتریان و خرید',
      actions: `${button({ label: 'خروجی Excel (CSV)', variant: 'outline', iconName: 'download', action: 'export' })}`,
    })}
    <div data-tabs class="overflow-x-auto">${tabs({ value: tab, items: TABS })}</div>
    <div data-range class="mt-3 hidden">${segmented({ name: 'range', value: range, options: RANGES, attrs: 'data-range-seg' })}</div>
    <div data-body class="mt-4 space-y-4"></div>`;

    const body = root.querySelector('[data-body]');
    const rangeEl = root.querySelector('[data-range]');

    const render = () => {
      destroyers.forEach((d) => d());
      destroyers = [];
      replaceQuery(path, { ...(tab !== 'sales' ? { tab } : {}), ...(range !== '30d' ? { range } : {}) });
      const state = store.get();
      const now = new Date();
      const today0 = startOfDay(now);
      root.querySelector('[data-tabs]').innerHTML = tabs({ value: tab, items: TABS });
      rangeEl.classList.toggle('hidden', tab !== 'sales');

      if (tab === 'sales') {
        const days = range === '7d' ? 7 : range === '30d' ? 30 : 365;
        const window = state.dailyStats.slice(-days);
        const total = window.reduce((a, d) => a + d.total, 0);
        const invoices = window.reduce((a, d) => a + d.invoices, 0);
        const profit = window.reduce((a, d) => a + d.profit, 0);
        const salesWindow = salesInRange(state.sales, addDays(today0, -(Math.min(days, 60) - 1)), now);
        const byPayment = Object.keys(PAYMENT_METHODS).map((k) => ({ label: PAYMENT_METHODS[k], value: salesWindow.filter((s) => s.payment === k).reduce((a, s) => a + s.total, 0) }));
        const byWeekday = [6, 0, 1, 2, 3, 4, 5].map((dow) => ({ label: WEEKDAYS_SHORT[dow], value: window.filter((d) => parseKey(d.date).getDay() === dow).reduce((a, d) => a + d.total, 0) / Math.max(1, Math.round(days / 7)) }));
        body.innerHTML = `
          ${kpiStrip([
            statCard({ label: 'فروش بازه انتخابی', value: moneyShort(total), sub: `${num(invoices)} فاکتور`, iconName: 'receipt', tone: 'plum' }),
            statCard({ label: 'میانگین هر فاکتور', value: moneyShort(invoices ? total / invoices : 0), sub: `میانگین روزانه ${moneyShort(total / days)}`, iconName: 'cart', tone: 'blush' }),
            statCard({ label: 'سود ناخالص', value: moneyShort(profit), sub: `${percent((profit / Math.max(1, total)) * 100, true)} از فروش`, iconName: 'percent', tone: 'success' }),
            statCard({ label: 'بهترین روز', value: moneyShort(Math.max(...window.map((d) => d.total))), sub: range === '12m' ? 'بیشترین فروش ماهانه' : 'بیشترین فروش یک روز', iconName: 'chart-up', tone: 'info' }),
          ])}
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div class="lg:col-span-2">${card({ title: range === '12m' ? 'فروش ماهانه' : `فروش روزانه (${range === '7d' ? '۷' : '۳۰'} روز)`, subtitle: 'مبلغ فروش به میلیون تومان', iconName: 'chart-up', body: '<div data-chart class="mt-2"></div>' })}</div>
            ${card({ title: 'روش پرداخت', subtitle: 'سهم هر روش از فروش ۶۰ روز اخیر', iconName: 'wallet', body: '<div data-donut class="pt-3"></div>' })}
          </div>
          ${card({ title: 'میانگین فروش به تفکیک روز هفته', subtitle: 'مبلغ به میلیون تومان', iconName: 'calendar', body: '<div data-week class="mt-2"></div>' })}`;
        const common = { formatValue: money, formatAxis: (v) => num(v / 1e6), height: 260 };
        destroyers.push(
          range === '12m'
            ? barChart(body.querySelector('[data-chart]'), { ...common, data: monthSeries(state.dailyStats) })
            : lineChart(body.querySelector('[data-chart]'), { ...common, data: daySeries(state.dailyStats, days, range === '7d'), seriesLabel: 'فروش' })
        );
        destroyers.push(donutChart(body.querySelector('[data-donut]'), { data: byPayment, size: 168, centerTitle: 'کل فروش', centerValue: `${dec(salesWindow.reduce((a, s) => a + s.total, 0) / 1e6)} م`, formatValue: (v) => `${dec(v / 1e6)} م` }));
        destroyers.push(barChart(body.querySelector('[data-week]'), { data: byWeekday, formatValue: money, formatAxis: (v) => num(v / 1e6), height: 220, color: '#c27a9e' }));
        exportFn = () =>
          downloadCsv(`rosta-sales-${range}.csv`, [['تاریخ', 'فروش (تومان)', 'سود (تومان)', 'فاکتور'], ...window.map((d) => [d.date, d.total, d.profit, d.invoices])]);
      }

      if (tab === 'products') {
        const sales30 = salesInRange(state.sales, addDays(today0, -29), now);
        const units = unitsSoldByProduct(sales30);
        const revenue = new Map();
        const profit = new Map();
        sales30.forEach((s) => s.items.forEach((it) => (revenue.set(it.productId, (revenue.get(it.productId) ?? 0) + it.qty * it.price), profit.set(it.productId, (profit.get(it.productId) ?? 0) + it.qty * (it.price - (it.cost ?? 0))))));
        const top = [...revenue.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, r]) => ({ p: state.products.find((x) => x.id === id), units: units.get(id) ?? 0, revenue: r, profit: profit.get(id) ?? 0 }));
        const totalRevenue = [...revenue.values()].reduce((a, b) => a + b, 0);
        const byCategory = categories.map((c) => ({ label: c.name, value: sales30.reduce((a, s) => a + s.items.filter((it) => state.products.find((p) => p.id === it.productId)?.categoryId === c.id).reduce((x, it) => x + it.qty * it.price, 0), 0) }));
        const slow = state.products.map((p) => ({ p, u: units.get(p.id) ?? 0 })).sort((a, b) => a.u - b.u || b.p.stock - a.p.stock).slice(0, 6);
        const inv = inventoryValue(state.products);
        body.innerHTML = `
          ${kpiStrip([statCard({ label: 'ارزش موجودی (خرید)', value: moneyShort(inv), sub: 'به قیمت خرید', iconName: 'banknote', tone: 'plum' }),
            statCard({ label: 'ارزش فروش موجودی', value: moneyShort(retailValue(state.products)), sub: 'اگر همه فروش برود', iconName: 'tag', tone: 'blush' }),
            statCard({ label: 'سود بالقوه موجودی', value: moneyShort(retailValue(state.products) - inv), sub: `${percent(((retailValue(state.products) - inv) / Math.max(1, retailValue(state.products))) * 100, true)} حاشیه`, iconName: 'percent', tone: 'success' }),
            statCard({ label: 'کم‌موجودی', value: `${num(lowStockProducts(state.products).length)} محصول`, sub: 'نیاز به سفارش', iconName: 'archive', tone: 'warning', href: '#/inventory?tab=reorder' }),
          ])}
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div class="lg:col-span-2">${card({
              title: 'پرفروش‌ترین محصولات',
              subtitle: '۳۰ روز اخیر — بر اساس مبلغ فروش',
              iconName: 'flame',
              body: `<ol class="divide-y divide-sand-100">${top.map(({ p, units: u, revenue: r, profit: pf }, i) => p ? `<li><a href="#/products/${p.id}" class="flex items-center gap-3 py-2.5">
                <span class="w-5 text-center text-xs font-semibold tabular text-sand-400">${num(i + 1)}</span>${productThumb(p, 'size-11')}
                <span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${esc(p.nameFa)}</span><span class="block h-1.5 mt-1.5 w-full overflow-hidden rounded-full bg-sand-100"><span class="block h-full rounded-full bg-plum-500" style="width:${(r / totalRevenue) * 100}%"></span></span></span>
                <span class="hidden w-20 text-end text-xs tabular text-sand-500 sm:block">${num(u)} عدد</span>
                <span class="w-28 text-end"><span class="block text-sm font-semibold tabular">${money(r)}</span><span class="block text-xs tabular text-success-600">${money(pf)} سود</span></span>
              </a></li>` : '').join('')}</ol>`,
            })}</div>
            <div class="space-y-4">
              ${card({ title: 'سهم دسته‌ها از فروش', subtitle: '۳۰ روز اخیر', iconName: 'chart-pie', body: '<div data-cat class="pt-3"></div>' })}
              ${card({ title: 'کم‌فروش‌ترین محصولات', subtitle: '۳۰ روز اخیر', iconName: 'chart-down', action: '<a href="#/inventory" class="text-xs font-medium text-plum-700">انبار</a>', body: rankingBars(slow.map(({ p, u }) => ({ label: p.nameFa, value: u + 0.2, href: `#/products/${p.id}`, sub: `موجودی ${num(p.stock)}` })), { formatValue: (v) => `${num(Math.round(v))} فروش` }), bodyClassName: 'p-2' })}
            </div>
          </div>`;
        destroyers.push(donutChart(body.querySelector('[data-cat]'), { data: byCategory, size: 168, centerTitle: 'فروش ۳۰ روز', centerValue: `${dec(totalRevenue / 1e6)} م`, formatValue: (v) => `${dec(v / 1e6)} م` }));
        exportFn = () => downloadCsv('rosta-products.csv', [['محصول', 'برند', 'دسته', 'تعداد فروش', 'مبلغ فروش', 'سود', 'موجودی', 'قیمت فروش'], ...state.products.map((p) => [p.nameFa, brandById(p.brandId)?.nameFa, categoryById(p.categoryId)?.name, units.get(p.id) ?? 0, revenue.get(p.id) ?? 0, profit.get(p.id) ?? 0, p.stock, p.salePrice])]);
      }

      if (tab === 'customers') {
        const sales30 = salesInRange(state.sales, addDays(today0, -29), now);
        const withCustomer = sales30.filter((s) => s.customerId);
        const topCustomers = [...state.customers].sort((a, b) => b.totalSpend - a.totalSpend).slice(0, 10);
        const groups = CUSTOMER_GROUPS.map((g) => ({ label: g.label.replace('مشتریان ', ''), value: state.customers.filter((c) => c.group === g.id).length }));
        const spend30 = new Map();
        withCustomer.forEach((s) => spend30.set(s.customerId, (spend30.get(s.customerId) ?? 0) + s.total));
        body.innerHTML = `
          ${kpiStrip([statCard({ label: 'مشتریان', value: `${num(state.customers.length)} نفر`, sub: `${num(state.customers.filter((c) => c.group !== 'inactive').length)} فعال`, iconName: 'users', tone: 'plum' }),
            statCard({ label: 'فروش به مشتریان شناسایی', value: percent((withCustomer.reduce((a, s) => a + s.total, 0) / Math.max(1, sales30.reduce((a, s) => a + s.total, 0))) * 100, true), sub: 'از فروش ۳۰ روز اخیر', iconName: 'receipt', tone: 'blush' }),
            statCard({ label: 'میانگین خرید هر مشتری', value: moneyShort(state.customers.reduce((a, c) => a + c.totalSpend, 0) / Math.max(1, state.customers.length)), sub: 'از زمان عضویت', iconName: 'wallet', tone: 'info' }),
            statCard({ label: 'نرخ بازگشت', value: percent((withCustomer.filter((s) => state.customers.find((c) => c.id === s.customerId)?.orders > 1).length / Math.max(1, withCustomer.length)) * 100, true), sub: 'فاکتورهای مشتریان قبلی', iconName: 'history', tone: 'success' }),
          ])}
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div class="lg:col-span-2">${card({
              title: 'بهترین مشتریان',
              subtitle: 'بر اساس مجموع خرید',
              iconName: 'star',
              body: `<ol class="divide-y divide-sand-100">${topCustomers.map((c, i) => `<li><a href="#/customers/${c.id}" class="flex items-center gap-3 py-2.5"><span class="w-5 text-center text-xs font-semibold tabular text-sand-400">${num(i + 1)}</span><span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-plum-50 text-xs font-semibold text-plum-700">${esc(c.name.slice(0, 1))}</span><span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${esc(c.name)}</span><span class="block text-xs text-sand-500">${num(c.orders)} فاکتور</span></span><span class="text-sm font-semibold tabular">${money(c.totalSpend)}</span></a></li>`).join('')}</ol>`,
            })}</div>
            <div class="space-y-4">
              ${card({ title: 'گروه‌های مشتریان', iconName: 'chart-pie', body: '<div data-groups class="pt-3"></div>' })}
              ${card({ title: 'خرید ۳۰ روز اخیر به تفکیک مشتری', iconName: 'chart-up', body: rankingBars([...spend30.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, v]) => ({ label: state.customers.find((c) => c.id === id)?.name ?? '', value: v, href: `#/customers/${id}` })), { formatValue: moneyShort }), bodyClassName: 'p-2' })}
            </div>
          </div>`;
        destroyers.push(donutChart(body.querySelector('[data-groups]'), { data: groups, size: 168, centerTitle: 'مشتریان', centerValue: num(state.customers.length), formatValue: (v) => `${num(v)} نفر` }));
        exportFn = () => downloadCsv('rosta-customers.csv', [['نام', 'موبایل', 'گروه', 'تعداد سفارش', 'مجموع خرید', 'آخرین خرید'], ...state.customers.map((c) => [c.name, c.mobile, CUSTOMER_GROUPS.find((g) => g.id === c.group)?.label, c.orders, c.totalSpend, c.lastPurchase ? new Date(c.lastPurchase).toLocaleDateString('fa-IR') : ''])]);
      }

      if (tab === 'purchases') {
        const pos = state.purchases;
        const total = pos.reduce((a, p) => a + p.total, 0);
        const bySupplier = state.suppliers.map((s) => ({ label: s.name, value: pos.filter((p) => p.supplierId === s.id).reduce((a, p) => a + p.total, 0) }));
        const byBrand = Object.entries(state.products.reduce((acc, p) => ({ ...acc, [p.brandId]: (acc[p.brandId] ?? 0) + p.stock * p.purchasePrice }), {})).map(([b, v]) => ({ label: brandById(b)?.nameFa ?? b, value: v }));
        body.innerHTML = `
          ${kpiStrip([statCard({ label: 'کل خرید ثبت‌شده', value: moneyShort(total), sub: `${num(pos.length)} سفارش`, iconName: 'truck', tone: 'plum' }),
            statCard({ label: 'در انتظار دریافت', value: moneyShort(pos.filter((p) => p.status === 'pending').reduce((a, p) => a + p.total, 0)), sub: `${num(pos.filter((p) => p.status === 'pending').length)} سفارش`, iconName: 'clock', tone: 'warning', href: '#/purchases?status=pending' }),
            statCard({ label: 'میانگین هر سفارش', value: moneyShort(pos.length ? total / pos.length : 0), sub: 'به قیمت خرید', iconName: 'banknote', tone: 'blush' }),
            statCard({ label: 'ارزش موجودی', value: moneyShort(inventoryValue(state.products)), sub: 'هم‌اکنون در انبار', iconName: 'archive', tone: 'info', href: '#/inventory' }),
          ])}
          <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
            ${card({ title: 'خرید به تفکیک تأمین‌کننده', subtitle: 'مبلغ کل سفارش‌ها', iconName: 'store', body: rankingBars(bySupplier.sort((a, b) => b.value - a.value), { formatValue: moneyShort }), bodyClassName: 'p-3' })}
            ${card({ title: 'ارزش موجودی به تفکیک برند', subtitle: 'به قیمت خرید', iconName: 'package', body: rankingBars(byBrand.sort((a, b) => b.value - a.value), { formatValue: moneyShort }), bodyClassName: 'p-3' })}
          </div>
          ${card({ title: 'سفارش‌های خرید', iconName: 'truck', body: `<div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-xs text-sand-500"><th class="py-2 text-start font-medium">سفارش</th><th class="py-2 text-start font-medium">تاریخ</th><th class="py-2 text-start font-medium">تأمین‌کننده</th><th class="py-2 text-end font-medium">اقلام</th><th class="py-2 text-end font-medium">مبلغ</th><th class="py-2 text-start font-medium">وضعیت</th></tr></thead><tbody class="divide-y divide-sand-100">${[...pos].reverse().slice(0, 12).map((p) => `<tr><td class="py-2"><a href="#/purchases/${p.id}" class="font-medium tabular text-plum-700 hover:underline">${p.no}</a></td><td class="py-2 tabular text-sand-600">${toJalaali(new Date(p.date)).jd} ${MONTHS[toJalaali(new Date(p.date)).jm - 1]}</td><td class="py-2">${esc(state.suppliers.find((s) => s.id === p.supplierId)?.name ?? '')}</td><td class="py-2 text-end tabular">${num(p.items.reduce((a, it) => a + it.qty, 0))}</td><td class="py-2 text-end font-medium tabular">${money(p.total)}</td><td class="py-2">${badge(p.status === 'received' ? 'دریافت شده' : 'در انتظار', p.status === 'received' ? 'success' : 'warning')}</td></tr>`).join('')}</tbody></table></div>` })}`;
        exportFn = () => downloadCsv('rosta-purchases.csv', [['سفارش', 'تاریخ', 'تأمین‌کننده', 'اقلام', 'مبلغ', 'وضعیت'], ...pos.map((p) => [p.no, new Date(p.date).toLocaleDateString('fa-IR'), state.suppliers.find((s) => s.id === p.supplierId)?.name, p.items.reduce((a, it) => a + it.qty, 0), p.total, p.status])]);
      }
    };

    const unbind = bindActions(document.getElementById('app'), {
      tab: (e, t) => {
        tab = t.dataset.value;
        render();
      },
      segment: (e, t) => {
        if (!t.closest('[data-range-seg]')) return;
        range = t.dataset.value;
        rangeEl.innerHTML = segmented({ name: 'range', value: range, options: RANGES, attrs: 'data-range-seg' });
        render();
      },
      export: () => exportFn?.(),
    });

    render();
    return {
      cleanup: () => {
        unbind();
        destroyers.forEach((d) => d?.());
      },
    };
  },
};
