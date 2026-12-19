// Product image resolution with a designed placeholder fallback and product cards.
import { esc } from '../core/dom.js';
import { badge } from './primitives.js';
import { icon } from './icons.js';
import { money, num } from '../core/format.js';
import { stockStatus, expiryStatus } from '../core/domain.js';
import { availableImages } from '../data/images.js';

const BASE = import.meta.env.BASE_URL || './';

const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f8f4f6"/><circle cx="200" cy="206" r="96" fill="#f1e7ec"/><g fill="none" stroke="#d9a8c3" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><rect x="170" y="160" width="60" height="104" rx="14"/><rect x="183" y="130" width="34" height="24" rx="6"/></g></svg>`
)}`;

export const placeholderImage = () => PLACEHOLDER;

export function productImage(product) {
  return product?.slug && availableImages.has(product.slug) ? `${BASE}images/products/${product.slug}.jpg` : PLACEHOLDER;
}

export const productImg = (product, cls = 'size-full object-contain p-3') =>
  `<img src="${productImage(product)}" alt="${esc(product?.nameFa ?? '')}" loading="lazy" decoding="async" class="${cls}" data-fallback="1" />`;

/** Square image tile used in lists, carts and search results. */
export function productThumb(product, size = 'size-14') {
  return `<span class="inline-flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-sand-200 bg-white">${productImg(product, 'size-full object-contain p-1.5')}</span>`;
}

/** Grid card for the catalogue. */
export function productCard(product, { brandName, categoryName } = {}) {
  const stock = stockStatus(product);
  const exp = expiryStatus(product);
  const expBadge =
    exp.key === 'expired' || exp.key === 'soon'
      ? badge(exp.label, 'danger')
      : exp.key === 'warn'
        ? badge(exp.label, 'warning')
        : '';
  const stockBadge = stock.key === 'out' ? badge('ناموجود', 'danger') : stock.key === 'low' ? badge('کم‌موجودی', 'warning') : '';
  return `<a href="#/products/${product.id}" class="group flex h-full flex-col overflow-hidden rounded-xl border border-sand-200 bg-white shadow-soft transition-[border-color,box-shadow] hover:border-plum-200 hover:shadow-card">
    <div class="relative aspect-square overflow-hidden bg-white">
      ${productImg(product)}
      <div class="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2">
        ${expBadge}
        ${stockBadge}
      </div>
    </div>
    <div class="flex flex-1 flex-col gap-1.5 border-t border-sand-100 p-3">
      <div class="flex items-center gap-1.5 text-xs text-sand-500">
        <span class="truncate">${esc(brandName ?? '')}</span>
        ${categoryName ? `<span class="hidden text-sand-300 sm:inline">•</span><span class="hidden truncate sm:inline">${esc(categoryName)}</span>` : ''}
      </div>
      <h3 class="line-clamp-2 text-sm leading-6 font-semibold text-sand-900 transition group-hover:text-plum-700">${esc(product.nameFa)}</h3>
      <div class="mt-auto flex items-end justify-between gap-2 pt-2">
        <div class="text-sm font-bold tabular text-sand-900 sm:text-base">${money(product.salePrice)}</div>
        <div class="shrink-0 text-xs tabular text-sand-500" title="موجودی">${num(product.stock)} ${esc(product.unit ?? 'عدد')}</div>
      </div>
    </div>
  </a>`;
}

/** Compact horizontal row (list view, pickers, search results). The name is the link so
 *  trailing buttons can be nested safely. */
export function productRow(product, { brandName, href, attrs = '', trailing, selected = false, subtitle, onClick } = {}) {
  const stock = stockStatus(product);
  return `<div ${attrs} ${onClick ? `data-row-click` : ''} class="flex w-full items-center gap-3 px-4 py-3 text-start transition hover:bg-sand-50 ${selected ? 'bg-plum-50/70' : ''}">
    ${href ? `<a href="${href}" class="shrink-0">${productThumb(product, 'size-16')}</a>` : productThumb(product, 'size-16')}
    <div class="min-w-0 flex-1">
      <div class="truncate text-sm font-semibold text-sand-900">${href ? `<a href="${href}" class="hover:text-plum-700">${esc(product.nameFa)}</a>` : esc(product.nameFa)}</div>
      <div class="truncate text-xs text-sand-500">${esc(subtitle ?? [brandName, product.size].filter(Boolean).join(' • '))}</div>
      <div class="mt-1 flex flex-wrap items-center gap-2">
        <span class="text-sm font-bold tabular text-sand-900">${money(product.salePrice)}</span>
        ${stock.key === 'ok' ? `<span class="text-xs tabular text-sand-500">موجودی ${num(product.stock)}</span>` : badge(stock.label, stock.tone)}
      </div>
    </div>
    <div class="shrink-0">${trailing ?? ''}</div>
  </div>`;
}

/** Thumbnail + name + price, used in rankings and carts. */
export function productLine(product, { brandName, trailing, href, subtitle } = {}) {
  const tag = href ? 'a' : 'div';
  return `<${tag} ${href ? `href="${href}"` : ''} class="flex items-center gap-3 py-2.5 ${href ? 'transition hover:bg-sand-50 rounded-lg -mx-2 px-2' : ''}">
    ${productThumb(product, 'size-12')}
    <div class="min-w-0 flex-1">
      <div class="truncate text-sm font-medium text-sand-900">${esc(product.nameFa)}</div>
      <div class="truncate text-xs text-sand-500">${esc(subtitle ?? brandName ?? '')}</div>
    </div>
    <div class="shrink-0 text-end">${trailing ?? ''}</div>
  </${tag}>`;
}

export const chevronIcon = () => icon('chevron-left', 'size-4 text-sand-400');
