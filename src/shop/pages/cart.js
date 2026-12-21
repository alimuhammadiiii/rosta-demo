// Shopping cart: items with quantity steppers, promo code, free-shipping meter, totals.

import { esc } from '../../core/dom.js';
import { num, money, toFa } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { emptyState, button, progressBar } from '../../ui/primitives.js';
import { toast, confirmDialog } from '../../ui/overlay.js';
import { categories } from '../data.js';
import { productImage, qtyStepper, sectionHead } from '../components.js';
import { shop, cartLines, cartCount, cartSubtotal, cartSavings, promoDiscount, promoHint, FREE_SHIPPING, STANDARD_SHIPPING } from '../state.js';

export const cartTotals = () => {
  const subtotal = cartSubtotal();
  const discount = promoDiscount();
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : STANDARD_SHIPPING;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, remaining: Math.max(0, FREE_SHIPPING - subtotal) };
};

export default {
  render({ root }) {
    function paint() {
      const lines = cartLines();
      const count = cartCount();
      const { subtotal, discount, shipping, total, remaining } = cartTotals();
      const promo = shop.state.promo;

      if (!lines.length) {
        root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-16 pt-3 md:px-6 md:pt-6 lg:px-8">
          <div class="mb-4 flex items-center gap-2">
            <a href="#/" class="inline-flex size-10 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft" aria-label="بازگشت به خانه">${icon('arrow-right', 'size-5')}</a>
            <h1 class="text-lg font-extrabold text-sand-900 md:text-2xl">سبد خرید</h1>
          </div>
          <div class="rounded-3xl border border-sand-200 bg-white shadow-soft">
            ${emptyState({
              iconName: 'bag',
              title: 'سبد خرید شما خالی است',
              text: 'از میان محصولات آوینا انتخاب کن؛ پیشنهادهای امروز منتظرت هستند.',
              action: button({ label: 'دیدن محصولات', href: '#/products', iconName: 'grid', size: 'lg' }),
            })}
            <div class="border-t border-sand-100 px-4 py-5">
              <p class="mb-3 text-center text-xs font-medium text-sand-500">شروع سریع از دسته‌بندی‌ها</p>
              <div class="flex flex-wrap justify-center gap-2">
                ${categories
                  .map(
                    (c) =>
                      `<a href="#/products?cat=${c.id}" class="inline-flex h-9 items-center gap-1.5 rounded-full border border-sand-200 bg-white px-3.5 text-xs font-medium text-sand-700 transition hover:border-plum-200 hover:text-plum-700">${icon(c.icon, 'size-3.5 text-plum-600')} ${esc(c.name)}</a>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>`;
        return;
      }

      const hint = promoHint();
      const promoInactive = promo && discount === 0;

      root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-28 pt-3 md:px-6 md:pt-6 lg:px-8 lg:pb-14">
        <div class="mb-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <a href="#/products" class="inline-flex size-10 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft" aria-label="ادامه خرید">${icon('arrow-right', 'size-5')}</a>
            <div>
              <h1 class="text-lg font-extrabold text-sand-900 md:text-2xl">سبد خرید <span class="text-sm font-medium text-sand-400">(${num(count)} کالا)</span></h1>
              <p class="hidden text-xs text-sand-500 md:block">قیمت‌ها شامل تخفیف آوینا هستند و تا مرحله پرداخت رزرو می‌شوند.</p>
            </div>
          </div>
          <button type="button" data-action="clear-cart" class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-sand-500 transition hover:bg-danger-50 hover:text-danger-600">${icon('trash', 'size-4')} خالی کردن سبد</button>
        </div>

        <div class="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
          <div class="min-w-0 space-y-4">
            <!-- Free shipping meter -->
            <div class="rounded-2xl border border-sand-200 bg-white p-4 shadow-soft">
              <div class="mb-2 flex items-center justify-between gap-2 text-xs">
                ${remaining > 0
                  ? `<span class="flex items-center gap-1.5 font-medium text-sand-700">${icon('truck', 'size-4 text-plum-600')} تنها <b class="tabular text-plum-800">${money(remaining)}</b> تا ارسال رایگان</span>`
                  : `<span class="flex items-center gap-1.5 font-semibold text-success-600">${icon('circle-check', 'size-4')} ارسال این سفارش رایگان است</span>`}
                <span class="shrink-0 text-[11px] tabular text-sand-400">${toFa(Math.min(100, Math.round((subtotal / FREE_SHIPPING) * 100)))}٪</span>
              </div>
              ${progressBar(Math.min(100, (subtotal / FREE_SHIPPING) * 100), { tone: remaining > 0 ? 'plum' : 'success', size: 'sm' })}
            </div>

            <!-- Items -->
            <section class="overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-soft" aria-label="اقلام سبد خرید">
              <ul class="divide-y divide-sand-100">
                ${lines
                  .map(({ key, product, variant, qty, lineTotal }) => `<li class="flex gap-3 p-3.5 md:gap-4 md:p-4" data-cart-key="${esc(key)}">
                    <a href="#/products/${product.slug}" class="shrink-0" aria-label="${esc(product.name)}">
                      ${productImage(product, { className: 'size-20 rounded-xl border border-sand-200 md:size-24', imgClass: 'p-1.5' })}
                    </a>
                    <div class="flex min-w-0 flex-1 flex-col">
                      <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-sand-500">
                            <span>${esc(product.brand)}</span>
                            ${product.discount ? `<span class="rounded-full bg-blush-50 px-1.5 py-0.5 text-[10px] font-bold text-blush-600">٪${toFa(product.discount)}</span>` : ''}
                          </div>
                          <a href="#/products/${product.slug}" class="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-6 text-sand-900 transition hover:text-plum-700">${esc(product.name)}</a>
                          <div class="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-sand-500">
                            ${variant ? `<span class="rounded-full bg-sand-100 px-2 py-0.5">${esc(variant)}</span>` : `<span class="rounded-full bg-sand-100 px-2 py-0.5">${esc(product.size)}</span>`}
                            ${variant ? `<span class="text-sand-400">${esc(product.size)}</span>` : ''}
                          </div>
                        </div>
                        <button type="button" data-action="remove-item" data-key="${esc(key)}" class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-sand-400 transition hover:bg-danger-50 hover:text-danger-600" aria-label="حذف ${esc(product.name)} از سبد">${icon('trash', 'size-4')}</button>
                      </div>
                      <div class="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                        ${qtyStepper({ value: qty, small: true, attrs: `data-key="${esc(key)}"` })}
                        <div class="text-end">
                          <div class="text-sm font-extrabold tabular text-sand-900">${money(lineTotal)}</div>
                          ${product.oldPrice ? `<div class="text-[10px] tabular text-sand-400"><span class="line-through">${num(product.oldPrice * qty)}</span> <span class="text-success-600">${num((product.oldPrice - product.price) * qty)} تومان سود</span></div>` : `<div class="text-[10px] text-sand-400">${num(product.price)} تومان × ${toFa(qty)}</div>`}
                        </div>
                      </div>
                    </div>
                  </li>`)
                  .join('')}
              </ul>
              <div class="flex flex-wrap items-center justify-between gap-2 border-t border-sand-100 bg-sand-50/60 px-4 py-3 text-[11px] text-sand-500">
                <span class="inline-flex items-center gap-1.5">${icon('shield', 'size-3.5 text-success-600')} ضمانت اصالت و بازگشت ۷ روزه</span>
                <a href="#/products" class="inline-flex items-center gap-1 font-semibold text-plum-700 hover:text-plum-900">افزودن محصول بیشتر${icon('arrow-left', 'size-3.5')}</a>
              </div>
            </section>

            <!-- Promo (mobile) -->
            <section class="rounded-2xl border border-sand-200 bg-white p-4 shadow-soft lg:hidden">
              ${promoBox(promo, hint, promoInactive)}
            </section>

            <!-- You may also like -->
            <p class="px-1 text-[11px] text-sand-400">هزینه ارسال برای تهران و کرج در روز سفارش محاسبه می‌شود؛ برای سایر شهرها ۱ تا ۳ روز کاری.</p>
          </div>

          <aside class="mt-4 space-y-4 lg:sticky lg:top-24 lg:mt-0">
            <section class="hidden rounded-2xl border border-sand-200 bg-white p-4 shadow-soft lg:block">
              ${promoBox(promo, hint, promoInactive)}
            </section>

            <section class="rounded-2xl border border-sand-200 bg-white p-4 shadow-card" aria-label="خلاصه سفارش">
              <h2 class="mb-3 flex items-center gap-2 text-sm font-bold text-sand-900">${icon('receipt', 'size-4 text-plum-600')} خلاصه سفارش</h2>
              <dl class="space-y-2.5 text-[13px]">
                <div class="flex items-center justify-between gap-2"><dt class="text-sand-500">جمع کالاها (${num(count)})</dt><dd class="tabular font-medium text-sand-900">${money(subtotal)}</dd></div>
                ${cartSavings() > 0 ? `<div class="flex items-center justify-between gap-2"><dt class="text-sand-500">تخفیف محصولات</dt><dd class="tabular font-medium text-success-600">${num(cartSavings())} تومان</dd></div>` : ''}
                ${discount > 0 ? `<div class="flex items-center justify-between gap-2"><dt class="flex items-center gap-1.5 text-blush-600">${icon('percent', 'size-3.5')} کد ${esc(promo?.code ?? '')}</dt><dd class="tabular font-semibold text-blush-600">− ${money(discount)}</dd></div>` : ''}
                <div class="flex items-center justify-between gap-2"><dt class="text-sand-500">هزینه ارسال</dt><dd class="tabular font-medium ${shipping === 0 ? 'text-success-600' : 'text-sand-900'}">${shipping === 0 ? 'رایگان' : money(shipping)}</dd></div>
              </dl>
              <div class="mt-3 flex items-center justify-between gap-2 border-t border-dashed border-sand-200 pt-3">
                <span class="text-sm font-bold text-sand-900">مبلغ قابل پرداخت</span>
                <span class="text-base font-extrabold tabular text-plum-800">${money(total)}</span>
              </div>
              ${promoInactive ? `<p class="mt-2 rounded-lg bg-warning-50 px-3 py-2 text-[11px] leading-5 text-warning-700">${esc(hint)}</p>` : ''}
              <a href="#/checkout" class="mt-4 hidden h-12 w-full items-center justify-center gap-2 rounded-xl bg-plum-700 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99] lg:inline-flex">ادامه به تسویه حساب${icon('arrow-left', 'size-4')}</a>
              <p class="mt-3 hidden items-center justify-center gap-1.5 text-[11px] text-sand-400 lg:flex">${icon('wallet', 'size-3.5')} پرداخت آنلاین شبیه‌سازی‌شده یا در محل</p>
            </section>
          </aside>
        </div>
      </div>

      <!-- Sticky checkout bar (mobile / tablet) -->
      <div class="shop-sticky-bar fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div class="flex items-center gap-3">
          <div class="min-w-0">
            <div class="text-[10px] text-sand-500">مبلغ قابل پرداخت${discount > 0 ? ' (با تخفیف)' : ''}</div>
            <div class="truncate text-base font-extrabold tabular text-plum-800">${money(total)}</div>
          </div>
          <a href="#/checkout" class="inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-plum-700 px-4 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99]">ادامه به تسویه${icon('arrow-left', 'size-4')}</a>
        </div>
      </div>`;

      bind();
    }

    function promoBox(promo, hint, promoInactive) {
      return `<h2 class="mb-3 flex items-center gap-2 text-sm font-bold text-sand-900">${icon('tag', 'size-4 text-plum-600')} کد تخفیف</h2>
        ${promo
          ? `<div class="flex items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2.5 ${promoInactive ? 'border-warning-500/40 bg-warning-50/60' : 'border-success-500/40 bg-success-50/60'}">
              <div class="flex min-w-0 items-center gap-2">
                <span class="${promoInactive ? 'text-warning-600' : 'text-success-600'}">${icon(promoInactive ? 'alert-circle' : 'circle-check', 'size-4')}</span>
                <div class="min-w-0">
                  <div class="text-xs font-bold tracking-wide text-sand-900" dir="ltr">${esc(promo.code)}</div>
                  <div class="truncate text-[10px] ${promoInactive ? 'text-warning-700' : 'text-success-700'}">${esc(hint)}</div>
                </div>
              </div>
              <button type="button" data-action="remove-promo" class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-sand-500 transition hover:bg-white hover:text-danger-600" aria-label="حذف کد تخفیف">${icon('x', 'size-4')}</button>
            </div>`
          : `<form data-promo-form class="flex gap-2">
              <input name="code" type="text" autocomplete="off" placeholder="مثلاً AVINA10" aria-label="کد تخفیف" class="h-11 min-w-0 flex-1 rounded-xl border border-sand-300 bg-white px-3 text-sm tracking-wide text-sand-900 placeholder:tracking-normal placeholder:text-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/10 focus:outline-none" />
              <button type="submit" class="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-plum-50 px-4 text-xs font-bold text-plum-800 transition hover:bg-plum-100 active:scale-95">اعمال</button>
            </form>
            <p class="mt-2 text-[11px] leading-5 text-sand-400">کدهای نمایشی: <button type="button" data-action="use-promo" data-code="AVINA10" class="cursor-pointer font-medium text-plum-700 hover:underline">AVINA10</button> (۱۰٪) یا <button type="button" data-action="use-promo" data-code="WELCOME" class="cursor-pointer font-medium text-plum-700 hover:underline">WELCOME</button> (۱۰۰ هزار تومان)</p>`}`;
    }

    function bind() {
      const scope = root.firstElementChild;
      if (!scope) return;

      scope.addEventListener('click', async (e) => {
        const t = e.target instanceof Element ? e.target : null;
        if (!t) return;

        const step = t.closest('[data-action="qty-inc"], [data-action="qty-dec"]');
        if (step) {
          const key = step.closest('[data-key]')?.dataset.key;
          const line = shop.state.cart.find((i) => i.key === key);
          if (!line) return;
          const delta = step.dataset.action === 'qty-inc' ? 1 : -1;
          if (line.qty + delta > 20) return toast('حداکثر ۲۰ عدد از هر محصول قابل سفارش است.', 'warning', { duration: 1800 });
          if (line.qty + delta <= 0) {
            shop.removeItem(key);
            toast('محصول از سبد حذف شد.', 'info', { duration: 1600 });
          } else {
            shop.setQty(key, line.qty + delta);
          }
          paint();
          return;
        }

        const remove = t.closest('[data-action="remove-item"]');
        if (remove) {
          const key = remove.dataset.key;
          const name = cartLines().find((l) => l.key === key)?.product.name ?? 'محصول';
          shop.removeItem(key);
          toast(`«${esc(name)}» از سبد خرید حذف شد.`, 'info', { duration: 1800 });
          paint();
          return;
        }

        if (t.closest('[data-action="remove-promo"]')) {
          shop.removePromo();
          toast('کد تخفیف حذف شد.', 'info', { duration: 1600 });
          paint();
          return;
        }

        const use = t.closest('[data-action="use-promo"]');
        if (use) {
          const res = shop.applyPromo(use.dataset.code);
          toast(res.message, res.ok ? 'success' : 'error', { duration: 2200 });
          if (res.ok) paint();
          return;
        }

        if (t.closest('[data-action="clear-cart"]')) {
          if (!shop.state.cart.length) return;
          const ok = await confirmDialog({
            title: 'خالی کردن سبد خرید',
            text: 'همه اقلام سبد خرید حذف شوند؟ این کار قابل بازگشت نیست.',
            confirmLabel: 'بله، خالی کن',
            tone: 'danger',
            iconName: 'trash',
          });
          if (ok) {
            shop.clearCart();
            toast('سبد خرید خالی شد.', 'info', { duration: 1600 });
            paint();
          }
        }
      });

      scope.querySelectorAll('[data-promo-form]').forEach((form) => {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const code = new FormData(form).get('code')?.toString() ?? '';
          if (!code.trim()) {
            toast('کد تخفیف را وارد کنید.', 'warning', { duration: 1800 });
            return;
          }
          const res = shop.applyPromo(code);
          toast(res.message, res.ok ? 'success' : 'error', { duration: 2400 });
          if (res.ok) paint();
        });
      });
    }

    paint();
  },
};
