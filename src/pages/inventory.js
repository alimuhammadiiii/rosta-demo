// Inventory management: stock overview, shortages, expiry, reorder suggestions and history.

import { pageHeader, button, iconButton, badge, card, tabs, emptyState, statCard, progressBar, kpiStrip } from '../ui/primitives.js';
import { searchInput, select } from '../ui/form.js';
import { productThumb, productImg } from '../ui/product.js';
import { dataTable, mobileCard } from '../ui/table.js';
import { openMenu, confirmDialog, toast } from '../ui/overlay.js';
import { openAdjustStock } from '../ui/quick-actions.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, moneyShort, num, dec, matchesSearch, toFa, timeAgo } from '../core/format.js';
import { inventoryValue, lowStockProducts, nearExpiryProducts, expiredProducts, expiryStatus, stockStatus, reorderSuggestion, dailyVelocity, stockHealth } from '../core/domain.js';
import { brandById, categoryById, categories } from '../data/catalog.js';
import { replaceQuery } from '../core/router.js';
import { formatDate, formatDateTime, startOfDay, addDays } from '../core/jalali.js';
import { adjustStock } from '../core/actions.js';

const TABS = [
  { value: 'all', label: 'موجودی' },
  { value: 'low', label: 'کمبود موجودی' },
  { value: 'expiry', label: 'نزدیک انقضا' },
  { value: 'expired', label: 'منقضی‌شده' },
  { value: 'reorder', label: 'پیشنهاد سفارش' },
  { value: 'history', label: 'تاریخچه' },
];

const HISTORY_TYPE = {
  sale: { label: 'فروش', tone: 'danger' },
  purchase: { label: 'دریافت سفارش خرید', tone: 'success' },
  'adjust-in': { label: 'افزایش دستی', tone: 'info' },
  'adjust-out': { label: 'کاهش دستی', tone: 'warning' },
  initial: { label: 'موجودی اولیه', tone: 'neutral' },
};

export default {
  render({ store, root, query, path }) {
    let tab = TABS.some((t) => t.value === query.tab) ? query.tab : 'all';
    let q = query.q ?? '';
    let sort = query.sort ?? 'name';
    let historyFilter = query.product ?? '';

    root.innerHTML = `${pageHeader({
      title: 'مدیریت انبار',
      subtitle: 'موجودی، کمبود، تاریخ انقضا و پیشنهاد سفارش',
      actions: `${button({ label: 'ثبت سفارش خرید', variant: 'outline', iconName: 'truck', href: '#/purchases/new' })}${button({ label: 'افزودن محصول', iconName: 'plus', href: '#/products/new' })}`,
    })}
    <div data-summary></div>
    <div class="mt-4 md:mt-6 overflow-x-auto"><div data-tabs></div></div>
    <div data-body class="mt-4"></div>`;

    const summaryEl = root.querySelector('[data-summary]');
    const tabsEl = root.querySelector('[data-tabs]');
    const body = root.querySelector('[data-body]');

    const writeUrl = () => replaceQuery(path, { ...(tab !== 'all' ? { tab } : {}), ...(q ? { q } : {}), ...(sort !== 'name' ? { sort } : {}), ...(historyFilter ? { product: historyFilter } : {}) });

    const renderSummary = (state) => {
      const warnDays = state.settings.expiryWarnDays ?? 90;
      const low = lowStockProducts(state.products);
      const near = nearExpiryProducts(state.products, warnDays);
      const expired = expiredProducts(state.products);
      summaryEl.innerHTML = kpiStrip([
        statCard({ label: 'ارزش موجودی', value: moneyShort(inventoryValue(state.products)), sub: 'به قیمت خرید', iconName: 'banknote', tone: 'plum' }),
        statCard({ label: 'کل موجودی', value: `${num(state.products.reduce((a, p) => a + p.stock, 0))} واحد`, sub: `${num(state.products.length)} محصول`, iconName: 'box', tone: 'neutral' }),
        statCard({ label: 'کمبود موجودی', value: `${num(low.length)} محصول`, sub: `شامل ${num(low.filter((p) => p.stock <= 0).length)} ناموجود`, iconName: 'archive', tone: 'warning', href: '#/inventory?tab=low' }),
        statCard({ label: 'انقضا', value: `${num(near.length + expired.length)} محصول`, sub: `${num(expired.length)} منقضی · ${num(near.length)} نزدیک`, iconName: 'clock', tone: expired.length ? 'danger' : 'warning', href: '#/inventory?tab=expiry' }),
      ]);
    };

    const renderTabs = (state) => {
      const warnDays = state.settings.expiryWarnDays ?? 90;
      const counts = {
        all: state.products.length,
        low: lowStockProducts(state.products).length,
        expiry: nearExpiryProducts(state.products, warnDays).length,
        expired: expiredProducts(state.products).length,
        reorder: state.products.filter((p) => reorderSuggestion(p, state.sales).qty > 0).length,
        history: state.stockHistory.length,
      };
      tabsEl.innerHTML = tabs({ value: tab, items: TABS.map((t) => ({ ...t, count: counts[t.value] })) });
    };

    const stockCell = (p) => {
      const st = stockStatus(p);
      return `<div class="flex items-center gap-3"><span class="w-24">${progressBar(stockHealth(p), { tone: st.key === 'ok' ? 'success' : st.key === 'low' ? 'warning' : 'danger', size: 'sm' })}</span>${badge(`${num(p.stock)} ${p.unit ?? ''}`, st.tone, { dot: true })}</div>`;
    };
    const expiryCell = (p, warnDays) => {
      const e = expiryStatus(p, warnDays);
      if (e.key === 'none') return '—';
      return `<div class="flex flex-col items-start gap-1"><span class="tabular">${formatDate(p.expiry, { year: false })}</span>${e.key === 'expired' ? badge('منقضی‌شده', 'danger') : e.key === 'soon' ? badge(e.label, 'danger') : e.key === 'warn' ? badge(e.label, 'warning') : `<span class="text-xs text-sand-500">${e.label}</span>`}</div>`;
    };
    const actions = (p) =>
      `<span class="flex items-center justify-end gap-1">${iconButton('plus', { action: 'adjust', attrs: `data-id="${p.id}"`, label: 'تعدیل موجودی', size: 'sm', variant: 'plum' })}${iconButton('more-v', { action: 'row-menu', attrs: `data-id="${p.id}"`, label: 'عملیات', size: 'sm' })}</span>`;

    const productTable = (state, list, { showExpiry = true, extra = null } = {}) => {
      const warnDays = state.settings.expiryWarnDays ?? 90;
      const sorted = [...list].sort((a, b) => {
        if (sort === 'stock') return a.stock - b.stock;
        if (sort === 'expiry') return new Date(a.expiry ?? '2999') - new Date(b.expiry ?? '2999');
        return a.nameFa.localeCompare(b.nameFa, 'fa');
      });
      return `<div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card">${dataTable({
        columns: [
          { title: 'محصول', render: (p) => `<a href="#/products/${p.id}" class="flex items-center gap-3">${productThumb(p, 'size-11')}<span class="min-w-0"><span class="block max-w-56 truncate font-medium text-sand-900 hover:text-plum-700">${esc(p.nameFa)}</span><span class="block text-xs text-sand-500">${esc(brandById(p.brandId)?.nameFa ?? '')}</span></span></a>` },
          { title: 'دسته', hideBelow: 'xl', render: (p) => `<span class="text-sand-600">${esc(categoryById(p.categoryId)?.name ?? '')}</span>` },
          { title: 'موجودی', render: stockCell },
          { title: 'حداقل', className: 'tabular text-end', hideBelow: 'md', render: (p) => num(p.minStock) },
          ...(showExpiry ? [{ title: 'انقضا', hideBelow: 'lg', render: (p) => expiryCell(p, warnDays) }] : []),
          ...(extra ? [extra] : []),
          { title: '', render: actions, className: 'text-end' },
        ],
        rows: sorted,
        mobileCard: (p) =>
          mobileCard({
            title: p.nameFa,
            subtitle: brandById(p.brandId)?.nameFa,
            badges: stockStatus(p).key === 'ok' ? '' : badge(stockStatus(p).label, stockStatus(p).tone),
            rows: [['موجودی', `${num(p.stock)} ${p.unit ?? ''}`], ['حداقل', num(p.minStock)], ...(showExpiry ? [['انقضا', p.expiry ? formatDate(p.expiry, { year: false }) : '—']] : [])],
            trailing: `<div class="flex flex-col items-end gap-2">${showExpiry && expiryStatus(p, warnDays).key !== 'ok' && expiryStatus(p, warnDays).key !== 'none' ? badge(expiryStatus(p, warnDays).label, expiryStatus(p, warnDays).tone) : ''}<span class="flex gap-1">${iconButton('plus', { action: 'adjust', attrs: `data-id="${p.id}"`, label: 'تعدیل', size: 'sm', variant: 'plum' })}${iconButton('more-v', { action: 'row-menu', attrs: `data-id="${p.id}"`, label: 'عملیات', size: 'sm' })}</span></div>`,
            href: `#/products/${p.id}`,
            attrs: 'data-mobile-row',
          }),
      })}</div>`;
    };

    const renderBody = () => {
      const state = store.get();
      const warnDays = state.settings.expiryWarnDays ?? 90;
      const search = (placeholder) => `<div class="mb-3 flex flex-wrap items-center gap-2"><div class="min-w-0 flex-1 basis-56">${searchInput({ name: 'q', value: q, placeholder })}</div><div class="hidden w-44 md:block">${select({ name: 'sort', value: sort, options: [{ value: 'name', label: 'مرتب‌سازی: نام' }, { value: 'stock', label: 'مرتب‌سازی: کمترین موجودی' }, { value: 'expiry', label: 'مرتب‌سازی: نزدیک‌ترین انقضا' }], attrs: 'data-sort' })}</div></div>`;
      const filter = (list) => list.filter((p) => matchesSearch(q, p.nameFa, brandById(p.brandId)?.nameFa, p.barcode));

      if (tab === 'all') {
        body.innerHTML = `${search('جست‌وجوی محصول…')}${productTable(state, filter(state.products))}`;
      } else if (tab === 'low') {
        const low = filter(lowStockProducts(state.products));
        body.innerHTML = `${search('جست‌وجوی محصول…')}${
          low.length
            ? `${noticeLow(low.length)}${productTable(state, low, { extra: { title: 'پیشنهاد سفارش', hideBelow: 'lg', render: (p) => `<a href="#/purchases/new?items=${p.id}:${reorderSuggestion(p, state.sales).qty}" class="text-xs font-medium text-plum-700 hover:underline">${num(reorderSuggestion(p, state.sales).qty)} عدد</a>` } })}`
            : emptyState({ iconName: 'circle-check', title: 'کمبود موجودی وجود ندارد', text: 'همه محصولات بالاتر از حداقل موجودی هستند.', className: 'py-16' })
        }`;
      } else if (tab === 'expiry' || tab === 'expired') {
        const list = filter(tab === 'expiry' ? nearExpiryProducts(state.products, warnDays) : expiredProducts(state.products));
        body.innerHTML = `${search('جست‌وجوی محصول…')}${
          list.length
            ? `${tab === 'expired' ? `<div class="mb-3 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700 flex flex-wrap items-center justify-between gap-2"><span>${num(list.length)} محصول تاریخ انقضای گذشته دارد و قابل فروش نیست.</span><button type="button" data-action="write-off-all" class="cursor-pointer font-semibold underline underline-offset-4">خروج همه از موجودی</button></div>` : ''}${productTable(state, list, { extra: tab === 'expired' ? { title: '', render: (p) => `<button type="button" data-action="write-off" data-id="${p.id}" class="cursor-pointer text-xs font-medium text-danger-600 hover:underline">خروج از موجودی</button>`, className: 'text-end' } : { title: 'ارزش', hideBelow: 'lg', render: (p) => `<span class="tabular">${money(p.stock * p.purchasePrice)}</span>` } })}`
            : emptyState({ iconName: 'circle-check', title: tab === 'expired' ? 'محصول منقضی‌شده‌ای وجود ندارد' : 'محصول نزدیک به انقضایی وجود ندارد', className: 'py-16' })
        }`;
      } else if (tab === 'reorder') {
        const rows = state.products
          .map((p) => ({ p, r: reorderSuggestion(p, state.sales) }))
          .filter(({ p, r }) => r.qty > 0 && matchesSearch(q, p.nameFa, brandById(p.brandId)?.nameFa))
          .sort((a, b) => b.r.qty * b.p.purchasePrice - a.r.qty * a.p.purchasePrice);
        const totalCost = rows.reduce((a, { p, r }) => a + r.qty * p.purchasePrice, 0);
        body.innerHTML = `${search('جست‌وجوی محصول…')}${
          rows.length
            ? `<div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-plum-50 px-4 py-3 text-sm text-plum-800"><span>بر اساس فروش ۳۰ روز اخیر، <strong>${num(rows.length)} محصول</strong> نیاز به سفارش مجدد دارند.</span><span class="font-semibold">ارزش تقریبی: ${money(totalCost)}</span></div>
              <div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card">${dataTable({
                columns: [
                  { title: 'محصول', render: ({ p }) => `<a href="#/products/${p.id}" class="flex items-center gap-3">${productThumb(p, 'size-11')}<span class="min-w-0"><span class="block max-w-56 truncate font-medium text-sand-900">${esc(p.nameFa)}</span><span class="block text-xs text-sand-500">${esc(brandById(p.brandId)?.nameFa ?? '')}</span></span></a>` },
                  { title: 'فروش روزانه', className: 'tabular', hideBelow: 'md', render: ({ r }) => `${dec(r.velocity)} عدد` },
                  { title: 'موجودی فعلی', render: ({ p }) => badge(`${num(p.stock)} ${p.unit ?? ''}`, stockStatus(p).tone, { dot: true }) },
                  { title: 'پیشنهاد سفارش', render: ({ r }) => `<span class="font-semibold tabular text-plum-700">${num(r.qty)} عدد</span>` },
                  { title: 'هزینه تقریبی', className: 'tabular text-end', hideBelow: 'lg', render: ({ p, r }) => money(r.qty * p.purchasePrice) },
                  { title: '', render: ({ p, r }) => `<button type="button" data-action="order" data-id="${p.id}" data-qty="${r.qty}" class="cursor-pointer text-xs font-medium text-plum-700 hover:underline">ثبت سفارش</button>`, className: 'text-end' },
                ],
                rows,
                mobileCard: ({ p, r }) => mobileCard({ title: p.nameFa, subtitle: brandById(p.brandId)?.nameFa, rows: [['موجودی', `${num(p.stock)} ${p.unit ?? ''}`], ['پیشنهاد', `${num(r.qty)} عدد`], ['هزینه', money(r.qty * p.purchasePrice)]], trailing: `<button type="button" data-action="order" data-id="${p.id}" data-qty="${r.qty}" class="h-9 cursor-pointer rounded-lg bg-plum-50 px-3 text-xs font-medium text-plum-700">ثبت سفارش</button>`, href: `#/products/${p.id}` }),
              })}</div>
              <div class="mt-3 flex justify-end"><a href="#/purchases/new?items=${rows.map(({ p, r }) => `${p.id}:${r.qty}`).join(',')}" class="inline-flex h-11 items-center gap-2 rounded-lg bg-plum-700 px-4 text-sm font-medium text-white hover:bg-plum-800">${icon('truck', 'size-[18px]')}ثبت سفارش برای همه (${money(totalCost)})</a></div>`
            : emptyState({ iconName: 'circle-check', title: 'همه محصولات موجودی کافی دارند', className: 'py-16' })
        }`;
      } else {
        // history
        const productId = historyFilter ? Number(historyFilter) : null;
        const items = state.stockHistory
          .filter((h) => !productId || h.productId === productId)
          .slice(0, 200);
        const groups = new Map();
        items.forEach((h) => {
          const key = formatDate(h.date);
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(h);
        });
        body.innerHTML = `<div class="mb-3 flex flex-wrap items-center gap-2">
            <div class="min-w-0 flex-1 basis-56">${select({ name: 'product', value: historyFilter, placeholder: 'همه محصولات', options: state.products.map((p) => ({ value: String(p.id), label: p.nameFa })), attrs: 'data-history-product' })}</div>
            <span class="text-xs text-sand-500">${num(items.length)} آخرین تغییر</span>
          </div>
          ${
            items.length
              ? `<div class="space-y-4">${[...groups.entries()]
                  .map(
                    ([day, list]) => `<section class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card">
                      <header class="bg-sand-50 px-4 py-2 text-xs font-semibold text-sand-600">${day}</header>
                      <ul class="divide-y divide-sand-100">${list
                        .map((h) => {
                          const t = HISTORY_TYPE[h.type] ?? HISTORY_TYPE.initial;
                          const p = state.products.find((x) => x.id === h.productId);
                          const positive = h.delta > 0;
                          return `<li class="flex items-center gap-3 px-4 py-3">
                            ${p ? productThumb(p, 'size-11') : iconTileBox()}
                            <div class="min-w-0 flex-1">
                              <div class="flex flex-wrap items-center gap-x-2 text-sm"><a href="#/products/${h.productId}" class="truncate font-medium text-sand-900 hover:text-plum-700">${esc(p?.nameFa ?? 'محصول حذف‌شده')}</a><span class="text-xs text-sand-500">${t.label}${h.variant ? ` · ${esc(h.variant)}` : ''}</span></div>
                              <div class="text-xs text-sand-500">${formatDateTime(h.date)} · موجودی: ${num(h.qtyAfter)}${h.ref ? ` · ${h.type === 'sale' ? 'فاکتور' : 'سفارش'} ${toFa(h.ref)}` : ''}${h.note ? ` · ${esc(h.note)}` : ''}</div>
                            </div>
                            <span class="shrink-0 text-sm font-semibold tabular ${positive ? 'text-success-600' : 'text-danger-600'}">${positive ? '+' : '−'}${num(Math.abs(h.delta))}</span>
                          </li>`;
                        })
                        .join('')}</ul>
                    </section>`
                  )
                  .join('')}</div>`
              : emptyState({ iconName: 'history', title: 'تاریخچه‌ای ثبت نشده', className: 'py-16' })
          }`;
      }
    };

    const noticeLow = (n) => `<div class="mb-3 rounded-xl bg-warning-50 px-4 py-3 text-sm text-warning-700">${num(n)} محصول در سطح هشدار است. برای هر محصول می‌توانید سفارش مجدد ثبت کنید.</div>`;
    const iconTileBox = () => `<span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-sand-100 text-sand-400">${icon('box', 'size-5')}</span>`;

    const render = () => {
      writeUrl();
      const state = store.get();
      renderSummary(state);
      renderTabs(state);
      renderBody();
      body.querySelector('[data-sort]')?.addEventListener('change', (e) => {
        sort = e.target.value;
        render();
      });
      body.querySelector('[data-history-product]')?.addEventListener('change', (e) => {
        historyFilter = e.target.value;
        render();
      });
    };

    let timer = null;
    const onInput = (e) => {
      if (!e.target.matches('input[name="q"]')) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        q = e.target.value.trim();
        render();
        const input = body.querySelector('input[name="q"]');
        input?.focus();
        if (input) input.setSelectionRange(input.value.length, input.value.length);
      }, 220);
    };
    root.addEventListener('input', onInput);

    const writeOff = async (ids) => {
      const state = store.get();
      const products = ids.map((id) => state.products.find((p) => p.id === id)).filter((p) => p && p.stock > 0);
      if (!products.length) return toast('موجودی این محصول صفر است', 'info');
      const ok = await confirmDialog({ title: 'خروج از موجودی', text: `موجودی ${num(products.length)} محصول منقضی‌شده صفر می‌شود و در تاریخچه با عنوان «خروج کالای منقضی» ثبت می‌گردد.`, confirmLabel: 'ثبت خروج', tone: 'danger', iconName: 'trash' });
      if (!ok) return;
      products.forEach((p, i) => setTimeout(() => adjustStock(store, { productId: p.id, delta: -p.stock, note: 'خروج کالای منقضی‌شده' }), i * 20));
      toast('خروج کالای منقضی‌شده ثبت شد', 'success');
    };

    const unbind = bindActions(document.getElementById('app'), {
      tab: (e, t) => {
        tab = t.dataset.value;
        render();
      },
      adjust: (e, t) => {
        const p = store.get().products.find((x) => x.id === Number(t.dataset.id));
        if (p) openAdjustStock(store, p);
      },
      'write-off': (e, t) => writeOff([Number(t.dataset.id)]),
      'write-off-all': () => writeOff(expiredProducts(store.get().products).map((p) => p.id)),
      order: (e, t) => (location.hash = `#/purchases/new?items=${t.dataset.id}:${t.dataset.qty}`),
      'row-menu': (e, t) => {
        const p = store.get().products.find((x) => x.id === Number(t.dataset.id));
        if (!p) return;
        openMenu(t, [
          { label: 'مشاهده جزئیات', iconName: 'eye', href: `#/products/${p.id}` },
          { label: 'تعدیل موجودی', iconName: 'archive', onClick: () => openAdjustStock(store, p) },
          { label: 'ثبت سفارش خرید', iconName: 'truck', href: `#/purchases/new?items=${p.id}:${reorderSuggestion(p, store.get().sales).qty || p.minStock}` },
          ...(expiredProducts([p]).length ? [{ label: 'خروج از موجودی', iconName: 'trash', tone: 'danger', onClick: () => writeOff([p.id]) }] : []),
        ]);
      },
      'clear-search': () => {
        q = '';
        render();
      },
    });

    render();
    return {
      cleanup: () => {
        unbind();
        root.removeEventListener('input', onInput);
      },
    };
  },
};
