// Dashboard: KPIs, sales trend, best / slow sellers, alerts and recent activity.

import { pageHeader, button, badge, statCard, emptyState, card, kpiStrip } from '../ui/primitives.js';
import { icon } from '../ui/icons.js';
import { on } from '../core/dom.js';
import { lineChart, barChart } from '../core/charts.js';
import { money, num, dec, sum, toFa, timeAgo, percent } from '../core/format.js';
import {
  salesOnDay,
  salesInRange,
  inventoryValue,
  lowStockProducts,
  nearExpiryProducts,
  expiredProducts,
  recentActivity,
  unitsSoldByProduct,
  expiryStatus,
} from '../core/domain.js';
import { addDays, startOfDay, toJalaali, MONTHS, WEEKDAYS_SHORT, formatDate } from '../core/jalali.js';
import { productLine, productThumb } from '../ui/product.js';
import { brandById, brands, categories } from '../data/catalog.js';

const RANGES = [
  { value: '7d', label: '۷ روز' },
  { value: '30d', label: '۳۰ روز' },
  { value: '12m', label: '۱۲ ماه' },
];

const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

function daySeries(daily, n, withWeekday) {
  return daily.slice(-n).map((d) => {
    const date = parseKey(d.date);
    const j = toJalaali(date);
    const label = withWeekday ? WEEKDAYS_SHORT[date.getDay()] : j.jd === 1 ? `۱ ${MONTHS[j.jm - 1]}` : toFa(j.jd);
    return { label, value: d.total };
  });
}

function monthSeries(daily) {
  const groups = new Map();
  daily.forEach((d) => {
    const j = toJalaali(parseKey(d.date));
    const key = `${j.jy}-${j.jm}`;
    const g = groups.get(key) ?? { label: MONTHS[j.jm - 1], value: 0 };
    g.value += d.total;
    groups.set(key, g);
  });
  return [...groups.values()].slice(-12);
}

/** "↑ ۱۲٪ از دیروز" chip */
function trend(current, previous, suffix) {
  if (!previous) return `<span class="text-sand-500">${suffix}</span>`;
  const pct = ((current - previous) / previous) * 100;
  const up = pct >= 0;
  const cls = Math.abs(pct) < 0.5 ? 'text-sand-500' : up ? 'text-success-600' : 'text-danger-600';
  return `<span class="inline-flex items-center gap-1 font-medium ${cls}">${icon(up ? 'chart-up' : 'chart-down', 'size-3.5')}${percent(Math.abs(pct), true)} ${suffix}</span>`;
}

const linkMore = (href, label = 'مشاهده همه') =>
  `<a href="${href}" class="inline-flex items-center gap-1 text-xs font-medium text-plum-700 hover:text-plum-800">${label}${icon('chevron-left', 'size-3.5')}</a>`;

export default {
  render({ store, root }) {
    root.innerHTML = `${pageHeader({
      title: 'داشبورد',
      subtitle: `خلاصه وضعیت فروشگاه — ${formatDate(new Date(), { weekday: true })}`,
      actions: `${button({ label: 'ثبت فروش', iconName: 'plus', href: '#/sales/new' })}${button({ label: 'محصول جدید', iconName: 'package', variant: 'outline', href: '#/products/new' })}`,
    })}<div data-dash></div>`;
    const mount = root.querySelector('[data-dash]');
    let range = '30d';
    let destroyChart = null;

    const render = () => {
      const state = store.get();
      const now = new Date();
      const today0 = startOfDay(now);
      const products = state.products;
      const byId = (id) => products.find((p) => p.id === id);

      /* ── KPIs ── */
      const todaySales = salesOnDay(state.sales, today0);
      const yday0 = addDays(today0, -1);
      const elapsed = now.getTime() - today0.getTime();
      const ydaySales = salesOnDay(state.sales, yday0).filter((s) => new Date(s.date).getTime() - yday0.getTime() <= elapsed);
      const todayTotal = sum(todaySales, (s) => s.total);
      const ydayTotal = sum(ydaySales, (s) => s.total);

      const j = toJalaali(today0);
      const prev = j.jm === 1 ? { jy: j.jy - 1, jm: 12 } : { jy: j.jy, jm: j.jm - 1 };
      const inMonth = (d, y, m) => {
        const dj = toJalaali(parseKey(d.date));
        return dj.jy === y && dj.jm === m;
      };
      const monthDays = state.dailyStats.filter((d) => inMonth(d, j.jy, j.jm));
      const prevTotal = sum(state.dailyStats.filter((d) => inMonth(d, prev.jy, prev.jm)).slice(0, j.jd), (d) => d.total);
      const monthTotal = sum(monthDays, (d) => d.total);
      const monthInvoices = sum(monthDays, (d) => d.invoices);

      const invValue = inventoryValue(products);
      const units = sum(products, (p) => p.stock);
      const low = lowStockProducts(products);
      const outOfStock = low.filter((p) => p.stock <= 0).length;
      const warnDays = state.settings.expiryWarnDays ?? 90;
      const expired = expiredProducts(products);
      const near = nearExpiryProducts(products, warnDays);

      const m = (v) => (v >= 1e8 ? num(Math.round(v / 1e6)) : dec(v / 1e6));
      const kpis = [
        statCard({ label: 'فروش امروز', value: `${m(todayTotal)} میلیون`, sub: `تومان · ${num(todaySales.length)} فاکتور`, iconName: 'receipt', tone: 'plum', href: '#/sales', delta: trend(todayTotal, ydayTotal, 'از دیروز') }),
        statCard({ label: 'فروش ماه جاری', value: `${m(monthTotal)} میلیون`, sub: `تومان · ${num(monthInvoices)} فاکتور`, iconName: 'wallet', tone: 'blush', href: '#/reports', delta: trend(monthTotal, prevTotal, 'از ماه قبل') }),
        statCard({ label: 'ارزش موجودی', value: `${m(invValue)} میلیون`, sub: `تومان · ${num(units)} واحد کالا`, iconName: 'banknote', tone: 'info', href: '#/inventory' }),
        statCard({ label: 'کل محصولات', value: `${num(products.length)} محصول`, sub: `${num(brands.length)} برند · ${num(categories.length)} دسته`, iconName: 'package', tone: 'neutral', href: '#/products' }),
        statCard({ label: 'کم‌موجودی', value: `${num(low.length)} محصول`, sub: outOfStock ? `شامل ${num(outOfStock)} کالای ناموجود` : 'زیر حداقل موجودی', iconName: 'archive', tone: 'warning', href: '#/inventory?tab=low' }),
        statCard({ label: 'نزدیک انقضا', value: `${num(near.length + expired.length)} محصول`, sub: expired.length ? `شامل ${num(expired.length)} منقضی‌شده` : `تا ${num(warnDays)} روز آینده`, iconName: 'clock', tone: expired.length ? 'danger' : 'warning', href: '#/inventory?tab=expiry' }),
      ];

      /* ── Sales trend ── */
      const series = range === '12m' ? monthSeries(state.dailyStats) : daySeries(state.dailyStats, range === '7d' ? 7 : 30, range === '7d');
      const avg = sum(series, (s) => s.value) / Math.max(1, series.length);
      const best = series.reduce((a, b) => (b.value > a.value ? b : a), series[0]);

      /* ── Best / slow sellers (last 30 days) ── */
      const sales30 = salesInRange(state.sales, addDays(today0, -29), now);
      const units30 = unitsSoldByProduct(sales30);
      const revenue30 = new Map();
      sales30.forEach((s) => s.items.forEach((it) => revenue30.set(it.productId, (revenue30.get(it.productId) ?? 0) + it.qty * it.price)));
      const top = [...units30.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([id, u]) => ({ p: byId(id), units: u, revenue: revenue30.get(id) ?? 0 }))
        .filter((x) => x.p);
      const slow = products
        .map((p) => ({ p, units: units30.get(p.id) ?? 0 }))
        .sort((a, b) => a.units - b.units || b.p.stock - a.p.stock)
        .slice(0, 5);

      /* ── Alerts ── */
      const alertRows = [
        ...expired.map((p) => ({ p, b: badge('منقضی‌شده', 'danger') })),
        ...near.map((p) => ({ p, b: badge(expiryStatus(p, warnDays).label, 'warning') })),
        ...low.map((p) => ({ p, b: badge(p.stock <= 0 ? 'ناموجود' : `موجودی ${num(p.stock)}`, p.stock <= 0 ? 'danger' : 'warning') })),
      ].slice(0, 6);

      const activity = recentActivity(state, 6);
      const DOT = { success: 'bg-success-500', info: 'bg-info-500', warning: 'bg-warning-500', blush: 'bg-blush-400' };

      mount.innerHTML = `
        ${kpiStrip(kpis, 'md:grid-cols-3 xl:grid-cols-6')}

        <div class="mt-4 grid grid-cols-1 gap-4 md:mt-6 lg:grid-cols-3">
          <section class="order-1 rounded-xl border border-sand-200 bg-white shadow-card lg:col-span-2 lg:order-none">
            <header class="flex flex-wrap items-center justify-between gap-2 border-b border-sand-200 px-4 py-3">
              <div class="flex items-center gap-2"><span class="text-plum-600">${icon('chart-up', 'size-[18px]')}</span><div><h2 class="text-sm font-semibold text-sand-900">روند فروش</h2><p class="text-xs text-sand-500">مبلغ فروش به میلیون تومان</p></div></div>
              <div data-range>${segmentedHtml(range)}</div>
            </header>
            <div class="p-4">
              <div data-chart class="mt-2"></div>
              <div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-sand-100 pt-3 text-xs text-sand-500">
                <span>میانگین هر دوره: <strong class="font-semibold tabular text-sand-800">${money(avg)}</strong></span>
                <span>بیشترین فروش: <strong class="font-semibold tabular text-sand-800">${money(best.value)}</strong> (${best.label})</span>
              </div>
            </div>
          </section>

          <div class="order-2 lg:order-none">${card({
            title: 'هشدارهای مهم',
            subtitle: `${num(alertRows.length)} مورد نیاز به بررسی`,
            iconName: 'alert-triangle',
            action: linkMore('#/inventory', 'مدیریت انبار'),
            body: alertRows.length
              ? `<div class="divide-y divide-sand-100">${alertRows.map(({ p, b }) => productLine(p, { brandName: brandById(p.brandId)?.nameFa, href: `#/products/${p.id}`, trailing: b })).join('')}</div>`
              : emptyState({ iconName: 'circle-check', title: 'همه‌چیز مرتب است', text: 'هشدار موجودی یا انقضایی وجود ندارد.', className: 'py-8' }),
            bodyClassName: 'p-2',
          })}</div>

          <div class="order-3 lg:order-none">${card({
            title: 'پرفروش‌ترین محصولات',
            subtitle: '۳۰ روز اخیر',
            iconName: 'flame',
            action: linkMore('#/reports', 'گزارش‌ها'),
            body: top.length
              ? `<div class="divide-y divide-sand-100">${top.map(({ p, units: u, revenue }, i) => `<a href="#/products/${p.id}" class="flex items-center gap-3 py-2.5">
                  <span class="w-5 shrink-0 text-center text-xs font-semibold tabular text-sand-400">${num(i + 1)}</span>
                  ${productThumb(p, 'size-12')}
                  <span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${p.nameFa}</span><span class="block truncate text-xs text-sand-500">${brandById(p.brandId)?.nameFa ?? ''}</span></span>
                  <span class="shrink-0 text-end"><span class="block text-sm font-semibold tabular text-sand-900">${num(u)} عدد</span><span class="block text-xs tabular text-sand-500">${money(revenue)}</span></span>
                </a>`).join('')}</div>`
              : '',
            bodyClassName: 'p-2',
          })}</div>

          <div class="order-5 lg:order-none">${card({
            title: 'کم‌فروش‌ترین محصولات',
            subtitle: '۳۰ روز اخیر — موجودی فعلی',
            iconName: 'chart-down',
            action: linkMore('#/inventory', 'مدیریت انبار'),
            body: `<div class="divide-y divide-sand-100">${slow.map(({ p, units: u }) => productLine(p, {
              brandName: `${brandById(p.brandId)?.nameFa ?? ''} · موجودی ${num(p.stock)}`,
              href: `#/products/${p.id}`,
              trailing: badge(`${num(u)} فروش`, u === 0 ? 'danger' : 'neutral'),
            })).join('')}</div>`,
            bodyClassName: 'p-2',
          })}</div>

          <div class="order-4 lg:order-none">${card({
            title: 'فعالیت‌های اخیر',
            iconName: 'history',
            action: linkMore('#/sales', 'همه فروش‌ها'),
            body: `<ul class="divide-y divide-sand-100">${activity.map((a) => `<li class="flex items-start gap-3 py-2.5">
                <span class="mt-2 size-2 shrink-0 rounded-full ${DOT[a.tone] ?? 'bg-sand-400'}"></span>
                <span class="min-w-0 flex-1"><span class="block truncate text-sm text-sand-800">${a.text}</span><span class="block truncate text-xs text-sand-500">${a.detail}</span></span>
                <span class="shrink-0 text-xs whitespace-nowrap text-sand-400">${timeAgo(a.date, now)}</span>
              </li>`).join('')}</ul>`,
            bodyClassName: 'p-2',
          })}</div>
        </div>`;

      /* ── mount chart ── */
      destroyChart?.();
      const host = mount.querySelector('[data-chart]');
      const common = { formatValue: money, formatAxis: (v) => num(v / 1e6), height: 260 };
      destroyChart =
        range === '12m'
          ? barChart(host, { ...common, data: series })
          : lineChart(host, { ...common, data: series, seriesLabel: 'فروش' });
    };

    const segmentedHtml = (value) =>
      `<div role="group" aria-label="بازه زمانی" class="inline-flex rounded-lg bg-sand-100 p-1">${RANGES.map((o) => `<button type="button" data-range-btn="${o.value}" aria-pressed="${o.value === value}" class="inline-flex h-9 cursor-pointer items-center rounded-md px-3 text-sm font-medium transition ${o.value === value ? 'bg-white text-sand-900 shadow-soft' : 'text-sand-600 hover:text-sand-900'}">${o.label}</button>`).join('')}</div>`;

    on(mount, 'click', '[data-range-btn]', (e, t) => {
      range = t.dataset.rangeBtn;
      mount.querySelector('[data-range]').innerHTML = segmentedHtml(range);
      const state = store.get();
      const series = range === '12m' ? monthSeries(state.dailyStats) : daySeries(state.dailyStats, range === '7d' ? 7 : 30, range === '7d');
      destroyChart?.();
      const common = { formatValue: money, formatAxis: (v) => num(v / 1e6), height: 260 };
      destroyChart = range === '12m' ? barChart(mount.querySelector('[data-chart]'), { ...common, data: series }) : lineChart(mount.querySelector('[data-chart]'), { ...common, data: series, seriesLabel: 'فروش' });
    });

    render();
    return {
      cleanup: () => destroyChart?.(),
    };
  },
};
