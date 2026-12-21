// Storefront bootstrap: fonts, shared theme, shop styles, shell, routes and
// global cart / wishlist interactions. Pure front-end — all data is mock data.

import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '../styles/theme.css';
import '../styles/base.css';
import './shop.css';

import { esc } from '../core/dom.js';
import { route, start } from '../core/router.js';
import { toast } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { renderShopShell, setActiveNav, updateBadges } from './layout.js';
import { productById } from './data.js';
import { shop } from './state.js';

const app = document.getElementById('app');
renderShopShell(app);
const pageEl = document.getElementById('shop-page');

/* ───────── Routes ───────── */

route('/', () => import('./pages/home.js'), { title: 'فروشگاه آوینا' });
route('/products', () => import('./pages/listing.js'), { title: 'محصولات' });
route('/products/:slug', () => import('./pages/product.js'), { title: 'جزئیات محصول' });
route('/categories', () => import('./pages/categories.js'), { title: 'دسته‌بندی‌ها' });
route('/search', () => import('./pages/listing.js'), { title: 'جست‌وجو' });
route('/cart', () => import('./pages/cart.js'), { title: 'سبد خرید' });
route('/checkout', () => import('./pages/checkout.js'), { title: 'تسویه حساب' });
route('/wishlist', () => import('./pages/wishlist.js'), { title: 'علاقه‌مندی‌ها' });
route('/help', () => import('./pages/help.js'), { title: 'خدمات مشتریان' });
route('*', () => import('./pages/not-found.js'), { title: 'صفحه پیدا نشد' });

/* ───────── Router binding ───────── */

let disposers = [];
let runId = 0;
let riseTimer = 0;

start(async ({ route: r, params, query, path }) => {
  const id = ++runId;
  disposers.forEach((fn) => fn());
  disposers = [];
  setActiveNav(path, query);

  try {
    const mod = await r.loader();
    if (id !== runId) return;
    pageEl.innerHTML = '';
    pageEl.classList.remove('animate-rise');
    void pageEl.offsetWidth;
    pageEl.classList.add('animate-rise');
    clearTimeout(riseTimer);
    riseTimer = setTimeout(() => pageEl.classList.remove('animate-rise'), 400);
    const result =
      mod.default.render({
        root: pageEl,
        params,
        query,
        path,
        listen: (target, type, fn, opts) => {
          target.addEventListener(type, fn, opts);
          disposers.push(() => target.removeEventListener(type, fn, opts));
        },
      }) ?? {};
    if (typeof result.cleanup === 'function') disposers.push(result.cleanup);
    document.title = `${r.meta?.title ?? 'فروشگاه'} | آوینا`;
  } catch (error) {
    console.error('[shop] page failed to render', error);
    if (id !== runId) return;
    pageEl.innerHTML = `<div class="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 class="text-lg font-extrabold text-sand-900">نمایش این صفحه با مشکل روبه‌رو شد</h1>
      <p class="mt-2 text-sm text-sand-500">صفحه را دوباره بارگذاری کن یا به فروشگاه برگرد.</p>
      <a href="#/" class="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-plum-700 px-6 text-sm font-semibold text-white">بازگشت به فروشگاه</a>
    </div>`;
    document.title = 'خطا | آوینا';
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
});

/* ───────── Global actions: wishlist, quick add, copy promo ───────── */

function syncWishlistButtons(id) {
  const active = shop.state.wishlist.includes(id);
  document.querySelectorAll(`[data-action="wishlist"][data-id="${CSS.escape(id)}"]`).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-label', active ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها');
    btn.classList.toggle('text-blush-600', active);
    btn.querySelector('[data-heart]')?.classList.toggle('fill-current', active);
  });
}

document.addEventListener('click', async (e) => {
  const t = e.target instanceof Element ? e.target : null;
  if (!t) return;

  const heart = t.closest('[data-action="wishlist"]');
  if (heart) {
    e.preventDefault();
    const id = heart.dataset.id;
    const product = productById(id);
    if (!product) return;
    const added = shop.toggleWishlist(id);
    syncWishlistButtons(id);
    updateBadges();
    if (added) {
      toast(`«${esc(product.name)}» به علاقه‌مندی‌ها اضافه شد. <a href="#/wishlist" class="ms-1 font-bold text-blush-200 underline underline-offset-4">مشاهده لیست</a>`, 'success', { duration: 2200 });
    } else {
      toast(`«${esc(product.name)}» از علاقه‌مندی‌ها حذف شد.`, 'info', { duration: 1800 });
    }
    return;
  }

  const add = t.closest('[data-action="add-to-cart"]');
  if (add) {
    e.preventDefault();
    const product = productById(add.dataset.id);
    if (!product) return;
    if (!product.inStock) {
      toast('این محصول فعلاً ناموجود است.', 'warning', { duration: 2000 });
      return;
    }
    shop.addToCart(product.id, { qty: 1 });
    updateBadges();
    const live = document.querySelector('[data-cart-count]:not(.hidden)');
    live?.animate?.([{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    toast(
      `«${esc(product.name)}» به سبد خرید اضافه شد. <a href="#/cart" class="ms-1 shrink-0 font-bold text-blush-200 underline underline-offset-4">مشاهده سبد</a>`,
      'success',
      { duration: 2400 }
    );
    return;
  }

  const copyBtn = t.closest('[data-action="copy-promo"]');
  if (copyBtn) {
    const code = copyBtn.dataset.code ?? '';
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* clipboard unavailable */
      }
      ta.remove();
    }
    toast(`${icon('check', 'size-4 -mt-0.5 inline-block')} کد <b dir="ltr" class="mx-1 tracking-wide">${esc(code)}</b> کپی شد؛ در سبد خرید اعمالش کن.`, 'success', { duration: 2400 });
  }
});

// Keep other open tabs in sync when the cart changes elsewhere.
window.addEventListener('storage', (e) => {
  if (e.key === 'rosta-shop-v1') location.reload();
});
