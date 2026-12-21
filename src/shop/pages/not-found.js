// Storefront 404 route.

import { emptyState, button } from '../../ui/primitives.js';

export default {
  render({ root }) {
    root.innerHTML = `<div class="mx-auto max-w-2xl px-4 py-12 md:px-6 md:py-20">
      <div class="rounded-3xl border border-sand-200 bg-white shadow-soft">
        ${emptyState({
          iconName: 'search',
          title: 'این صفحه پیدا نشد',
          text: 'نشانی را بررسی کن یا از میان محصولات آوینا چیزی برای خودت انتخاب کن. شاید صفحه جابه‌جا شده باشد.',
          action: `<div class="flex flex-wrap justify-center gap-2">${button({ label: 'صفحه اصلی', href: '#/', iconName: 'home', size: 'lg' })}${button({ label: 'همه محصولات', href: '#/products', iconName: 'grid', variant: 'outline', size: 'lg' })}</div>`,
        })}
      </div>
    </div>`;
  },
};
