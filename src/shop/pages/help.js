// Help centre: shipping, returns, FAQ and contact (mock content for the demo).

import { esc } from '../../core/dom.js';
import { toFa } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { breadcrumbs } from '../components.js';

const FAQ = [
  { q: 'آیا محصولات آوینا اصل هستند؟', a: 'بله؛ همه محصولات این نسخه نمایشی از برندهای معتبر انتخاب شده‌اند و ضمانت اصالت آوینا دارند. در نسخه واقعی، کد رهگیری اصالت روی بسته‌بندی درج می‌شود.' },
  { q: 'ارسال چقدر طول می‌کشد؟', a: 'سفارش‌های تهران و کرج با ارسال اکسپرس در همان روز یا روز کاری بعد می‌رسند. برای سایر شهرها پست پیشتاز بین ۲ تا ۴ روز کاری زمان می‌برد.' },
  { q: 'هزینه ارسال چطور محاسبه می‌شود؟', a: 'برای سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان ارسال با پست پیشتاز رایگان است. زیر این مبلغ، هزینه پست ۴۹٬۰۰۰ تومان و ارسال اکسپرس ۸۹٬۰۰۰ تومان است. تحویل حضوری از فروشگاه رایگان است.' },
  { q: 'می‌توانم کالا را پس بدهم؟', a: 'تا ۷ روز پس از تحویل، در صورتی که پلمب کالا باز نشده و بسته‌بندی آسیب ندیده باشد، می‌توانید کالا را بازگردانید. محصولات بهداشتی بازشده قابل بازگشت نیستند.' },
  { q: 'پرداخت در محل دارید؟', a: 'بله؛ برای همه شهرهای ایران امکان پرداخت نقدی یا با کارت‌خوان هنگام تحویل وجود دارد. پرداخت آنلاین این نسخه نمایشی است و مبلغی از حساب شما کسر نمی‌شود.' },
  { q: 'اطلاعات من کجا ذخیره می‌شود؟', a: 'این یک دموی صرفاً فرانت‌اند است. سبد خرید، علاقه‌مندی‌ها و سفارش‌های نمایشی فقط در حافظه مرورگر خودتان (localStorage) می‌مانند و به هیچ سروری ارسال نمی‌شوند.' },
];

const card = (id, iconName, title, body) => `<section id="${id}" class="scroll-mt-28 rounded-2xl border border-sand-200 bg-white p-5 shadow-soft md:p-6">
  <div class="mb-3 flex items-center gap-2.5">
    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-600">${icon(iconName, 'size-5')}</span>
    <h2 class="text-base font-extrabold text-sand-900 md:text-lg">${esc(title)}</h2>
  </div>
  ${body}
</section>`;

const rows = (list) =>
  list.map(([t, d]) => `<li class="flex items-start gap-2 text-[13px] leading-7 text-sand-600">${icon('circle-check', 'size-4 mt-1.5 shrink-0 text-plum-500')}<span><b class="font-semibold text-sand-800">${esc(t)}</b> — ${esc(d)}</span></li>`).join('');

export default {
  render({ root, query }) {
    root.innerHTML = `<div class="mx-auto max-w-[1040px] px-4 pb-16 pt-4 md:px-6 md:pt-8 lg:px-8">
      <div class="hidden md:block">${breadcrumbs([{ label: 'خانه', href: '#/' }, { label: 'خدمات مشتریان' }])}</div>
      <div class="flex items-start gap-3">
        <a href="#/" class="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft md:hidden" aria-label="بازگشت به خانه">${icon('arrow-right', 'size-5')}</a>
        <div class="min-w-0">
          <h1 class="text-xl font-extrabold text-sand-900 md:text-3xl">خدمات مشتریان</h1>
          <p class="mt-1 text-xs leading-6 text-sand-500 md:text-sm">پاسخ پرسش‌های رایج درباره ارسال، بازگشت کالا و خرید از آوینا. این محتوا نمایشی است.</p>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        ${[
          ['#/help?sec=shipping', 'truck', 'ارسال و تحویل'],
          ['#/help?sec=returns', 'rotate', 'بازگشت کالا'],
          ['#/help?sec=faq', 'info', 'پرسش‌های متداول'],
          ['#/help?sec=contact', 'smartphone', 'تماس با ما'],
        ]
          .map(
            ([href, ic, label]) =>
              `<a href="${href}" class="flex items-center justify-center gap-2 rounded-xl border border-sand-200 bg-white px-3 py-3 text-xs font-semibold text-sand-700 shadow-soft transition hover:border-plum-200 hover:text-plum-800">${icon(ic, 'size-4 text-plum-600')} ${label}</a>`
          )
          .join('')}
      </div>

      <div class="mt-6 space-y-4 md:mt-8 md:space-y-5">
        ${card(
          'shipping',
          'truck',
          'ارسال و تحویل',
          `<ul class="space-y-1.5">${rows([
            ['تهران و کرج', 'ارسال اکسپرس ۸۹٬۰۰۰ تومان، تحویل ۲۴ ساعته'],
            ['سایر شهرها', 'پست پیشتاز ۴۹٬۰۰۰ تومان، تحویل ۲ تا ۴ روز کاری'],
            ['ارسال رایگان', 'سفارش‌های بالای ۱٬۵۰۰٬۰۰۰ تومان با پست پیشتاز رایگان'],
            ['تحویل حضوری', 'فروشگاه آوینا، تهران — رایگان، امروز'],
          ])}</ul>`
        )}
        ${card(
          'returns',
          'rotate',
          'بازگشت و تعویض کالا',
          `<p class="text-[13px] leading-7 text-sand-600">تا ۷ روز پس از تحویل می‌توانید کالای خریداری‌شده را بازگردانید. شرط بازگشت، سالم بودن پلمب و بسته‌بندی است. برای کالاهای معیوب یا ارسال اشتباه، هزینه بازگشت با آوینا است.</p>
           <ol class="mt-3 space-y-2 text-[13px] leading-6 text-sand-600">
             <li class="flex gap-2"><span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-plum-50 text-[10px] font-bold text-plum-700">۱</span> از طریق تلفن پشتیبانی یا بخش تماس با ما درخواست بازگشت ثبت کنید.</li>
             <li class="flex gap-2"><span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-plum-50 text-[10px] font-bold text-plum-700">۲</span> کالا را همراه با بسته‌بندی اصلی و فاکتور به پیک تحویل دهید.</li>
             <li class="flex gap-2"><span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-plum-50 text-[10px] font-bold text-plum-700">۳</span> پس از بررسی، مبلغ طی ۷۲ ساعت کاری بازگردانده می‌شود.</li>
           </ol>`
        )}
        <section id="faq" class="scroll-mt-28 rounded-2xl border border-sand-200 bg-white p-5 shadow-soft md:p-6">
          <div class="mb-3 flex items-center gap-2.5">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-600">${icon('info', 'size-5')}</span>
            <h2 class="text-base font-extrabold text-sand-900 md:text-lg">پرسش‌های متداول</h2>
          </div>
          <div class="divide-y divide-sand-100">
            ${FAQ.map(
              (f, i) => `<details class="group py-3 first:pt-0 last:pb-0" ${i === 0 ? 'open' : ''}>
                <summary class="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold text-sand-800 transition hover:text-plum-800">
                  <span>${esc(f.q)}</span>
                  <span class="shrink-0 text-sand-400 transition group-open:rotate-180">${icon('chevron-down', 'size-4')}</span>
                </summary>
                <p class="mt-2 text-[13px] leading-7 text-sand-600">${esc(f.a)}</p>
              </details>`
            ).join('')}
          </div>
        </section>
        ${card(
          'contact',
          'smartphone',
          'تماس با ما',
          `<div class="grid gap-3 text-[13px] leading-6 text-sand-600 sm:grid-cols-3">
            <div class="rounded-xl bg-sand-50 p-3.5"><div class="mb-1 flex items-center gap-1.5 text-xs font-bold text-sand-900">${icon('headphones', 'size-4 text-plum-600')} تلفن پشتیبانی</div><a href="tel:02188774455" dir="ltr" class="tabular text-plum-700 hover:underline">۰۲۱-۸۸۷۷۴۴۵۵</a></div>
            <div class="rounded-xl bg-sand-50 p-3.5"><div class="mb-1 flex items-center gap-1.5 text-xs font-bold text-sand-900">${icon('clock', 'size-4 text-plum-600')} ساعات پاسخ‌گویی</div>شنبه تا پنجشنبه، ۹ تا ۱۸</div>
            <div class="rounded-xl bg-sand-50 p-3.5"><div class="mb-1 flex items-center gap-1.5 text-xs font-bold text-sand-900">${icon('store', 'size-4 text-plum-600')} فروشگاه حضوری</div>تهران، خیابان ولیعصر، پلاک ۱۲۰۰</div>
          </div>
          <p class="mt-3 rounded-xl bg-info-50 px-3.5 py-2.5 text-[11px] leading-6 text-info-700">${icon('info', 'size-3.5 -mt-0.5 inline-block')} این یک فروشگاه نمایشی است؛ شماره‌ها و نشانی واقعی نیستند و پیامی ارسال نمی‌شود.</p>`
        )}
      </div>
      <p class="mt-6 text-center text-[11px] text-sand-400">آخرین به‌روزرسانی محتوای نمایشی: ${toFa('۱۴۰۵/۰۹/۳۰')}</p>
    </div>`;

    const sec = String(query?.sec ?? '');
    if (sec) {
      requestAnimationFrame(() => {
        const target = root.querySelector(`#${CSS.escape(sec)}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  },
};
