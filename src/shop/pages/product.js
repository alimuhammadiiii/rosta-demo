// Product details: gallery, variant + quantity picker, add to cart, info tabs, reviews, similar items.

import { esc } from '../../core/dom.js';
import { num, toFa, dec } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { avatar, emptyState, button, keyValue } from '../../ui/primitives.js';
import { toast } from '../../ui/overlay.js';
import { productBySlug, categoryById, brandById, products, reviewsFor, usageSteps } from '../data.js';
import { productImage, productCard, priceTag, discountChip, stars, wishlistButton, sectionHead, breadcrumbs, featureBadge } from '../components.js';
import { shop } from '../state.js';

const tabs = [
  { id: 'desc', label: 'توضیحات' },
  { id: 'specs', label: 'مشخصات' },
  { id: 'reviews', label: 'نظرات' },
];

function similarTo(product) {
  const same = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).sort((a, b) => b.sold - a.sold);
  const others = products.filter((p) => p.categoryId !== product.categoryId && p.id !== product.id).sort((a, b) => b.sold - a.sold);
  return [...same, ...others].slice(0, 4);
}

export default {
  render({ root, params }) {
    const product = productBySlug(params.slug);
    if (!product) {
      root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 py-16 md:px-6 lg:px-8">${emptyState({
        iconName: 'search',
        title: 'این محصول پیدا نشد',
        text: 'ممکن است حذف شده باشد یا نشانی آن درست نباشد.',
        action: button({ label: 'دیدن همه محصولات', href: '#/products', iconName: 'grid', size: 'lg' }),
      })}</div>`;
      return;
    }

    const category = categoryById(product.categoryId);
    const brand = brandById(product.brandId);
    const reviews = reviewsFor(product);
    const similar = similarTo(product);
    const variants = product.variants ?? [];
    let selectedVariant = variants[0] ?? '';
    let qty = 1;
    const oos = !product.inStock;
    const OOS_LABEL = 'فعلاً ناموجود است';
    const usage = usageSteps(product.categoryId);

    const reviewPanel = `<div class="grid gap-4 md:grid-cols-[220px_1fr] md:gap-8">
        <div class="flex items-center gap-4 rounded-2xl bg-sand-50 p-4 md:flex-col md:items-start md:gap-2">
          <div class="text-4xl font-extrabold tabular text-sand-900">${dec(product.rating)}</div>
          <div>
            ${stars(product.rating, { size: 'size-4' })}
            <p class="mt-1 text-[11px] text-sand-500">از ${num(product.reviews)} نظر ثبت‌شده</p>
          </div>
        </div>
        <ul class="divide-y divide-sand-100">
          ${reviews
            .map(
              (r) => `<li class="flex gap-3 py-4 first:pt-0 last:pb-0">
                ${avatar(r.name, { size: 'sm' })}
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span class="text-xs font-semibold text-sand-900">${esc(r.name)}</span>
                    <span class="text-[10px] text-sand-400">${esc(r.date)}</span>
                  </div>
                  <div class="mt-1 flex items-center gap-2">${stars(r.rating, { size: 'size-3' })}<span class="text-[10px] text-success-600">${icon('circle-check', 'size-3 -mt-0.5 inline-block')} خرید تأییدشده</span></div>
                  <p class="mt-2 text-[13px] leading-6 text-sand-600">${esc(r.text)}</p>
                  <button type="button" class="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] text-sand-400 transition hover:text-plum-700">${icon('heart', 'size-3.5')} مفید بود (${num(r.helpful)})</button>
                </div>
              </li>`
            )
            .join('')}
        </ul>
      </div>`;

    root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-28 pt-0 md:px-6 md:pb-4 md:pt-6 lg:px-8">
      <div class="hidden md:block">
        ${breadcrumbs([
          { label: 'خانه', href: '#/' },
          { label: category?.name ?? 'محصولات', href: `#/products?cat=${product.categoryId}` },
          { label: product.name },
        ])}
      </div>

      <div class="md:grid md:grid-cols-2 md:items-start md:gap-8 lg:gap-12">
        <!-- Gallery stage -->
        <section class="relative -mx-4 md:sticky md:top-24 md:mx-0">
          ${productImage(product, { className: 'aspect-square w-full md:rounded-[28px] md:border md:border-sand-200 md:shadow-soft', imgClass: 'p-8 md:p-12', eager: true })}
          <div class="absolute inset-x-3 top-3 z-10 flex items-center justify-between md:hidden">
            <a href="#/products?cat=${product.categoryId}" class="inline-flex size-10 items-center justify-center rounded-full bg-white/95 text-sand-800 shadow-pop backdrop-blur transition active:scale-95" aria-label="بازگشت به ${esc(category?.name ?? 'محصولات')}">${icon('arrow-right', 'size-5')}</a>
            ${wishlistButton(product, { size: 'size-10' })}
          </div>
          <div class="pointer-events-none absolute inset-x-4 bottom-8 z-10 hidden items-center justify-between md:flex">
            <span class="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-medium text-sand-600 shadow-soft backdrop-blur">${icon('shield', 'size-3.5 text-success-600')} اصالت کالا تضمین‌شده</span>
            ${discountChip(product, 'px-3 py-1 text-xs')}
          </div>
          ${product.discount ? `<span class="absolute end-4 top-16 z-10 md:hidden">${discountChip(product, 'px-3 py-1 text-xs')}</span>` : ''}
        </section>

        <!-- Info -->
        <section class="relative -mt-5 rounded-t-[28px] bg-white px-4 pb-2 pt-5 shadow-[0_-10px_30px_-18px_rgb(31_26_29/0.25)] md:static md:m-0 md:rounded-none md:bg-transparent md:p-0 md:shadow-none">
          <div class="flex items-center justify-between gap-2">
            <a href="#/products?brand=${product.brandId}" class="text-xs font-semibold text-plum-700 transition hover:text-plum-900">${esc(product.brand)}</a>
            <span class="text-[11px] text-sand-400">${esc(brand?.nameEn ?? product.brandEn)}</span>
          </div>

          <h1 class="mt-1.5 text-xl font-extrabold leading-8 text-sand-900 md:text-[28px] md:leading-[1.45]">${esc(product.name)}</h1>
          <p class="mt-1 text-[13px] leading-6 text-sand-500 md:text-sm">${esc(product.short)}</p>

          <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            ${stars(product.rating, { size: 'size-4', showValue: true })}
            <span class="text-[11px] text-sand-400">(${num(product.reviews)} نظر)</span>
            <span class="hidden text-sand-200 sm:inline">|</span>
            <span class="text-[11px] text-sand-500">${num(product.sold)} خرید موفق</span>
          </div>

          <!-- Reference-inspired feature circles -->
          <div class="mt-5 grid grid-cols-3 gap-2 md:flex md:justify-start md:gap-6">
            ${product.badges.map((b) => featureBadge(b)).join('')}
          </div>

          <div class="mt-5 rounded-2xl border border-sand-200 bg-sand-50/60 p-4">
            <div class="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div class="mb-1 text-[11px] text-sand-500">قیمت با تخفیف آوینا</div>
                ${priceTag(product, { size: 'lg' })}
              </div>
              ${product.oldPrice ? `<div class="text-end"><div class="text-[11px] text-sand-500">سود شما</div><div class="text-xs font-bold text-success-600">${num(product.oldPrice - product.price)} تومان</div></div>` : ''}
            </div>
            ${!product.inStock
              ? `<div class="mt-3 inline-flex items-center gap-1 rounded-full bg-danger-50 px-2.5 py-1 text-[11px] font-medium text-danger-600">${icon('circle-x', 'size-3.5')} ${OOS_LABEL}</div>`
              : product.lowStock
                ? `<div class="mt-3 inline-flex items-center gap-1 rounded-full bg-danger-50 px-2.5 py-1 text-[11px] font-medium text-danger-600">${icon('flame', 'size-3.5')} فقط چند عدد در انبار باقی مانده</div>`
                : `<div class="mt-3 inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-medium text-success-700">${icon('circle-check', 'size-3.5')} موجود در انبار آوینا</div>`}
          </div>

          <!-- Variants -->
          <div class="mt-5">
            <div class="mb-2 flex items-center justify-between">
              <span class="text-xs font-semibold text-sand-800">${variants.length ? 'انتخاب تنوع' : 'حجم / وزن'}</span>
              <span class="text-[11px] text-sand-500" data-variant-label>${esc(selectedVariant || product.size)}</span>
            </div>
            ${variants.length
              ? `<div class="flex flex-wrap gap-2" role="radiogroup" aria-label="تنوع محصول">
                  ${variants
                    .map(
                      (v) =>
                        `<button type="button" role="radio" aria-checked="${v === selectedVariant}" tabindex="${v === selectedVariant ? 0 : -1}" data-variant="${esc(v)}" class="inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-xs font-medium transition ${v === selectedVariant ? 'border-plum-700 bg-plum-700 text-white shadow-soft' : 'border-sand-200 bg-white text-sand-700 hover:border-plum-300 hover:text-plum-700'}">${esc(v)}</button>`
                    )
                    .join('')}
                </div>`
              : `<div class="inline-flex h-9 items-center gap-1.5 rounded-full border border-plum-200 bg-plum-50 px-3.5 text-xs font-medium text-plum-700">${icon('box', 'size-3.5')} ${esc(product.size)}</div>`}
          </div>

          <!-- Quantity + actions (desktop) -->
          <div class="mt-5 hidden items-center gap-2.5 md:flex">
            ${oos
              ? `<span data-pdp-oos aria-disabled="true" title="${OOS_LABEL}" class="inline-flex h-12 flex-1 cursor-not-allowed select-none items-center justify-center gap-2 rounded-full bg-sand-100 px-6 text-sm font-bold text-sand-500">${icon('circle-x', 'size-[18px]')} ${OOS_LABEL}</span>`
              : `<div class="inline-flex h-12 items-center rounded-full border border-sand-200 bg-white p-1">
                  <button type="button" data-pdp-qty="inc" class="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-sand-800 transition hover:bg-sand-100 active:scale-95" aria-label="افزودن یکی">${icon('plus', 'size-4')}</button>
                  <span class="min-w-9 text-center text-sm font-bold tabular text-sand-900" data-pdp-qty-value>۱</span>
                  <button type="button" data-pdp-qty="dec" class="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-sand-800 transition hover:bg-sand-100 active:scale-95" aria-label="کم کردن یکی">${icon('minus', 'size-4')}</button>
                </div>
                <button type="button" data-pdp-add class="inline-flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-plum-700 px-4 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99] lg:px-6">${icon('bag', 'size-[18px]')} افزودن به سبد خرید</button>
                <button type="button" data-pdp-buy class="hidden h-12 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-sand-300 bg-white px-5 text-sm font-semibold text-sand-800 transition hover:border-plum-300 hover:text-plum-800 lg:inline-flex">خرید سریع</button>`}
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-sand-500">
            <span class="inline-flex items-center gap-1.5">${icon('truck', 'size-4 text-plum-600')} ارسال رایگان بالای ۱٫۵ میلیون تومان</span>
            <span class="inline-flex items-center gap-1.5">${icon('rotate', 'size-4 text-plum-600')} ۷ روز ضمانت بازگشت</span>
            <span class="inline-flex items-center gap-1.5">${icon('wallet', 'size-4 text-plum-600')} پرداخت در محل یا آنلاین</span>
          </div>
        </section>
      </div>

      <!-- Info tabs -->
      <section class="mt-8 md:mt-12">
        <div data-pdp-tabs role="tablist" aria-label="اطلاعات محصول" class="no-scrollbar flex gap-6 overflow-x-auto border-b border-sand-200">
          ${tabs
            .map(
              (t, i) =>
                `<button type="button" role="tab" data-pdp-tab="${t.id}" aria-selected="${i === 0}" class="relative shrink-0 cursor-pointer whitespace-nowrap pb-3 text-sm font-semibold transition ${i === 0 ? 'text-plum-700 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-plum-700' : 'text-sand-500 hover:text-sand-900'}">${t.label}${t.id === 'reviews' ? ` <span class="text-[11px] font-medium text-sand-400">(${toFa(reviews.length)})</span>` : ''}</button>`
            )
            .join('')}
        </div>
        <div class="pt-5">
          <div data-pdp-panel="desc" class="text-[13px] leading-7 text-sand-600">
            <p>${esc(product.description)}</p>
            <h3 class="mt-5 mb-2 text-sm font-bold text-sand-900">روش استفاده</h3>
            <ul class="space-y-1.5">
              ${usage.map((s) => `<li class="flex items-start gap-2">${icon('circle-check', 'size-4 text-plum-500 mt-1')}<span>${s}</span></li>`).join('')}
            </ul>
            <div class="mt-5 rounded-xl bg-blush-50/70 px-4 py-3 text-xs leading-6 text-blush-700">${icon('info', 'size-4 -mt-0.5 inline-block')} ${product.categoryId === 'tools' ? 'این متن صرفاً نمونه نمایشی است. ابزار را به‌طور مرتب تمیز کنید و دور از دست کودکان نگه دارید.' : 'این متن صرفاً نمونه نمایشی است. در صورت داشتن پوست حساس، ترکیبات را با پزشک بررسی کنید.'}</div>
          </div>

          <div data-pdp-panel="specs" class="hidden">
            <dl class="grid gap-x-10 md:grid-cols-2">
              ${keyValue('برند', esc(product.brand))}
              ${keyValue('نام لاتین', `<span dir="ltr" class="inline-block text-xs">${esc(product.nameEn)}</span>`)}
              ${keyValue('دسته‌بندی', `<a href="#/products?cat=${product.categoryId}" class="text-plum-700 hover:underline">${esc(category?.name ?? '')}</a>`)}
              ${keyValue('حجم / وزن', esc(product.size))}
              ${keyValue('کد محصول', `<span dir="ltr" class="text-xs">AV-${esc(product.slug.slice(0, 10).toUpperCase())}</span>`)}
              ${keyValue('کشور برند', esc(brand?.country ?? '—'))}
              ${keyValue('نگهداری', 'دور از نور مستقیم و گرما')}
              ${keyValue('گارانتی', 'ضمانت اصالت و بازگشت ۷ روزه آوینا')}
            </dl>
          </div>

          <div data-pdp-panel="reviews" class="hidden">${reviewPanel}</div>
        </div>
      </section>

      <!-- Similar -->
      <section class="mt-10 md:mt-14">
        ${sectionHead({ title: 'محصولات مشابه', subtitle: 'شاید این‌ها را هم دوست داشته باشی', href: `#/products?cat=${product.categoryId}`, linkLabel: 'همه این دسته' })}
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">${similar.map((p) => productCard(p)).join('')}</div>
      </section>
    </div>

    <!-- Mobile sticky add bar -->
    <div class="shop-sticky-bar fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur-md md:hidden">
      <div class="flex items-center gap-3">
        ${oos
          ? `<button type="button" data-pdp-oos aria-disabled="true" class="inline-flex h-12 flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-full bg-sand-100 px-3 text-[13px] font-bold text-sand-500">
              ${icon('circle-x', 'size-[18px]')}
              <span class="truncate">${OOS_LABEL}</span>
              <span class="shrink-0 rounded-full bg-sand-200 px-2 py-0.5 text-[11px] tabular">${num(product.price)}</span>
            </button>`
          : `<div class="inline-flex h-12 shrink-0 items-center rounded-full border border-sand-200 bg-white p-1">
              <button type="button" data-pdp-qty="inc" class="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-sand-800 transition hover:bg-sand-100 active:scale-95" aria-label="افزودن یکی">${icon('plus', 'size-4')}</button>
              <span class="min-w-7 text-center text-sm font-bold tabular text-sand-900" data-pdp-qty-value>۱</span>
              <button type="button" data-pdp-qty="dec" class="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-sand-800 transition hover:bg-sand-100 active:scale-95" aria-label="کم کردن یکی">${icon('minus', 'size-4')}</button>
            </div>
            <button type="button" data-pdp-add class="inline-flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-700 px-3 text-[13px] font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99]">
              ${icon('bag', 'size-[18px]')}
              <span class="truncate">افزودن به سبد</span>
              <span class="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold tabular">${num(product.price)}</span>
            </button>`}
      </div>
    </div>`;

    const scope = root.firstElementChild;

    /* ── Variant selection ── */
    scope.querySelectorAll('[data-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedVariant = btn.dataset.variant;
        scope.querySelectorAll('[data-variant]').forEach((b) => {
          const on = b === btn;
          b.setAttribute('aria-checked', String(on));
          b.tabIndex = on ? 0 : -1;
          b.className = `inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-xs font-medium transition ${on ? 'border-plum-700 bg-plum-700 text-white shadow-soft' : 'border-sand-200 bg-white text-sand-700 hover:border-plum-300 hover:text-plum-700'}`;
        });
        const label = scope.querySelector('[data-variant-label]');
        if (label) label.textContent = selectedVariant;
      });
    });

    /* ── Quantity ── */
    const qtyEls = scope.querySelectorAll('[data-pdp-qty-value]');
    const paintQty = () => qtyEls.forEach((el) => (el.textContent = toFa(qty)));
    scope.querySelectorAll('[data-pdp-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        qty = Math.max(1, Math.min(10, qty + (btn.dataset.pdpQty === 'inc' ? 1 : -1)));
        paintQty();
      });
    });

    scope.querySelectorAll('[data-pdp-oos]').forEach((b) => b.addEventListener('click', () => toast('این محصول فعلاً ناموجود است؛ به‌محض تأمین، در صفحه محصول نمایش داده می‌شود.', 'warning', { duration: 2400 })));

    /* ── Add to cart ── */
    const add = (goCheckout = false) => {
      if (!product.inStock) {
        toast('این محصول فعلاً ناموجود است.', 'warning', { duration: 2000 });
        return;
      }
      shop.addToCart(product.id, { variant: selectedVariant, qty });
      if (goCheckout) {
        location.hash = '#/checkout';
        return;
      }
      toast(
        `<span>«${esc(product.name)}»${selectedVariant ? ` (${esc(selectedVariant)})` : ''} به سبد خرید اضافه شد.</span> <a href="#/cart" class="ms-1 shrink-0 font-bold text-blush-200 underline underline-offset-4">مشاهده سبد</a>`,
        'success',
        { duration: 2600 }
      );
    };
    scope.querySelectorAll('[data-pdp-add]').forEach((b) => b.addEventListener('click', () => add(false)));
    scope.querySelectorAll('[data-pdp-buy]').forEach((b) => b.addEventListener('click', () => add(true)));

    /* ── Tabs ── */
    const tabBtns = scope.querySelectorAll('[data-pdp-tab]');
    const panels = scope.querySelectorAll('[data-pdp-panel]');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => {
          const on = b === btn;
          b.setAttribute('aria-selected', String(on));
          b.className = `relative shrink-0 cursor-pointer whitespace-nowrap pb-3 text-sm font-semibold transition ${on ? 'text-plum-700 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-plum-700' : 'text-sand-500 hover:text-sand-900'}`;
        });
        panels.forEach((p) => p.classList.toggle('hidden', p.dataset.pdpPanel !== btn.dataset.pdpTab));
      });
    });

  },
};
