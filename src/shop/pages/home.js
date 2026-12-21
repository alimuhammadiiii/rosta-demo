// Storefront home: hero, categories, deal of the day, bestsellers, new arrivals.

import { esc } from '../../core/dom.js';
import { num, toFa } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { categories, categoryCount, products, productBySlug, brands } from '../data.js';
import { productCard, productImage, priceTag, stars, sectionHead, trustItem, discountChip } from '../components.js';

const hero = productBySlug('chanel-coco-mademoiselle-edp') ?? products[0];
const second = productBySlug('dior-jadore-edp') ?? products[1];
const third = productBySlug('loreal-revitalift-gift-set') ?? products[2];

const bestsellers = products.filter((p) => p.bestseller).sort((a, b) => b.sold - a.sold).slice(0, 8);
const newest = products.filter((p) => p.isNew).slice(0, 4);
const deals = products.filter((p) => p.discount >= 15).sort((a, b) => b.discount - a.discount);
const deal = deals[0] ?? products[0];

const heroShot = (p, cls) =>
  `<span class="relative block size-full"><span class="absolute inset-0 flex items-center justify-center text-plum-200">${icon('droplet', 'size-8 md:size-12')}</span><img src="../images/products/${p.slug}.jpg" alt="${esc(p.name)}" loading="eager" class="relative size-full object-contain mix-blend-multiply ${cls}" onload="const ph=this.previousElementSibling;if(ph)ph.style.display='none'" onerror="this.style.display='none'" /></span>`;

const categoryChip = (c) => `<a href="#/products?cat=${c.id}" class="group flex w-20 shrink-0 flex-col items-center gap-2 text-center">
  <span class="flex size-14 items-center justify-center rounded-2xl border border-sand-200 bg-white text-plum-600 shadow-soft transition group-hover:-translate-y-0.5 group-hover:border-plum-200 group-hover:text-plum-800">${icon(c.icon, 'size-6')}</span>
  <span class="text-[11px] font-medium leading-4 text-sand-700">${esc(c.name)}</span>
</a>`;

const categoryTile = (c) => `<a href="#/products?cat=${c.id}" class="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sand-200 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-plum-200 hover:shadow-card">
  <span class="absolute -end-5 -top-5 size-20 rounded-full bg-gradient-to-br ${c.tint}"></span>
  <span class="relative flex size-11 items-center justify-center rounded-xl bg-plum-50 text-plum-600 transition group-hover:bg-plum-100">${icon(c.icon, 'size-[22px]')}</span>
  <div class="relative mt-6">
    <h3 class="text-sm font-bold text-sand-900">${esc(c.name)}</h3>
    <p class="mt-0.5 text-[11px] text-sand-500">${num(categoryCount(c.id))} محصول</p>
  </div>
</a>`;

const scrollCard = (p) => `<div class="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-auto">${productCard(p)}</div>`;

function countdownBlock() {
  return `<div class="flex items-center gap-1 md:gap-2" data-countdown aria-label="زمان باقی‌مانده تا پایان پیشنهاد">
    ${['ساعت', 'دقیقه', 'ثانیه']
      .map(
        (label, i) =>
          `${i ? '<span class="pb-4 text-sm font-bold text-sand-300 md:pb-6 md:text-lg">:</span>' : ''}<span class="flex flex-col items-center gap-1"><span data-cd="${i}" class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-sand-900 px-1.5 text-sm font-bold tabular text-white md:h-14 md:min-w-14 md:rounded-xl md:text-2xl">۰۰</span><span class="text-[9px] text-sand-400 md:text-[11px]">${label}</span></span>`
      )
      .join('')}
  </div>`;
}

const stockMeter = (p) => `<div class="mb-1.5 flex items-center justify-between text-[11px] text-sand-500"><span>${toFa(7)} از ${toFa(20)} فروش رفته</span><span class="text-blush-600">عجله کنید</span></div>
    <div class="h-1.5 overflow-hidden rounded-full bg-sand-100"><div class="h-full w-[35%] rounded-full bg-gradient-to-l from-blush-400 to-blush-600"></div></div>`;

export default {
  render({ root }) {
    root.innerHTML = `
    <div class="mx-auto max-w-[1320px] px-4 pb-2 pt-4 md:px-6 md:pt-6 lg:px-8">

      <!-- Mobile hero -->
      <section class="md:hidden">
        <div class="shop-glow relative overflow-hidden rounded-[26px] bg-gradient-to-bl from-plum-950 via-plum-900 to-plum-800 px-5 py-6 text-white shadow-pop">
          <span class="absolute -end-10 -top-10 size-40 rounded-full bg-blush-400/15"></span>
          <span class="absolute -bottom-12 -start-10 size-40 rounded-full bg-plum-500/20"></span>
          <div class="relative z-10 flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <span class="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-blush-100 backdrop-blur">${icon('sparkles', 'size-3')} کالکشن پاییز ۱۴۰۵</span>
              <h1 class="mt-3 text-[26px] font-extrabold leading-9">زیبایی،<br />به سبک آوینا</h1>
              <p class="mt-2 text-[11px] leading-5 text-plum-100/80">محصولات اصل، بسته‌بندی سالم<br />و ارسال سریع به سراسر ایران</p>
              <a href="#/products" class="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-bold text-plum-900 shadow-soft transition active:scale-95">خرید کن${icon('arrow-left', 'size-4')}</a>
            </div>
            <div class="relative h-40 w-28 shrink-0">
              <span class="absolute inset-0 rounded-2xl bg-white/95 shadow-pop"></span>
              <span class="absolute inset-1 overflow-hidden rounded-xl bg-gradient-to-b from-white to-blush-50">${heroShot(hero, 'p-2')}</span>
            </div>
          </div>
        </div>

        <a href="#/search" class="mt-3 flex h-11 items-center gap-2 rounded-full border border-sand-200 bg-white px-4 text-xs text-sand-400 shadow-soft">
          ${icon('search', 'size-[18px]')}<span class="flex-1 text-start">جست‌وجو در محصولات آوینا…</span><span class="flex size-7 items-center justify-center rounded-full bg-plum-50 text-plum-600">${icon('sliders', 'size-4')}</span>
        </a>
      </section>

      <!-- Desktop hero -->
      <section class="hidden md:block">
        <div class="relative overflow-hidden rounded-[32px] bg-gradient-to-bl from-plum-950 via-plum-900 to-plum-800 shadow-pop md:px-8 lg:px-14">
          <span class="absolute -end-24 -top-24 size-80 rounded-full bg-blush-400/10"></span>
          <span class="absolute -bottom-28 start-1/4 size-72 rounded-full bg-plum-500/20"></span>
          <div class="relative grid items-center gap-6 py-10 lg:grid-cols-2 lg:gap-10 lg:py-16">
            <div class="max-w-xl text-white">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-blush-100 backdrop-blur">${icon('sparkles', 'size-3.5')} کالکشن پاییز ۱۴۰۵ — انتخاب‌شده برای شما</span>
              <h1 class="mt-5 text-3xl font-extrabold leading-[1.3] xl:text-5xl xl:leading-[1.25]">زیبایی، به سبک آوینا</h1>
              <p class="mt-4 max-w-md text-sm leading-7 text-plum-100/80">از مراقبت روزانه پوست تا عطرهای ماندگار؛ بیش از ۴۰ محصول اصل از برندهای محبوب، با ضمانت اصالت و ارسال سریع.</p>
              <div class="mt-7 flex flex-wrap items-center gap-3">
                <a href="#/products" class="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-plum-900 shadow-soft transition hover:bg-blush-50 active:scale-[0.99]">شروع خرید${icon('arrow-left', 'size-4')}</a>
                <a href="#/products?sale=1" class="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-medium text-white transition hover:bg-white/10">${icon('percent', 'size-4')} پیشنهادهای امروز</a>
              </div>
              <div class="mt-8 flex items-center gap-5 text-xs text-plum-100/75">
                <span class="inline-flex items-center gap-1.5">${icon('shield', 'size-4 text-blush-200')} ضمانت اصالت کالا</span>
                <span class="inline-flex items-center gap-1.5">${icon('truck', 'size-4 text-blush-200')} ارسال ۲۴ ساعته</span>
              </div>
            </div>
            <div class="relative mx-auto h-[300px] w-full max-w-sm lg:h-[340px] lg:max-w-md">
              <div class="absolute end-2 top-2 h-56 w-40 rotate-6 overflow-hidden rounded-3xl bg-white p-3 shadow-pop lg:h-64 lg:w-48">${heroShot(hero)}</div>
              <div class="absolute start-2 top-20 h-40 w-32 -rotate-6 overflow-hidden rounded-3xl bg-white p-3 shadow-pop lg:start-6 lg:top-24 lg:h-44 lg:w-36">${heroShot(second)}</div>
              <div class="absolute bottom-0 end-20 h-36 w-28 rotate-3 overflow-hidden rounded-3xl bg-white p-3 shadow-pop lg:end-24 lg:h-40 lg:w-32">${heroShot(third)}</div>
              <span class="absolute end-4 bottom-14 rounded-2xl bg-white/95 px-3 py-2 text-[11px] font-bold text-plum-900 shadow-pop lg:end-6 lg:bottom-16">٪${toFa(hero.discount || 15)} تخفیف ویژه</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Trust strip -->
      <section class="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-sand-200 bg-white p-4 shadow-soft md:mt-6 md:grid-cols-4 md:gap-6 md:p-5">
        ${trustItem({ iconName: 'shield', title: 'ضمانت اصالت', text: 'کالای اورجینال برند' })}
        ${trustItem({ iconName: 'truck', title: 'ارسال سریع', text: 'تهران ۲۴ ساعته' })}
        ${trustItem({ iconName: 'banknote', title: 'پرداخت در محل', text: 'در سراسر ایران' })}
        ${trustItem({ iconName: 'rotate', title: '۷ روز بازگشت', text: 'بدون دردسر' })}
      </section>

      <!-- Categories -->
      <section class="mt-8 md:mt-12">
        <div class="md:hidden">${sectionHead({ title: 'دسته‌بندی‌ها', href: '#/categories', linkLabel: 'همه' })}</div>
        <div class="hidden md:block">${sectionHead({ title: 'دسته‌بندی‌ها', subtitle: 'هر چیزی که برای یک روتین کامل لازم داری', href: '#/categories' })}</div>
        <div class="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1 md:hidden">${categories.map(categoryChip).join('')}</div>
        <div class="hidden gap-4 md:grid md:grid-cols-4 lg:grid-cols-8">${categories.map(categoryTile).join('')}</div>
      </section>

      <!-- Deal of the day -->
      <section class="mt-8 md:mt-12">
        ${sectionHead({ title: 'پیشنهاد لحظه‌ای', subtitle: 'تا پایان امشب فرصت دارید', href: '#/products?sale=1' })}
        <div class="relative overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-card md:grid md:grid-cols-[1.1fr_1fr]">
          <div class="relative flex items-center gap-4 p-4 md:p-6">
            <div class="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-b ${deal.tint} md:size-44 lg:size-56">${productImage(deal, { className: 'size-full', imgClass: 'p-3' })}</div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                ${discountChip(deal)}
                <span class="truncate text-[11px] text-sand-500">${esc(deal.brand)}</span>
              </div>
              <h3 class="mt-1 line-clamp-2 text-sm font-bold leading-6 text-sand-900 md:text-lg md:leading-7">${esc(deal.name)}</h3>
              <div class="mt-1">${stars(deal.rating, { showValue: true, size: 'size-3' })}</div>
              <div class="mt-2">${priceTag(deal, { size: 'md' })}</div>
              <a href="#/products/${deal.slug}" class="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-plum-700 px-4 text-xs font-semibold text-white transition hover:bg-plum-800">مشاهده محصول${icon('arrow-left', 'size-3.5')}</a>
            </div>
          </div>
          <div class="relative overflow-hidden border-t border-sand-100 bg-sand-50/60 px-4 py-4 md:border-s md:border-t-0 md:px-6 md:py-8">
            <span class="pointer-events-none absolute -end-12 -top-12 hidden size-44 rounded-full bg-blush-100/80 md:block"></span>
            <span class="pointer-events-none absolute -bottom-14 -start-10 hidden size-40 rounded-full bg-plum-50 md:block"></span>
            <div class="relative flex items-center justify-between gap-3 md:flex md:h-full md:flex-col md:items-center md:justify-center md:gap-4 md:text-center">
              <span class="hidden size-12 items-center justify-center rounded-full bg-white text-blush-600 shadow-soft md:flex">${icon('clock', 'size-6')}</span>
              <div class="text-[11px] font-medium text-sand-500 md:text-xs md:font-bold md:text-sand-700">پایان پیشنهاد ویژه تا</div>
              ${countdownBlock()}
              <p class="hidden text-[11px] leading-5 text-sand-400 md:block">پس از این زمان، قیمت به حالت عادی برمی‌گردد.</p>
              <div class="hidden w-full max-w-[260px] md:block">${stockMeter(deal)}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Bestsellers -->
      <section class="mt-8 md:mt-12">
        ${sectionHead({ title: 'پرفروش‌ترین‌ها', subtitle: 'انتخاب هزاران مشتری آوینا', href: '#/products?sort=popular' })}
        <div class="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 md:pb-0">${bestsellers.map(scrollCard).join('')}</div>
      </section>

      <!-- Promo banner -->
      <section class="mt-8 grid gap-3 md:mt-12 md:grid-cols-2 md:gap-5">
        <div class="relative overflow-hidden rounded-2xl bg-gradient-to-l from-blush-500 to-blush-400 p-5 text-white shadow-card md:p-6">
          <span class="absolute -end-8 -top-8 size-32 rounded-full bg-white/15"></span>
          <span class="absolute -bottom-10 start-10 size-28 rounded-full bg-white/10"></span>
          <p class="relative text-[11px] font-medium text-white/80">هدیه اولین خرید</p>
          <h3 class="relative mt-1 text-xl font-extrabold md:text-2xl">۱۰٪ تخفیف با کد آوینا</h3>
          <p class="relative mt-1.5 text-[11px] text-white/85 md:text-xs">روی تمام سبد خرید، تا سقف ۳۰۰ هزار تومان</p>
          <button type="button" data-action="copy-promo" data-code="AVINA10" class="relative mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-xs font-bold text-blush-700 transition hover:bg-white active:scale-95">${icon('copy', 'size-3.5')} کپی کد AVINA10</button>
        </div>
        <div class="relative overflow-hidden rounded-2xl bg-gradient-to-l from-plum-900 to-plum-700 p-5 text-white shadow-card md:p-6">
          <span class="absolute -end-10 -bottom-10 size-40 rounded-full bg-blush-400/15"></span>
          <p class="relative text-[11px] font-medium text-plum-100/80">کالکشن عطر</p>
          <h3 class="relative mt-1 text-xl font-extrabold md:text-2xl">رایحه‌ای که می‌ماند</h3>
          <p class="relative mt-1.5 text-[11px] text-plum-100/75 md:text-xs">ادوپرفیوم‌های اصل با ماندگاری بالا</p>
          <a href="#/products?cat=perfume" class="relative mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-xs font-bold text-plum-900 transition hover:bg-white active:scale-95">دیدن عطرها${icon('arrow-left', 'size-3.5')}</a>
        </div>
      </section>

      <!-- New arrivals -->
      <section class="mt-8 md:mt-12">
        ${sectionHead({ title: 'تازه رسیده‌ها', subtitle: 'جدیدترین محصولات قفسه‌های آوینا', href: '#/products?sort=newest' })}
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">${newest.map((p) => productCard(p)).join('')}</div>
      </section>

      <!-- Brands -->
      <section class="mt-8 md:mt-12">
        ${sectionHead({ title: 'برندهای محبوب', subtitle: 'اصل، با ضمانت آوینا' })}
        <div class="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          ${brands
            .map(
              (b) =>
                `<a href="#/products?brand=${b.id}" class="flex shrink-0 items-center gap-2 rounded-xl border border-sand-200 bg-white px-3.5 py-2.5 shadow-soft transition hover:border-plum-200 hover:text-plum-800">
                  <span class="flex size-7 items-center justify-center rounded-full bg-plum-50 text-[11px] font-bold text-plum-700">${esc(b.nameFa.slice(0, 1))}</span>
                  <span class="text-xs font-medium text-sand-800">${esc(b.nameFa)}</span>
                </a>`
            )
            .join('')}
        </div>
      </section>
    </div>`;

    const timer = startCountdown(root);
    return { cleanup: timer };
  },
};

function startCountdown(root) {
  const nodes = root.querySelectorAll('[data-cd]');
  if (!nodes.length) return () => {};
  const tick = () => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const diff = Math.max(0, end - now);
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    [h, m, s].forEach((v, i) => {
      const node = root.querySelector(`[data-cd="${i}"]`);
      if (node) node.textContent = String(v).padStart(2, '0').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
    });
  };
  tick();
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}
