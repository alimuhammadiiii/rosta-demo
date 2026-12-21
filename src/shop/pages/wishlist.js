// Wishlist: products the visitor saved for later, persisted in localStorage.

import { esc } from '../../core/dom.js';
import { num } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { emptyState, button } from '../../ui/primitives.js';
import { toast } from '../../ui/overlay.js';
import { productById } from '../data.js';
import { productCard, sectionHead } from '../components.js';
import { shop } from '../state.js';

export default {
  render({ root }) {
    function paint() {
      const items = shop.state.wishlist.map((id) => productById(id)).filter(Boolean);

      if (!items.length) {
        root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-16 pt-3 md:px-6 md:pt-6 lg:px-8">
          <div class="mb-4 flex items-center gap-2">
            <a href="#/" class="inline-flex size-10 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft" aria-label="بازگشت به خانه">${icon('arrow-right', 'size-5')}</a>
            <h1 class="text-lg font-extrabold text-sand-900 md:text-2xl">علاقه‌مندی‌ها</h1>
          </div>
          <div class="rounded-3xl border border-sand-200 bg-white shadow-soft">
            ${emptyState({
              iconName: 'heart',
              title: 'هنوز چیزی را نشان نکرده‌ای',
              text: 'با زدن قلب روی هر محصول، آن را همین‌جا نگه دار تا بعداً راحت پیدایش کنی. این لیست در همین مرورگر ذخیره می‌شود.',
              action: button({ label: 'دیدن محصولات', href: '#/products', iconName: 'grid', size: 'lg' }),
            })}
          </div>
        </div>`;
        return;
      }

      root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-14 pt-3 md:px-6 md:pt-6 lg:px-8">
        <div class="mb-5 flex items-center gap-2 md:mb-6">
          <a href="#/" class="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft md:hidden" aria-label="بازگشت به خانه">${icon('arrow-right', 'size-5')}</a>
          <div class="min-w-0 flex-1">
            <h1 class="flex items-center gap-2 text-xl font-extrabold text-sand-900 md:text-2xl">
              ${icon('heart', 'size-5 text-blush-500 md:size-6')} علاقه‌مندی‌های من
              <span class="rounded-full bg-blush-50 px-2.5 py-0.5 text-xs font-bold text-blush-600">${num(items.length)} کالا</span>
            </h1>
            <p class="mt-0.5 text-xs text-sand-500 md:text-sm">هر کالا که این‌جاست در مرورگر خودت ذخیره شده و قیمت آن به‌روز نمایش داده می‌شود.</p>
          </div>
          <button type="button" data-action="wish-add-all" class="hidden h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-plum-700 px-4 text-xs font-semibold text-white shadow-soft transition hover:bg-plum-800 active:scale-95 md:inline-flex">
            ${icon('bag', 'size-4')} افزودن همه به سبد
          </button>
        </div>

        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-5 xl:grid-cols-5">
          ${items.map((p) => productCard(p)).join('')}
        </div>

        <div class="mt-6 flex md:hidden">
          <button type="button" data-action="wish-add-all" class="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-700 px-5 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99]">
            ${icon('bag', 'size-[18px]')} افزودن همه به سبد خرید
          </button>
        </div>

        <p class="mt-8 text-center text-[11px] text-sand-400">${icon('info', 'size-3.5 -mt-0.5 inline-block')} با حذف کالا از علاقه‌مندی‌ها، فقط از همین لیست پاک می‌شود.</p>
      </div>`;

      bind();
    }

    function bind() {
      const scope = root.firstElementChild;
      if (!scope) return;
      scope.addEventListener('click', (e) => {
        const t = e.target instanceof Element ? e.target : null;
        if (!t) return;

        const heart = t.closest('[data-action="wishlist"]');
        if (heart) {
          e.stopPropagation();
          const id = heart.dataset.id;
          const name = productById(id)?.name ?? 'محصول';
          const added = shop.toggleWishlist(id);
          if (!added) toast(`«${esc(name)}» از علاقه‌مندی‌ها حذف شد.`, 'info', { duration: 1800 });
          paint();
          return;
        }

        if (t.closest('[data-action="wish-add-all"]')) {
          const available = itemsAvailable(shop.state.wishlist);
          if (!available.length) {
            toast('کالاهای این لیست فعلاً ناموجود هستند.', 'warning', { duration: 2000 });
            return;
          }
          available.forEach((p) => shop.addToCart(p.id, { qty: 1 }));
          toast(`${toFaCount(available.length)} کالای موجود به سبد خرید اضافه شد.`, 'success', { duration: 2200 });
        }
      });
    }

    paint();
  },
};

const itemsAvailable = (ids) => ids.map((id) => productById(id)).filter((p) => p && p.inStock);
const toFaCount = (n) => num(n);
