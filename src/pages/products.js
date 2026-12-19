// Products catalogue: search, filters, grid / list views, row actions.

import { pageHeader, button, iconButton, badge, emptyState, segmented } from '../ui/primitives.js';
import { searchInput, select } from '../ui/form.js';
import { productCard, productRow, productThumb } from '../ui/product.js';
import { dataTable } from '../ui/table.js';
import { openModal, openMenu, confirmDialog, toast } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, num, dec, matchesSearch, percent } from '../core/format.js';
import { stockStatus, expiryStatus, isNearExpiry, isExpired, marginPercent, dailyVelocity } from '../core/domain.js';
import { brands, categories, brandById, categoryById } from '../data/catalog.js';
import { deleteProduct, adjustStock } from '../core/actions.js';
import { replaceQuery } from '../core/router.js';
import { formatDate } from '../core/jalali.js';

const STOCK_OPTIONS = [
  { value: 'ok', label: 'موجود' },
  { value: 'low', label: 'کم‌موجودی' },
  { value: 'out', label: 'ناموجود' },
];
const EXPIRY_OPTIONS = [
  { value: 'soon', label: 'نزدیک انقضا' },
  { value: 'expired', label: 'منقضی‌شده' },
];
const SORT_OPTIONS = [
  { value: 'popularity', label: 'پرفروش‌ترین' },
  { value: 'name', label: 'نام (الف تا ی)' },
  { value: 'price-asc', label: 'ارزان‌ترین' },
  { value: 'price-desc', label: 'گران‌ترین' },
  { value: 'stock-asc', label: 'کمترین موجودی' },
  { value: 'expiry', label: 'نزدیک‌ترین انقضا' },
  { value: 'margin', label: 'بیشترین سود' },
];
const VIEW_OPTIONS = [
  { value: 'grid', label: 'کارت', iconName: 'grid' },
  { value: 'list', label: 'فهرست', iconName: 'list' },
];

const readState = (q, defaultView) => ({
  q: q.q ?? '',
  brand: (q.brand ?? '').split(',').filter(Boolean),
  category: (q.category ?? '').split(',').filter(Boolean),
  stock: q.stock ?? '',
  expiry: q.expiry ?? '',
  sort: SORT_OPTIONS.some((o) => o.value === q.sort) ? q.sort : 'popularity',
  view: q.view === 'list' || q.view === 'grid' ? q.view : defaultView ?? 'grid',
});

const writeUrl = (path, f) =>
  replaceQuery(path, {
    ...(f.q ? { q: f.q } : {}),
    ...(f.brand.length ? { brand: f.brand.join(',') } : {}),
    ...(f.category.length ? { category: f.category.join(',') } : {}),
    ...(f.stock ? { stock: f.stock } : {}),
    ...(f.expiry ? { expiry: f.expiry } : {}),
    ...(f.sort !== 'popularity' ? { sort: f.sort } : {}),
    ...(f.view !== 'grid' ? { view: f.view } : {}),
  });

function applyFilters(state, f) {
  const warnDays = state.settings.expiryWarnDays ?? 90;
  let list = state.products.filter((p) => {
    const brand = brandById(p.brandId);
    if (f.q && !matchesSearch(f.q, p.nameFa, p.nameEn, brand?.nameFa, brand?.nameEn, p.barcode)) return false;
    if (f.brand.length && !f.brand.includes(p.brandId)) return false;
    if (f.category.length && !f.category.includes(p.categoryId)) return false;
    if (f.stock === 'ok' && p.stock <= p.minStock) return false;
    if (f.stock === 'low' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
    if (f.stock === 'out' && p.stock > 0) return false;
    if (f.expiry === 'soon' && !isNearExpiry(p, warnDays)) return false;
    if (f.expiry === 'expired' && !isExpired(p)) return false;
    return true;
  });
  const collator = new Intl.Collator('fa');
  const sorters = {
    popularity: (a, b) => b.popularity - a.popularity,
    name: (a, b) => collator.compare(a.nameFa, b.nameFa),
    'price-asc': (a, b) => a.salePrice - b.salePrice,
    'price-desc': (a, b) => b.salePrice - a.salePrice,
    'stock-asc': (a, b) => a.stock - b.stock,
    expiry: (a, b) => new Date(a.expiry ?? '2999-01-01') - new Date(b.expiry ?? '2999-01-01'),
    margin: (a, b) => marginPercent(b) - marginPercent(a),
  };
  return list.sort(sorters[f.sort] ?? sorters.popularity);
}

const chip = (label, key, value) =>
  `<button type="button" data-action="remove-filter" data-key="${key}" data-value="${esc(value)}" class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-plum-50 ps-3 pe-2 text-xs font-medium text-plum-700 transition hover:bg-plum-100">${esc(label)}${icon('x', 'size-3.5')}</button>`;

export default {
  render({ store, root, query, path }) {
    const state = store.get();
    let f = readState(query, state.ui.viewMode);
    const activeCount = f.brand.length + f.category.length + (f.stock ? 1 : 0) + (f.expiry ? 1 : 0);

    root.innerHTML = `${pageHeader({
      title: 'محصولات',
      subtitle: `${num(state.products.length)} محصول · ${num(brands.length)} برند · ${num(categories.length)} دسته‌بندی`,
      actions: button({ label: 'محصول جدید', iconName: 'plus', href: '#/products/new' }),
    })}
    <div class="flex flex-wrap items-center gap-2">
      <div class="min-w-0 flex-1 basis-56">${searchInput({ name: 'q', value: f.q, placeholder: 'نام محصول، برند یا بارکد…' })}</div>
      <span class="relative">
        ${iconButton('sliders', { action: 'open-filters', label: 'فیلترها', variant: 'outline' })}
        ${activeCount ? `<span class="pointer-events-none absolute -top-1 -end-1 flex size-5 items-center justify-center rounded-full bg-plum-700 text-[11px] font-bold text-white">${num(activeCount)}</span>` : ''}
      </span>
      <div class="hidden md:block">${segmented({ name: 'view', value: f.view, options: VIEW_OPTIONS, attrs: 'data-view-seg' })}</div>
    </div>
    <div class="no-scrollbar mt-2 flex items-center gap-2 overflow-x-auto" data-chips></div>
    <div data-results class="mt-3 md:mt-4"></div>`;

    const results = root.querySelector('[data-results]');
    const chipsEl = root.querySelector('[data-chips]');
    const searchEl = root.querySelector('input[name="q"]');

    const renderChips = () => {
      const items = [];
      if (f.q) items.push(chip(`جست‌وجو: ${f.q}`, 'q', ''));
      f.brand.forEach((b) => items.push(chip(brandById(b)?.nameFa ?? b, 'brand', b)));
      f.category.forEach((c) => items.push(chip(categoryById(c)?.name ?? c, 'category', c)));
      if (f.stock) items.push(chip(STOCK_OPTIONS.find((o) => o.value === f.stock)?.label ?? f.stock, 'stock', ''));
      if (f.expiry) items.push(chip(EXPIRY_OPTIONS.find((o) => o.value === f.expiry)?.label ?? f.expiry, 'expiry', ''));
      if (f.sort !== 'popularity') items.push(chip(`مرتب‌سازی: ${SORT_OPTIONS.find((o) => o.value === f.sort)?.label}`, 'sort', ''));
      chipsEl.innerHTML = items.join('');
      chipsEl.classList.toggle('hidden', !items.length);
    };

    const renderResults = () => {
      const s = store.get();
      const list = applyFilters(s, f);
      const warnDays = s.settings.expiryWarnDays ?? 90;
      if (!list.length) {
        results.innerHTML = `<div class="overflow-hidden rounded-xl border border-sand-200 bg-white">${emptyState({
          iconName: 'search',
          title: 'محصولی با این مشخصات پیدا نشد',
          text: 'عبارت جست‌وجو یا فیلترها را تغییر دهید.',
          action: button({ label: 'پاک کردن فیلترها', variant: 'secondary', iconName: 'x', action: 'clear-filters' }),
        })}</div>`;
        return;
      }

      const head = `<div class="mb-3 flex items-center justify-between gap-3">
        <div class="text-sm text-sand-600"><span class="font-semibold text-sand-900">${num(list.length)}</span> محصول</div>
        <div class="flex items-center gap-2">
          <div class="md:hidden">${segmented({ name: 'view', value: f.view, options: VIEW_OPTIONS, attrs: 'data-view-seg' })}</div>
          <div class="hidden w-48 md:block">${select({ name: 'sort', value: f.sort, options: SORT_OPTIONS, attrs: 'data-sort' })}</div>
        </div>
      </div>`;

      if (f.view === 'grid') {
        results.innerHTML = `${head}<div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">${list
          .map((p) => productCard(p, { brandName: brandById(p.brandId)?.nameFa, categoryName: categoryById(p.categoryId)?.name }))
          .join('')}</div>`;
        return;
      }

      const menuButton = (p) => `<span class="flex items-center gap-1">${iconButton('more-v', { action: 'row-menu', attrs: `data-id="${p.id}"`, label: 'عملیات', size: 'sm' })}</span>`;
      results.innerHTML = `${head}<div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card">${dataTable({
        columns: [
          {
            title: 'محصول',
            render: (p) => `<a href="#/products/${p.id}" class="flex items-center gap-3">${productThumb(p, 'size-11')}<span class="min-w-0"><span class="block max-w-56 truncate font-medium text-sand-900 hover:text-plum-700">${esc(p.nameFa)}</span><span class="block text-xs text-sand-500">${esc(p.size)}</span></span></a>`,
          },
          { title: 'برند', render: (p) => esc(brandById(p.brandId)?.nameFa ?? ''), className: 'text-sand-600' },
          { title: 'قیمت خرید', render: (p) => `<span class="tabular">${money(p.purchasePrice)}</span>`, className: 'text-end', hideBelow: 'lg' },
          { title: 'قیمت فروش', render: (p) => `<span class="font-semibold tabular">${money(p.salePrice)}</span>`, className: 'text-end' },
          { title: 'سود', render: (p) => badge(percent(marginPercent(p)), 'plum'), hideBelow: 'xl', className: 'text-end' },
          { title: 'موجودی', render: (p) => badge(stockStatus(p).label, stockStatus(p).tone, { dot: true }) },
          { title: 'انقضا', hideBelow: 'lg', render: (p) => `<span class="tabular">${formatDate(p.expiry, { year: false })}</span> ${expiryStatus(p, warnDays).key === 'expired' ? badge('منقضی', 'danger') : expiryStatus(p, warnDays).key !== 'ok' && expiryStatus(p, warnDays).key !== 'none' ? badge(expiryStatus(p, warnDays).label, 'warning') : ''}` },
          { title: '', render: (p) => menuButton(p), className: 'text-end w-12' },
        ],
        rows: list,
        mobileCard: (p) => productRow(p, { brandName: brandById(p.brandId)?.nameFa, href: `#/products/${p.id}`, attrs: '', trailing: menuButton(p) }),
      })}</div>`;
    };

    const sync = () => {
      writeUrl(path, f);
      renderChips();
      renderResults();
      const sortSel = results.querySelector('[data-sort]');
      if (sortSel) sortSel.addEventListener('change', () => apply({ sort: sortSel.value }));
    };

    const apply = (patch) => {
      f = { ...f, ...patch };
      if (patch.q !== undefined && searchEl.value !== f.q) searchEl.value = f.q;
      if ('view' in patch) store.update('ui', (ui) => ({ ...ui, viewMode: f.view }));
      sync();
    };

    let timer = null;
    const onSearch = () => {
      clearTimeout(timer);
      timer = setTimeout(() => apply({ q: searchEl.value.trim() }), 220);
    };
    searchEl.addEventListener('input', onSearch);

    const openFilters = () => {
      const group = (key, options, selected) =>
        `<div class="flex flex-wrap gap-2">${options
          .map((o) => `<button type="button" data-filter="${key}" data-value="${esc(o.value)}" aria-pressed="${selected.includes(o.value)}" class="h-9 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition ${selected.includes(o.value) ? 'border-plum-700 bg-plum-700 text-white' : 'border-sand-300 bg-white text-sand-700 hover:border-sand-400'}">${esc(o.label)}</button>`)
          .join('')}</div>`;
      const m = openModal({
        title: 'فیلتر محصولات',
        size: 'sm',
        body: `<div class="space-y-5">
          <div><div class="mb-2 text-sm font-semibold text-sand-900">برند</div>${group('brand', brands.map((b) => ({ value: b.id, label: b.nameFa })), f.brand)}</div>
          <div><div class="mb-2 text-sm font-semibold text-sand-900">دسته‌بندی</div>${group('category', categories.map((c) => ({ value: c.id, label: c.name })), f.category)}</div>
          <div><div class="mb-2 text-sm font-semibold text-sand-900">وضعیت موجودی</div>${group('stock', STOCK_OPTIONS, f.stock ? [f.stock] : [])}</div>
          <div><div class="mb-2 text-sm font-semibold text-sand-900">تاریخ انقضا</div>${group('expiry', EXPIRY_OPTIONS, f.expiry ? [f.expiry] : [])}</div>
          ${select({ label: 'مرتب‌سازی', name: 'sort', value: f.sort, options: SORT_OPTIONS })}
        </div>`,
        footer: `${button({ label: 'پاک کردن', variant: 'ghost', action: 'filters-clear' })}${button({ label: 'نمایش نتایج', action: 'filters-apply', iconName: 'check', className: 'flex-1' })}`,
      });
      on(m.body, 'click', '[data-filter]', (e, t) => {
        const key = t.dataset.filter;
        const single = key === 'stock' || key === 'expiry';
        const was = t.getAttribute('aria-pressed') === 'true';
        const setActive = (b, value) => {
          b.setAttribute('aria-pressed', String(value));
          b.classList.toggle('border-plum-700', value);
          b.classList.toggle('bg-plum-700', value);
          b.classList.toggle('text-white', value);
          b.classList.toggle('border-sand-300', !value);
          b.classList.toggle('bg-white', !value);
          b.classList.toggle('text-sand-700', !value);
          b.classList.toggle('hover:border-sand-400', !value);
        };
        if (single) m.body.querySelectorAll(`[data-filter="${key}"]`).forEach((b) => setActive(b, false));
        setActive(t, !was);
      });
      const collect = () => {
        const next = { brand: [], category: [], stock: '', expiry: '', sort: m.body.querySelector('select[name="sort"]')?.value ?? f.sort };
        m.body.querySelectorAll('[data-filter][aria-pressed="true"]').forEach((b) => {
          const key = b.dataset.filter;
          if (key === 'brand' || key === 'category') next[key].push(b.dataset.value);
          else next[key] = b.dataset.value;
        });
        return next;
      };
      on(m.wrap, 'click', '[data-action="filters-apply"]', () => {
        apply(collect());
        m.close();
      });
      on(m.wrap, 'click', '[data-action="filters-clear"]', () => {
        apply({ brand: [], category: [], stock: '', expiry: '', sort: 'popularity' });
        m.close();
      });
    };

    const rowMenu = (e, t) => {
      const id = Number(t.dataset.id);
      const p = store.get().products.find((x) => x.id === id);
      if (!p) return;
      openMenu(
        t,
        [
          { label: 'مشاهده جزئیات', iconName: 'eye', href: `#/products/${p.id}` },
          { label: 'افزودن به فروش', iconName: 'cart', href: `#/sales/new?product=${p.id}` },
          {
            label: 'تعدیل موجودی',
            iconName: 'archive',
            onClick: () => {
              const m = openModal({
                title: 'تعدیل موجودی',
                size: 'xs',
                body: `<div class="space-y-4">${productRow(p, { brandName: brandById(p.brandId)?.nameFa })}${select({ label: 'نوع تغییر', name: 'kind', options: [{ value: 'in', label: 'افزایش (خرید، مرجوعی…)' }, { value: 'out', label: 'کاهش (شکسته، مصرف، خطا…)' }] })}${'<input type="number" name="qty" min="1" value="1" class="h-11 w-full rounded-lg border border-sand-300 px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" placeholder="تعداد" data-autofocus />'}<input type="text" name="note" class="h-11 w-full rounded-lg border border-sand-300 px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" placeholder="دلیل (اختیاری)" /></div>`,
                footer: `${button({ label: 'انصراف', variant: 'outline', action: 'layer-close' })}${button({ label: 'ثبت تغییر', action: 'adjust-save', iconName: 'check' })}`,
              });
              on(m.wrap, 'click', '[data-action="adjust-save"]', () => {
                const qty = Math.max(1, parseInt(m.body.querySelector('[name="qty"]').value, 10) || 0);
                if (!qty) return toast('تعداد معتبر وارد کنید', 'warning');
                const dir = m.body.querySelector('[name="kind"]').value === 'out' ? -1 : 1;
                const note = m.body.querySelector('[name="note"]').value.trim();
                adjustStock(store, { productId: p.id, delta: dir * qty, note: note || (dir > 0 ? 'افزایش دستی موجودی' : 'کاهش دستی موجودی') });
                m.close();
                toast(dir > 0 ? `${num(qty)} عدد به موجودی اضافه شد` : `${num(qty)} عدد از موجودی کم شد`, 'success');
              });
            },
          },
          { label: 'ویرایش', iconName: 'pencil', href: `#/products/${p.id}/edit` },
          {
            label: 'حذف',
            iconName: 'trash',
            tone: 'danger',
            onClick: async () => {
              const ok = await confirmDialog({ title: 'حذف محصول', text: `«${esc(p.nameFa)}» از فهرست محصولات حذف می‌شود. سوابق فروش آن باقی می‌ماند.`, confirmLabel: 'حذف محصول' });
              if (!ok) return;
              deleteProduct(store, p.id);
              toast('محصول حذف شد', 'info');
            },
          },
        ],
        { title: 'عملیات محصول' }
      );
    };

    sync();
    return {
      cleanup: bindActions(document.getElementById('app'), {
        segment: (e, t) => t.closest('[data-view-seg]') && apply({ view: t.dataset.value }),
        'clear-search': () => apply({ q: '' }),
        'clear-filters': () => apply({ q: '', brand: [], category: [], stock: '', expiry: '', sort: 'popularity' }),
        'open-filters': () => openFilters(),
        'row-menu': rowMenu,
        'remove-filter': (e, t) => {
          const { key, value } = t.dataset;
          if (key === 'q') apply({ q: '' });
          else if (key === 'brand' || key === 'category') apply({ [key]: f[key].filter((v) => v !== value) });
          else apply({ [key]: '' });
        },
      }),
    };
  },
};
