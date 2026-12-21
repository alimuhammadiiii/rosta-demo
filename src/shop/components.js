// Storefront building blocks: product imagery, cards, prices, ratings, steppers.

import { esc } from '../core/dom.js';
import { money, num, toFa, dec } from '../core/format.js';
import { icon } from '../ui/icons.js';
import { categoryById, hasImage } from './data.js';
import { shop } from './state.js';

export const SHOP_IMAGE_BASE = '../images/products/';

/* ───────── Imagery ───────── */

/** Designed placeholder shown behind every image (and when a file is missing). */
export function imagePlaceholder(product, cls = '') {
  const cat = categoryById(product?.categoryId);
  return `<span class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 ${cls}" aria-hidden="true">
    <span class="flex size-16 items-center justify-center rounded-2xl bg-white/70 text-plum-300 shadow-soft">${icon(cat?.icon ?? 'sparkles', 'size-8')}</span>
    <span class="text-[10px] font-medium tracking-wide text-plum-300">آوینا</span>
  </span>`;
}

/**
 * Product image with a soft tinted stage. `blend` multiplies the white studio
 * background into the stage so packshots sit naturally on the warm surface.
 */
export function productImage(product, { className = '', imgClass = '', eager = false, blend = true } = {}) {
  const tint = product?.tint ?? 'from-[#fbf7f8] to-[#fdfafa]';
  const src = hasImage(product?.slug) ? `${SHOP_IMAGE_BASE}${product.slug}.jpg` : '';
  return `<span class="relative block overflow-hidden bg-gradient-to-b ${tint} ${className}">
    ${imagePlaceholder(product)}
    ${src ? `<img src="${src}" alt="${esc(product.name)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="relative size-full object-contain p-4 transition duration-500 ${blend ? 'mix-blend-multiply' : ''} ${imgClass}" onload="const ph=this.previousElementSibling;if(ph)ph.style.display='none'" onerror="this.style.display='none'" />` : ''}
  </span>`;
}

/* ───────── Ratings ───────── */

const STAR_PATH = 'M12 2.6l2.95 5.98 6.6.96-4.77 4.65 1.13 6.57L12 17.66 6.09 20.76l1.13-6.57L2.45 9.54l6.6-.96L12 2.6z';

const starSvg = (filled, cls = 'size-3.5') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;

/** Five stars with a clipped partial star for the fraction. */
export function stars(rating, { className = '', showValue = false, size = 'size-3.5' } = {}) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  const full = Math.floor(value);
  const frac = value - full;
  const star = (filled) => `<span class="shrink-0 ${filled ? 'text-warning-500' : 'text-sand-300'}">${starSvg(true, size)}</span>`;
  const empty = `<span class="shrink-0 text-sand-300">${starSvg(false, size)}</span>`;
  return `<span class="inline-flex items-center gap-1 ${className}" aria-label="امتیاز ${toFa(value)} از ۵">
    <span class="flex items-center gap-0.5">
      ${Array.from({ length: full }, () => star(true)).join('')}
      ${frac > 0.15 ? `<span class="relative inline-flex shrink-0 text-sand-300">${starSvg(false, size)}<span class="absolute inset-y-0 start-0 overflow-hidden text-warning-500" style="width:${Math.round(frac * 100)}%">${starSvg(true, size)}</span></span>` : ''}
      ${Array.from({ length: Math.max(0, 5 - full - (frac > 0.15 ? 1 : 0)) }, () => empty).join('')}
    </span>
    ${showValue ? `<span class="text-xs font-medium tabular text-sand-600">${dec(value)}</span>` : ''}
  </span>`;
}

/* ───────── Prices ───────── */

export function priceTag(product, { size = 'md', className = '' } = {}) {
  const sizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl md:text-2xl',
  };
  return `<div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${className}">
    ${product.oldPrice ? `<span class="text-xs tabular text-sand-400 line-through">${num(product.oldPrice)}</span>` : ''}
    <span class="${sizes[size] ?? sizes.md} font-extrabold tabular text-sand-900">${num(product.price)} <span class="text-[10px] font-medium text-sand-500">تومان</span></span>
  </div>`;
}

export const discountChip = (product, cls = '') =>
  product.discount > 0
    ? `<span class="inline-flex items-center gap-0.5 rounded-full bg-blush-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-soft ${cls}">٪${toFa(product.discount)}</span>`
    : '';

export const savingText = (product) =>
  product.oldPrice ? `<span class="text-[11px] font-medium text-success-600">${num(product.oldPrice - product.price)} تومان تخفیف</span>` : '';

/* ───────── Buttons ───────── */

export const wishlistButton = (product, { className = '', size = 'size-9' } = {}) => {
  const active = shop.state.wishlist.includes(product.id);
  return `<button type="button" data-action="wishlist" data-id="${esc(product.id)}" aria-label="${active ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}" aria-pressed="${active}" class="inline-flex ${size} cursor-pointer items-center justify-center rounded-full bg-white/90 text-sand-600 shadow-soft backdrop-blur transition hover:scale-105 hover:text-blush-600 ${active ? 'text-blush-600' : ''} ${className}">
    <span data-heart class="${active ? 'fill-current' : ''}">${icon('heart', 'size-[18px]')}</span>
  </button>`;
};

export const addToCartButton = (product, { className = '', label = '', iconOnly = false, size = 'size-10' } = {}) => {
  // Out of stock stays clickable (aria-disabled) so the tap can explain itself with a toast.
  const oos = !product.inStock;
  const shape = iconOnly
    ? `inline-flex ${size} items-center justify-center rounded-full shadow-pop transition active:scale-95`
    : 'inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-soft transition active:scale-[0.99]';
  const tone = oos ? 'cursor-not-allowed bg-sand-200 text-sand-500' : 'cursor-pointer bg-plum-700 text-white hover:bg-plum-800';
  return `<button type="button" data-action="add-to-cart" data-id="${esc(product.id)}" aria-disabled="${oos}" aria-label="${oos ? 'ناموجود' : 'افزودن'} ${esc(product.name)}${oos ? '' : ' به سبد خرید'}" class="${shape} ${tone} ${className}">
    ${icon(oos ? 'circle-x' : 'plus', iconOnly ? 'size-[18px]' : 'size-4')}${label ? `<span>${esc(label)}</span>` : ''}
  </button>`;
};

/* ───────── Product card ───────── */

export function productCard(product, { className = '', compact = false } = {}) {
  const brand = product.brand;
  const oos = !product.inStock;
  return `<article class="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-sand-200/80 bg-white shadow-soft transition duration-300 hover:-translate-y-0.5 hover:border-plum-200 hover:shadow-card ${className}">
    <a href="#/products/${esc(product.slug)}" class="absolute inset-0 z-10" aria-label="${esc(product.name)}"></a>
    <div class="relative">
      ${productImage(product, { className: 'aspect-[4/5] w-full', imgClass: `group-hover:scale-[1.04] ${oos ? 'opacity-60 grayscale-[40%]' : ''}` })}
      <div class="pointer-events-none absolute inset-x-2 top-2 z-0 flex items-start justify-between gap-2">
        ${oos ? '<span class="rounded-full bg-sand-900/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">ناموجود</span>' : discountChip(product)}
        ${product.isNew && !oos ? '<span class="rounded-full bg-plum-800/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">جدید</span>' : ''}
      </div>
      <div class="absolute end-2 top-2 z-20">${wishlistButton(product)}</div>
      <div class="absolute bottom-2 end-2 z-20">
        ${addToCartButton(product, { iconOnly: true, size: 'size-10' })}
      </div>
      ${product.lowStock && !oos ? '<span class="absolute bottom-3 start-2 z-0 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-danger-600 backdrop-blur">آخرین موجودی</span>' : ''}
    </div>
    <div class="flex flex-1 flex-col gap-1 p-3">
      <div class="flex items-center justify-between gap-2">
        <span class="truncate text-[11px] font-medium text-sand-500">${esc(brand)}</span>
        ${stars(product.rating, { size: 'size-3' })}
      </div>
      <h3 class="line-clamp-2 text-[13px] leading-6 font-semibold text-sand-900 transition group-hover:text-plum-700">${esc(product.name)}</h3>
      ${compact ? '' : `<p class="line-clamp-1 text-[11px] text-sand-500">${esc(product.short)}</p>`}
      <div class="mt-auto pt-1.5">
        ${priceTag(product, { size: 'sm' })}
        <div class="mt-0.5 flex items-center justify-between gap-2">
          <span class="min-w-0 truncate text-[10px] text-sand-400">${esc(product.size)}</span>
          ${product.oldPrice ? `<span class="shrink-0 whitespace-nowrap">${savingText(product)}</span>` : ''}
        </div>
      </div>
    </div>
  </article>`;
}

/* ───────── Small pieces ───────── */

export function sectionHead({ title, subtitle, href, linkLabel = 'مشاهده همه', className = '' }) {
  return `<div class="mb-4 flex items-end justify-between gap-3 ${className}">
    <div class="min-w-0">
      <h2 class="text-lg font-extrabold text-sand-900 md:text-xl">${esc(title)}</h2>
      ${subtitle ? `<p class="mt-0.5 text-xs text-sand-500 md:text-sm">${esc(subtitle)}</p>` : ''}
    </div>
    ${href ? `<a href="${href}" class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-plum-700 transition hover:text-plum-900 md:text-sm">${esc(linkLabel)}${icon('arrow-left', 'size-4')}</a>` : ''}
  </div>`;
}

export function breadcrumbs(items) {
  return `<nav aria-label="مسیر صفحه" class="no-scrollbar mb-4 flex items-center gap-1 overflow-x-auto text-xs text-sand-500">
    ${items
      .map(
        (it, i) =>
          `${i ? icon('chevron-left', 'size-3 shrink-0 text-sand-300') : ''}${
            it.href ? `<a href="${it.href}" class="shrink-0 whitespace-nowrap transition hover:text-plum-700">${esc(it.label)}</a>` : `<span class="shrink-0 whitespace-nowrap font-medium text-sand-800">${esc(it.label)}</span>`
          }`
      )
      .join('')}
  </nav>`;
}

export function qtyStepper({ value = 1, attrs = '', className = '', small = false } = {}) {
  const dim = small ? 'size-8' : 'size-9';
  return `<div class="inline-flex items-center gap-0.5 rounded-full border border-sand-200 bg-white p-0.5 ${className}" ${attrs}>
    <button type="button" data-action="qty-inc" aria-label="افزودن یکی" class="inline-flex ${dim} cursor-pointer items-center justify-center rounded-full text-sand-700 transition hover:bg-sand-100 active:scale-95">${icon('plus', 'size-4')}</button>
    <span class="min-w-7 text-center text-sm font-bold tabular text-sand-900" data-qty-value>${toFa(value)}</span>
    <button type="button" data-action="qty-dec" aria-label="کم کردن یکی" class="inline-flex ${dim} cursor-pointer items-center justify-center rounded-full text-sand-700 transition hover:bg-sand-100 active:scale-95">${icon('minus', 'size-4')}</button>
  </div>`;
}

export function featureBadge({ label, iconName }) {
  return `<div class="flex flex-col items-center gap-1.5 text-center">
    <span class="flex size-12 items-center justify-center rounded-full border border-plum-100 bg-plum-50/70 text-plum-600">${icon(iconName, 'size-5')}</span>
    <span class="max-w-20 text-[10px] leading-4 text-sand-600">${esc(label)}</span>
  </div>`;
}

export function trustItem({ iconName, title, text }) {
  return `<div class="flex items-center gap-2.5">
    <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-plum-50 text-plum-600">${icon(iconName, 'size-5')}</span>
    <div class="min-w-0">
      <div class="text-xs font-semibold text-sand-900">${esc(title)}</div>
      <div class="truncate text-[11px] text-sand-500">${esc(text)}</div>
    </div>
  </div>`;
}

export const chip = (label, { href, active = false, className = '' } = {}) =>
  `<a href="${href}" class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${active ? 'border-plum-700 bg-plum-700 text-white' : 'border-sand-200 bg-white text-sand-700 hover:border-plum-300 hover:text-plum-700'} ${className}">${esc(label)}</a>`;

export const outOfStockNote = () => `<span class="inline-flex items-center gap-1 rounded-full bg-danger-50 px-2.5 py-1 text-xs font-medium text-danger-600">${icon('alert-circle', 'size-3.5')} فعلاً ناموجود</span>`;

export const moneyShortFa = (n) => money(n);
