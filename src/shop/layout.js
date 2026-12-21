// Storefront shell: announcement bar, header, desktop navigation, footer and the
// mobile bottom navigation. All links are hash routes inside /shop/.

import { esc } from '../core/dom.js';
import { toFa, num } from '../core/format.js';
import { icon } from '../ui/icons.js';
import { categories, categoryCount, products } from './data.js';
import { shop, cartCount } from './state.js';

export const NAV = [
  { path: '/', label: 'خانه', iconName: 'home' },
  { path: '/products', label: 'همه محصولات', iconName: 'grid' },
  { path: '/categories', label: 'دسته‌بندی‌ها', iconName: 'layers' },
  { path: '/products?sale=1', label: 'پیشنهاد ویژه', iconName: 'percent' },
  { path: '/products?sort=newest', label: 'جدیدترین‌ها', iconName: 'sparkles' },
];

const BOTTOM = [
  { path: '/', label: 'خانه', iconName: 'home' },
  { path: '/categories', label: 'دسته‌ها', iconName: 'grid' },
  { path: '/search', label: 'جست‌وجو', iconName: 'search' },
  { path: '/cart', label: 'سبد خرید', iconName: 'bag' },
];

const logo = (dark = false) => `<a href="#/" class="group flex items-center gap-2.5" aria-label="آوینا، صفحه اصلی">
  <span class="relative flex size-10 items-center justify-center rounded-2xl ${dark ? 'bg-plum-800 text-blush-100' : 'bg-plum-800 text-blush-100'} shadow-soft transition group-hover:bg-plum-900">
    <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 3c2.2 2.4 3.4 4.6 3.4 6.6A3.4 3.4 0 0 1 12 13a3.4 3.4 0 0 1-3.4-3.4C8.6 7.6 9.8 5.4 12 3Z"/>
      <path d="M12 13v8"/>
      <path d="M12 17c-2.6 0-4.6-1.2-6-3.6 2.8-.4 4.8.6 6 3.6Z"/>
      <path d="M12 17c2.6 0 4.6-1.2 6-3.6-2.8-.4-4.8.6-6 3.6Z"/>
    </svg>
  </span>
  <span class="min-w-0">
    <span class="block text-[17px] font-extrabold leading-5 text-sand-900">آوینا</span>
    <span class="hidden text-[10px] leading-4 text-sand-500 sm:block">فروشگاه آنلاین زیبایی</span>
  </span>
</a>`;

const headerAction = (iconName, { href, label, badge = false, className = '' }) => `<a href="${href}" aria-label="${label}" title="${label}" class="relative inline-flex size-10 items-center justify-center rounded-full text-sand-700 transition hover:bg-sand-100 hover:text-plum-700 ${className}">
  ${icon(iconName, 'size-[21px]')}
  ${badge ? `<span data-${iconName === 'bag' ? 'cart' : 'wish'}-count class="absolute -top-0.5 -end-0.5 hidden min-w-[18px] items-center justify-center rounded-full bg-blush-500 px-1 text-[10px] font-bold leading-[18px] text-white">۰</span>` : ''}
</a>`;

function desktopHeader() {
  return `<div class="hidden md:block">
    <div class="mx-auto flex h-20 max-w-[1320px] items-center gap-5 px-6 lg:px-8">
      ${logo()}
      <nav class="hidden items-center gap-1 lg:flex" aria-label="ناوبری اصلی">
        ${NAV.slice(0, 3)
          .map(
            (n) =>
              `<a href="#${n.path}" data-top-nav="${n.path}" class="whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium text-sand-600 transition hover:bg-sand-100 hover:text-plum-800">${esc(n.label)}</a>`
          )
          .join('')}
      </nav>
      <form data-shop-search-form class="relative ms-auto w-52 md:w-56 lg:w-64 xl:w-80">
        <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5 text-sand-400">${icon('search', 'size-[18px]')}</span>
        <input type="search" name="q" placeholder="جست‌وجو در محصولات آوینا…" aria-label="جست‌وجو در محصولات" class="h-11 w-full rounded-full border border-sand-200 bg-white pe-4 ps-10 text-sm text-sand-900 shadow-soft transition placeholder:text-sand-400 hover:border-sand-300 focus:border-plum-400 focus:ring-4 focus:ring-plum-500/10 focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
      </form>
      <div class="flex items-center gap-1">
        ${headerAction('heart', { href: '#/wishlist', label: 'علاقه‌مندی‌ها', badge: true })}
        ${headerAction('bag', { href: '#/cart', label: 'سبد خرید', badge: true })}
        <a href="../index.html" class="ms-1 inline-flex h-10 items-center gap-1.5 rounded-full border border-sand-200 bg-white px-3.5 text-xs font-medium text-sand-700 shadow-soft transition hover:border-plum-200 hover:text-plum-800" title="بازگشت به نسخه مدیریت فروشگاه">
          ${icon('settings', 'size-4')}<span class="hidden lg:inline">پنل مدیریت</span>
        </a>
      </div>
    </div>
  </div>`;
}

function mobileHeader() {
  return `<div class="flex h-16 items-center gap-2 px-4 md:hidden">
    ${logo()}
    <div class="ms-auto flex items-center gap-0.5">
      ${headerAction('search', { href: '#/search', label: 'جست‌وجو' })}
      ${headerAction('heart', { href: '#/wishlist', label: 'علاقه‌مندی‌ها', badge: true })}
      ${headerAction('bag', { href: '#/cart', label: 'سبد خرید', badge: true })}
    </div>
  </div>`;
}

function bottomNav() {
  return `<nav id="shop-bottom-nav" class="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 backdrop-blur-md md:hidden" aria-label="ناوبری موبایل" style="padding-bottom: env(safe-area-inset-bottom)">
    <div class="grid h-16 grid-cols-4">
      ${BOTTOM.map(
        (n) => `<a href="#${n.path}" data-bottom-nav="${n.path}" class="relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-sand-500 transition aria-[current=page]:text-plum-700">
          <span class="relative">${icon(n.iconName, 'size-[21px]')}${n.path === '/cart' ? '<span data-cart-count class="absolute -top-1.5 -end-2.5 hidden min-w-[16px] items-center justify-center rounded-full bg-blush-500 px-1 text-[9px] font-bold leading-[16px] text-white">۰</span>' : ''}</span>
          <span>${esc(n.label)}</span>
        </a>`
      ).join('')}
    </div>
  </nav>`;
}

function footer() {
  const catLinks = categories
    .slice(0, 4)
    .map((c) => `<li><a href="#/products?cat=${c.id}" class="text-[13px] text-sand-500 transition hover:text-plum-700">${esc(c.name)}</a></li>`)
    .join('');
  return `<footer class="mt-16 border-t border-sand-200 bg-white">
    <div class="mx-auto max-w-[1320px] px-4 py-10 md:px-6 lg:px-8">
      <div class="grid gap-8 md:grid-cols-2 lg:grid-cols-5">
        <div class="lg:col-span-2">
          ${logo()}
          <p class="mt-3 max-w-sm text-[13px] leading-6 text-sand-500">آوینا فروشگاه آنلاین محصولات آرایشی، بهداشتی و زیبایی است؛ با تمرکز بر کالای اصل، بسته‌بندی سالم و ارسال سریع به سراسر ایران.</p>
          <div class="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-sand-500">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-2.5 py-1">${icon('shield', 'size-3.5 text-success-600')} ضمانت اصالت</span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-2.5 py-1">${icon('truck', 'size-3.5 text-plum-600')} ارسال سراسری</span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-2.5 py-1">${icon('rotate', 'size-3.5 text-info-600')} ۷ روز بازگشت</span>
          </div>
        </div>
        <div>
          <h3 class="mb-3 text-xs font-bold text-sand-900">خرید</h3>
          <ul class="space-y-2">
            <li><a href="#/products" class="text-[13px] text-sand-500 transition hover:text-plum-700">همه محصولات</a></li>
            <li><a href="#/products?sale=1" class="text-[13px] text-sand-500 transition hover:text-plum-700">پیشنهاد ویژه</a></li>
            <li><a href="#/products?sort=newest" class="text-[13px] text-sand-500 transition hover:text-plum-700">جدیدترین‌ها</a></li>
            <li><a href="#/products?sort=popular" class="text-[13px] text-sand-500 transition hover:text-plum-700">پرفروش‌ترین‌ها</a></li>
          </ul>
        </div>
        <div>
          <h3 class="mb-3 text-xs font-bold text-sand-900">دسته‌بندی‌ها</h3>
          <ul class="space-y-2">${catLinks}</ul>
        </div>
        <div>
          <h3 class="mb-3 text-xs font-bold text-sand-900">خدمات مشتریان</h3>
          <ul class="space-y-2">
            <li><a href="#/help?sec=shipping" class="text-[13px] text-sand-500 transition hover:text-plum-700">ارسال و تحویل</a></li>
            <li><a href="#/help?sec=returns" class="text-[13px] text-sand-500 transition hover:text-plum-700">بازگشت کالا</a></li>
            <li><a href="#/help?sec=faq" class="text-[13px] text-sand-500 transition hover:text-plum-700">پرسش‌های متداول</a></li>
            <li><a href="#/help?sec=contact" class="text-[13px] text-sand-500 transition hover:text-plum-700">تماس با ما</a></li>
          </ul>
        </div>
      </div>
      <div class="mt-8 flex flex-col items-start justify-between gap-3 border-t border-sand-200 pt-5 text-[11px] text-sand-400 md:flex-row md:items-center">
        <p>© ۱۴۰۵ آوینا — نسخه نمایشی. تمام محصولات، قیمت‌ها و سفارش‌ها داده ساختگی هستند و پرداخت واقعی انجام نمی‌شود.</p>
        <a href="../index.html" class="inline-flex items-center gap-1 font-medium text-sand-500 transition hover:text-plum-700">${icon('settings', 'size-3.5')} نسخه مدیریت فروشگاه</a>
      </div>
    </div>
  </footer>`;
}

/** Mounts the storefront shell and returns the page container. */
export function renderShopShell(root) {
  root.innerHTML = `<div class="flex min-h-dvh flex-col bg-sand-50">
    <div class="bg-plum-900 text-plum-50">
      <div class="mx-auto flex h-8 max-w-[1320px] items-center justify-center gap-2 px-4 text-[11px] md:justify-between md:text-xs">
        <span class="inline-flex min-w-0 items-center gap-1.5"><span class="text-blush-200">${icon('truck', 'size-3.5')}</span><span class="truncate">ارسال رایگان برای سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان</span></span>
        <span class="hidden items-center gap-4 md:inline-flex">
          <a href="#/help?sec=shipping" class="text-plum-100/80 transition hover:text-white">پیگیری ارسال</a>
          <a href="#/help?sec=contact" class="text-plum-100/80 transition hover:text-white">۰۲۱-۸۸۷۷۴۴۵۵</a>
        </span>
      </div>
    </div>
    <header id="shop-header" class="sticky top-0 z-40 border-b border-sand-200/80 bg-white/92 backdrop-blur-md">
      ${mobileHeader()}
      ${desktopHeader()}
    </header>
    <main id="shop-page" class="flex-1"></main>
    ${footer()}
    <div class="h-16 md:hidden"></div>
    ${bottomNav()}
  </div>
  <div id="overlays"></div>`;

  // Header search → listing page.
  const form = root.querySelector('[data-shop-search-form]');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(form).get('q')?.toString().trim() ?? '';
    location.hash = q ? `#/products?q=${encodeURIComponent(q)}` : '#/products';
  });

  updateBadges();
  shop.subscribe(updateBadges);
}

function setCount(node, value) {
  if (!node) return;
  node.textContent = toFa(value);
  node.classList.toggle('hidden', value <= 0);
  node.classList.toggle('inline-flex', value > 0);
}

export function updateBadges() {
  const count = cartCount();
  document.querySelectorAll('[data-cart-count]').forEach((n) => setCount(n, count));
  document.querySelectorAll('[data-wish-count]').forEach((n) => setCount(n, shop.state.wishlist.length));
}

/**
 * Which navigation items are active for a route. The desktop nav has its own
 * «همه محصولات» entry; on mobile a catalogue visit counts as browsing categories,
 * unless the URL carries a search query.
 */
function navState(path, query = {}) {
  const onProducts = path === '/products' || path.startsWith('/products/');
  const searching = path === '/search' || (path === '/products' && !!query.q);
  return {
    top: path === '/' ? '/' : path === '/categories' ? '/categories' : onProducts ? '/products' : null,
    bottom:
      path === '/'
        ? '/'
        : searching
          ? '/search'
          : path === '/categories' || onProducts
            ? '/categories'
            : path === '/cart' || path === '/checkout'
              ? '/cart'
              : null,
  };
}

/** Highlights the active navigation item for the current hash route. */
export function setActiveNav(path, query = {}) {
  const { top, bottom } = navState(path, query);
  document.querySelectorAll('[data-bottom-nav]').forEach((a) => {
    a.setAttribute('aria-current', a.dataset.bottomNav === bottom ? 'page' : 'false');
  });
  document.querySelectorAll('[data-top-nav]').forEach((a) => {
    const active = a.dataset.topNav === top;
    a.setAttribute('aria-current', active ? 'page' : 'false');
    a.className = active
      ? 'whitespace-nowrap rounded-full bg-plum-50 px-3 py-2 text-[13px] font-semibold text-plum-800'
      : 'whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium text-sand-600 transition hover:bg-sand-100 hover:text-plum-800';
  });
  // Bottom navigation steps aside on focused flows (cart, checkout, product page).
  const isProductDetail = path.startsWith('/products/') && path.split('/').filter(Boolean).length === 2;
  document.documentElement.classList.toggle('shop-hide-bottom-nav', ['/cart', '/checkout'].includes(path) || isProductDetail);
}

/** Shared page heading for simple pages. */
export const pageHeading = ({ title, subtitle, back = true }) => `<div class="mb-5 flex items-start gap-2">
  ${back ? `<a href="#/" class="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-sand-700 shadow-soft transition hover:text-plum-700" aria-label="بازگشت">${icon('arrow-right', 'size-5')}</a>` : ''}
  <div class="min-w-0">
    <h1 class="text-xl font-extrabold text-sand-900 md:text-2xl">${esc(title)}</h1>
    ${subtitle ? `<p class="mt-0.5 text-xs text-sand-500 md:text-sm">${esc(subtitle)}</p>` : ''}
  </div>
</div>`;

export const productTotal = () => num(products.length);
export const categoryTotal = (id) => num(categoryCount(id));
