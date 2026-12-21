// Categories: a visual index of every aisle in the store.

import { esc } from '../../core/dom.js';
import { num } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { categories, categoryCount, products, brands, brandsOfCategory } from '../data.js';
import { productImage, sectionHead } from '../components.js';
import { pageHeading } from '../layout.js';

const representative = (catId) => products.find((p) => p.categoryId === catId && p.bestseller) ?? products.find((p) => p.categoryId === catId);

export default {
  render({ root }) {
    root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 py-5 md:px-6 md:py-8 lg:px-8">
      ${pageHeading({ title: 'دسته‌بندی‌ها', subtitle: 'از مراقبت پوست تا عطر و ابزار حرفه‌ای؛ مسیر خودت را انتخاب کن.' })}

      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        ${categories
          .map((c) => {
            const p = representative(c.id);
            return `<a href="#/products?cat=${c.id}" class="group relative flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-soft transition duration-300 hover:-translate-y-0.5 hover:border-plum-200 hover:shadow-card">
              <div class="relative">
                ${p ? productImage(p, { className: 'aspect-[4/3] w-full', imgClass: 'group-hover:scale-105' }) : ''}
                <span class="absolute start-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-plum-700 backdrop-blur">${icon(c.icon, 'size-3')} ${num(categoryCount(c.id))} محصول</span>
              </div>
              <div class="flex items-center justify-between gap-2 p-3.5">
                <div class="min-w-0">
                  <h2 class="line-clamp-2 text-sm font-bold leading-5 text-sand-900">${esc(c.name)}</h2>
                  <p class="mt-0.5 truncate text-[11px] text-sand-500">${esc(c.blurb)}</p>
                </div>
                <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-plum-50 text-plum-600 transition group-hover:bg-plum-700 group-hover:text-white">${icon('arrow-left', 'size-4')}</span>
              </div>
            </a>`;
          })
          .join('')}
      </div>

      <section class="mt-10">
        ${sectionHead({ title: 'خرید بر اساس برند', subtitle: 'برندهای اصل و پرفروش آوینا' })}
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          ${brands
            .map(
              (b) =>
                `<a href="#/products?brand=${b.id}" class="flex items-center gap-2.5 rounded-xl border border-sand-200 bg-white px-3 py-3 shadow-soft transition hover:border-plum-200 hover:shadow-card">
                  <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-plum-50 text-sm font-bold text-plum-700">${esc(b.nameFa.slice(0, 1))}</span>
                  <span class="min-w-0">
                    <span class="block truncate text-xs font-semibold text-sand-900">${esc(b.nameFa)}</span>
                    <span class="block truncate text-[10px] text-sand-500">${esc(b.nameEn)}</span>
                  </span>
                </a>`
            )
            .join('')}
        </div>
      </section>

      <section class="mt-10 rounded-2xl border border-sand-200 bg-white p-5 shadow-soft md:flex md:items-center md:justify-between md:gap-6 md:p-6">
        <div class="flex items-start gap-3">
          <span class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-blush-50 text-blush-600">${icon('sparkles', 'size-5')}</span>
          <div>
            <h2 class="text-sm font-bold text-sand-900">مطمئن نیستی از کجا شروع کنی؟</h2>
            <p class="mt-1 text-xs leading-6 text-sand-500">پرفروش‌ترین‌های هر دسته را ببین؛ انتخاب هزاران مشتری آوینا.</p>
          </div>
        </div>
        <a href="#/products?sort=popular" class="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-plum-700 px-5 text-xs font-semibold text-white transition hover:bg-plum-800 md:mt-0">پرفروش‌ترین‌ها${icon('arrow-left', 'size-4')}</a>
      </section>
    </div>`;
  },
};
