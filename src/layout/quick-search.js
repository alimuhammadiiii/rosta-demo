// Quick search: products (name, brand, barcode), customers and pages — shared by the
// desktop header field and the full-screen mobile search.

import { icon } from '../ui/icons.js';
import { esc, on } from '../core/dom.js';
import { matchesSearch, money, num, formatMobile } from '../core/format.js';
import { productThumb } from '../ui/product.js';
import { avatar, badge } from '../ui/primitives.js';
import { brandById } from '../data/catalog.js';
import { customerGroupLabel, customerGroupTone, stockStatus } from '../core/domain.js';
import { NAV } from './shell.js';

function computeResults(state, rawQuery) {
  const q = rawQuery.trim();
  if (!q) {
    return {
      hint: true,
      products: [...state.products].sort((a, b) => b.popularity - a.popularity).slice(0, 4),
      customers: [],
      pages: NAV.slice(0, 5),
      query: q,
    };
  }
  const products = state.products
    .filter((p) => matchesSearch(q, p.nameFa, p.nameEn, brandById(p.brandId)?.nameFa, brandById(p.brandId)?.nameEn, p.barcode, p.slug))
    .slice(0, 6);
  const customers = state.customers.filter((c) => matchesSearch(q, c.name, c.mobile)).slice(0, 4);
  const pages = NAV.filter((n) => matchesSearch(q, n.label)).slice(0, 3);
  return { hint: false, products, customers, pages, query: q };
}

function renderResults(r) {
  if (!r.hint && !r.products.length && !r.customers.length && !r.pages.length) {
    return `<div class="px-4 py-10 text-center"><div class="text-sm font-medium text-sand-800">نتیجه‌ای پیدا نشد</div><div class="mt-1 text-xs text-sand-500">نام محصول، برند، بارکد یا نام مشتری را امتحان کنید.</div></div>`;
  }
  const section = (title, inner) =>
    inner
      ? `<div class="py-1"><div class="px-4 pt-2 pb-1 text-xs font-semibold tracking-wide text-sand-400">${title}</div><div class="divide-y divide-sand-100">${inner}</div></div>`
      : '';

  const products = r.products
    .map((p) => {
      const st = stockStatus(p);
      return `<a href="#/products/${p.id}" class="flex items-center gap-3 px-4 py-2.5 transition hover:bg-sand-50">
        ${productThumb(p, 'size-12')}
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-medium text-sand-900">${esc(p.nameFa)}</div>
          <div class="truncate text-xs text-sand-500">${esc(brandById(p.brandId)?.nameFa ?? '')} • ${esc(p.size)}</div>
        </div>
        <div class="shrink-0 text-end">
          <div class="text-sm font-semibold tabular text-sand-900">${money(p.salePrice)}</div>
          ${st.key === 'ok' ? `<div class="text-xs tabular text-sand-500">موجودی ${num(p.stock)}</div>` : badge(st.label, st.tone)}
        </div>
      </a>`;
    })
    .join('');

  const customers = r.customers
    .map(
      (c) => `<a href="#/customers/${c.id}" class="flex items-center gap-3 px-4 py-2.5 transition hover:bg-sand-50">
        ${avatar(c.name, { size: 'sm' })}
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-medium text-sand-900">${esc(c.name)}</div>
          <div class="truncate text-xs tabular text-sand-500">${formatMobile(c.mobile)}</div>
        </div>
        ${badge(customerGroupLabel(c.group).replace('مشتریان ', ''), customerGroupTone(c.group))}
      </a>`
    )
    .join('');

  const pages = r.pages
    .map(
      (n) => `<a href="#${n.path}" class="flex items-center gap-3 px-4 py-2.5 transition hover:bg-sand-50">
        <span class="flex size-9 items-center justify-center rounded-lg bg-plum-50 text-plum-600">${icon(n.iconName, 'size-[18px]')}</span>
        <span class="flex-1 text-sm font-medium text-sand-800">${esc(n.label)}</span>
        ${icon('chevron-left', 'size-4 text-sand-400')}
      </a>`
    )
    .join('');

  const all = r.hint
    ? `<a href="#/products" class="flex items-center justify-center gap-1 border-t border-sand-200 py-3 text-xs font-medium text-plum-700 hover:bg-sand-50">مشاهده همه محصولات</a>`
    : `<a href="#/products?q=${encodeURIComponent(r.query)}" class="flex items-center justify-center gap-1 border-t border-sand-200 py-3 text-xs font-medium text-plum-700 hover:bg-sand-50">مشاهده همه نتایج در محصولات</a>`;

  return `${section('محصولات', products)}${section('مشتریان', customers)}${section('صفحات', pages)}${all}`;
}

/**
 * Mounts the search component into `host`.
 * variant 'desktop': inline field with dropdown. 'mobile': stacked full-screen list.
 */
export function mountQuickSearch(host, { store, variant = 'desktop', onClose } = {}) {
  const mobile = variant === 'mobile';
  host.innerHTML = `<div class="relative" data-qs>
    <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-4 text-sand-400">${icon('search', 'size-[18px]')}</span>
    <input type="search" data-qs-input placeholder="جست‌وجوی محصول، مشتری، بارکد…" autocomplete="off" data-autofocus
      class="${mobile ? 'h-14' : 'h-10'} w-full rounded-full border border-sand-300 bg-white ps-11 ${mobile ? 'pe-4' : 'pe-12'} text-sm text-sand-900 shadow-soft transition placeholder:text-sand-400 hover:border-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
    ${
      mobile
        ? ''
        : `<kbd class="pointer-events-none absolute inset-y-0 end-3 hidden items-center gap-0.5 text-[11px] text-sand-400 lg:flex"><span class="rounded-md border border-sand-200 bg-sand-50 px-1.5 py-0.5">Ctrl</span><span class="rounded-md border border-sand-200 bg-sand-50 px-1.5 py-0.5">K</span></kbd>`
    }
    <div data-qs-panel class="${mobile ? 'mt-3' : 'absolute inset-x-0 top-full mt-2 z-50 overflow-hidden rounded-xl border border-sand-200 bg-white shadow-pop'} hidden"></div>
  </div>`;

  const root = host.firstElementChild;
  const input = root.querySelector('[data-qs-input]');
  const panel = root.querySelector('[data-qs-panel]');
  let timer = null;
  let active = -1;
  let items = [];

  const render = () => {
    const r = computeResults(store.get(), input.value);
    panel.innerHTML = renderResults(r);
    panel.classList.toggle('hidden', !mobile && document.activeElement !== input);
    items = Array.from(panel.querySelectorAll('a[href]'));
    active = -1;
  };

  const setActive = (index) => {
    active = index;
    items.forEach((a, i) => a.classList.toggle('bg-plum-50', i === index));
    items[index]?.scrollIntoView({ block: 'nearest' });
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(render, 110);
  });
  input.addEventListener('focus', () => {
    render();
    if (!mobile) panel.classList.remove('hidden');
  });
  input.addEventListener('blur', () => {
    if (!mobile) setTimeout(() => panel.classList.add('hidden'), 150);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setActive((active + 1) % items.length); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setActive((active - 1 + items.length) % items.length); }
    else if (e.key === 'Enter') {
      if (active >= 0 && items[active]) items[active].click();
      else if (!mobile) { location.hash = `#/products?q=${encodeURIComponent(input.value.trim())}`; input.blur(); }
      e.preventDefault();
    } else if (e.key === 'Escape') {
      input.value = '';
      render();
      if (mobile && onClose) onClose();
      else input.blur();
    }
  });
  panel.addEventListener('click', (e) => {
    if (e.target.closest('a[href]') && onClose) setTimeout(onClose, 0);
  });

  render();
  return { input, focus: () => input.focus() };
}
