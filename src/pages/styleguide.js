// Design-system showcase (not linked in the navigation): #/styleguide
// Used to review every component and token across screen widths.

import { pageHeader, button, iconButton, badge, card, segmented, tabs, avatar, emptyState, statCard, notice, iconTile, skeleton } from '../ui/primitives.js';
import { field, select, textarea, checkbox, toggleSwitch } from '../ui/form.js';
import { dataTable, mobileCard } from '../ui/table.js';
import { openModal, openDrawer, openMenu, toast, confirmDialog } from '../ui/overlay.js';
import { lineChart, barChart, donutChart, rankingBars, CHART_COLORS } from '../core/charts.js';
import { productCard, productRow, productThumb } from '../ui/product.js';
import { brandById, categoryById } from '../data/catalog.js';
import { on } from '../core/dom.js';
import { money, num } from '../core/format.js';

const section = (title, body, hint) =>
  `<section class="mb-8"><h2 class="mb-3 text-base font-bold text-sand-900">${title}</h2>${hint ? `<p class="mb-3 text-sm text-sand-500">${hint}</p>` : ''}${body}</section>`;

const swatch = (name, hex) =>
  `<div class="flex items-center gap-3 rounded-lg border border-sand-200 bg-white p-2"><span class="size-10 shrink-0 rounded-lg border border-black/5" style="background:#${hex}"></span><span class="min-w-0"><span class="block text-xs font-semibold text-sand-800">${name}</span><span class="block text-xs text-sand-500" dir="ltr">#${hex}</span></span></div>`;

const palette = (prefix, names) =>
  `<div class="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">${names.map(([n, hex]) => swatch(`${prefix} ${n}`, hex)).join('')}</div>`;

const PLUM = [['50', 'faf5f8'], ['100', 'f4e8ef'], ['200', 'e9cede'], ['300', 'd9a8c3'], ['400', 'c27a9e'], ['500', 'a55584'], ['600', '873b6b'], ['700', '6d2c56'], ['800', '592349'], ['900', '3e1836'], ['950', '2a0f25']];
const BLUSH = [['50', 'fdf3f5'], ['100', 'fbe6ea'], ['200', 'f6c9d2'], ['300', 'efa3b3'], ['400', 'e37c93'], ['500', 'd65c7a'], ['600', 'bd4362'], ['700', '9d3551']];
const SAND = [['50', 'fbf9fa'], ['100', 'f5f1f3'], ['200', 'ece5e8'], ['300', 'dcd2d7'], ['400', 'b3a8ae'], ['500', '8c8188'], ['600', '675d64'], ['700', '4a4247'], ['800', '322c30'], ['900', '1f1a1d'], ['950', '141013']];
const SEM = [['موفقیت', '1f8a5b'], ['هشدار', 'c47d0a'], ['خطا', 'd63a52'], ['اطلاع', '2e6fb8']];

export default {
  render({ store, root }) {
    const state = store.get();
    const products = state.products.slice(0, 4);
    const sample = (p) => ({ p, brand: brandById(p.brandId)?.nameFa, cat: categoryById(p.categoryId)?.name });

    root.innerHTML = `${pageHeader({ title: 'کیت رابط کاربری رستا', subtitle: 'مرور رنگ‌ها، تایپوگرافی و کامپوننت‌های پایه در این عرض صفحه' })}
    <div class="mx-auto max-w-6xl">
    ${section('رنگ‌های برند', `<div class="space-y-3">${palette('plum', PLUM)}${palette('blush', BLUSH)}${palette('sand', SAND)}<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">${SEM.map(([n, h]) => swatch(n, h)).join('')}</div></div>`)}
    ${section('تایپوگرافی', `<div class="space-y-3 rounded-xl border border-sand-200 bg-white p-4">
        <p class="text-2xl font-bold text-sand-900">عنوان اصلی — فروشگاه زیبایی آوینا</p>
        <p class="text-xl font-bold text-sand-900">عنوان بخش — موجودی انبار</p>
        <p class="text-base font-semibold text-sand-900">متن تأکیدی — ۱٬۲۹۰٬۰۰۰ تومان</p>
        <p class="text-sm leading-7 text-sand-700">متن بدنه — با ثبت هر فروش، موجودی محصول به‌صورت خودکار کم می‌شود و در تاریخچه ثبت می‌گردد. اعداد ۰۱۲۳۴۵۶۷۸۹ و لاتین 0123456789.</p>
        <p class="text-xs text-sand-500">متن کم‌ارتفاع — آخرین به‌روزرسانی: ۲۹ آذر ۱۴۰۵، ۱۴:۳۵</p>
      </div>`)}
    ${section('دکمه‌ها', `<div class="flex flex-wrap items-center gap-3 rounded-xl border border-sand-200 bg-white p-4">
        ${button({ label: 'اصلی', iconName: 'plus' })}${button({ label: 'ثانویه', variant: 'secondary', iconName: 'pencil' })}${button({ label: 'خط‌دار', variant: 'outline' })}${button({ label: 'ساده', variant: 'ghost' })}${button({ label: 'حذف', variant: 'danger', iconName: 'trash' })}${button({ label: 'موفق', variant: 'success', iconName: 'check' })}
        ${button({ label: 'کوچک', size: 'sm', variant: 'secondary' })}${iconButton('bell', { label: 'اعلان' })}${iconButton('search', { label: 'جست‌وجو', variant: 'solid' })}
      </div>`)}
    ${section('Badgeها', `<div class="flex flex-wrap items-center gap-2 rounded-xl border border-sand-200 bg-white p-4">${['neutral', 'plum', 'blush', 'success', 'warning', 'danger', 'info'].map((t) => badge({ neutral: 'عادی', plum: 'وفادار', blush: 'پرفروش', success: 'موجود', warning: 'کم‌موجودی', danger: 'منقضی‌شده', info: 'در انتظار' }[t], t, { dot: true })).join('')}</div>`)}
    ${section('فرم‌ها', `<div class="grid grid-cols-1 gap-4 rounded-xl border border-sand-200 bg-white p-4 md:grid-cols-2">
        ${field({ label: 'نام محصول', value: 'سرم ویتامین C ده درصد', required: true })}${field({ label: 'قیمت فروش (تومان)', value: '۱٬۴۵۰٬۰۰۰', inputmode: 'numeric' })}
        ${field({ label: 'شماره موبایل', placeholder: '۰۹۱۲ ۳۴۵ ۶۷۸۹', inputmode: 'tel', iconName: 'phone' })}${select({ label: 'دسته‌بندی', value: 'skincare', options: state.products.length ? [...new Map(state.products.map((p) => [p.categoryId, categoryById(p.categoryId)?.name])).entries()].map(([value, label]) => ({ value, label })) : [] })}
        ${field({ label: 'نمونه خطا', value: 'abc', error: 'این فیلد الزامی است.' })}${textarea({ label: 'توضیحات', placeholder: 'توضیحات اختیاری…' })}
        <div class="md:col-span-2 grid grid-cols-1 gap-2 sm:grid-cols-2">${checkbox({ label: 'ارسال پیامک وضعیت سفارش', checked: true })}${toggleSwitch({ label: 'هشدار کم‌موجودی', checked: true, hint: 'وقتی موجودی زیر حداقل برود اطلاع بده' })}</div>
      </div>`)}
    ${section('تب و کنترل بخش‌بندی', `<div class="space-y-4 rounded-xl border border-sand-200 bg-white p-4">${tabs({ value: 'a', items: [{ value: 'a', label: 'همه', count: 32 }, { value: 'b', label: 'کم‌موجودی', count: 6 }, { value: 'c', label: 'نزدیک انقضا', count: 3 }] })}${segmented({ name: 'نمای نمایش', value: 'grid', options: [{ value: 'grid', label: 'کارت', iconName: 'grid' }, { value: 'list', label: 'فهرست', iconName: 'list' }, { value: 'table', label: 'جدول', iconName: 'list' }] })}</div>`)}
    ${section('کارت آماری و آواتار', `<div class="grid grid-cols-2 gap-3 md:grid-cols-4">
        ${statCard({ label: 'فروش امروز', value: '۲٫۳ میلیون', sub: 'تومان · ۴ فاکتور', iconName: 'receipt', delta: '<span class="inline-flex items-center gap-1 font-medium text-success-600">↑ ۱۲٪ از دیروز</span>' })}
        ${statCard({ label: 'کم‌موجودی', value: '۶ محصول', sub: 'شامل ۱ ناموجود', iconName: 'archive', tone: 'warning' })}
        <div class="col-span-2 flex items-center justify-around rounded-xl border border-sand-200 bg-white p-4">${avatar('مریم رضایی', { size: 'xl' })}${avatar('سارا احمدی', { size: 'lg' })}${avatar('نرگس کریمی')}${avatar('کیان مرادی', { size: 'sm' })}</div>
      </div>`)}
    ${section('پنجره‌ها و بازخورد', `<div class="flex flex-wrap items-center gap-3 rounded-xl border border-sand-200 bg-white p-4">
        <button type="button" data-demo="modal" class="h-11 cursor-pointer rounded-lg bg-plum-700 px-4 text-sm font-medium text-white">مودال / شیت</button>
        <button type="button" data-demo="drawer" class="h-11 cursor-pointer rounded-lg bg-plum-50 px-4 text-sm font-medium text-plum-700">پنل کناری</button>
        <button type="button" data-demo="confirm" class="h-11 cursor-pointer rounded-lg bg-danger-50 px-4 text-sm font-medium text-danger-600">تأیید حذف</button>
        <button type="button" id="demo-menu" class="h-11 cursor-pointer rounded-lg border border-sand-300 px-4 text-sm font-medium text-sand-800">منو</button>
        <button type="button" data-demo="toast" class="h-11 cursor-pointer rounded-lg border border-sand-300 px-4 text-sm font-medium text-sand-800">اعلان بازخورد</button>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">${notice('این محیط نسخه نمایشی است؛ هیچ پیامکی واقعاً ارسال نمی‌شود.', { tone: 'info' })}${notice('۲ محصول در تاریخ انقضا گذشته‌اند.', { tone: 'warning' })}</div>`)}
    ${section('جدول ریسپانسیو', dataTable({
      columns: [
        { title: 'محصول', render: (p) => `<div class="flex items-center gap-2">${productThumb(p, 'size-9')}<span class="font-medium">${p.nameFa}</span></div>` },
        { title: 'برند', render: (p) => brandById(p.brandId)?.nameFa ?? '' },
        { title: 'قیمت فروش', className: 'tabular text-end', render: (p) => money(p.salePrice) },
        { title: 'موجودی', hideBelow: 'lg', render: (p) => badge(`${num(p.stock)} موجود`, p.stock <= p.minStock ? 'warning' : 'success', { dot: true }) },
      ],
      rows: products,
      mobileCard: (p) => mobileCard({ title: p.nameFa, subtitle: brandById(p.brandId)?.nameFa, badges: badge(`${num(p.stock)} موجود`, p.stock <= p.minStock ? 'warning' : 'success'), rows: [['قیمت', money(p.salePrice)]], trailing: '<span class="text-sand-400">‹</span>', href: `#/products/${p.id}` }),
    }))}
    ${section('کارت محصول', `<div class="grid grid-cols-2 gap-3 md:grid-cols-4">${products.map((p) => productCard(p, sample(p))).join('')}</div><div class="mt-3 overflow-hidden rounded-xl border border-sand-200 bg-white">${products.slice(0, 2).map((p) => productRow(p, { brandName: brandById(p.brandId)?.nameFa, href: `#/products/${p.id}`, trailing: '<span class="text-sand-400">‹</span>' })).join('')}</div>`)}
    ${section('نمودارها', `<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="rounded-xl border border-sand-200 bg-white p-4"><h3 class="mb-2 text-sm font-semibold">روند فروش</h3><div data-sg-line></div></div>
        <div class="rounded-xl border border-sand-200 bg-white p-4"><h3 class="mb-2 text-sm font-semibold">فروش ماهانه</h3><div data-sg-bar></div></div>
        <div class="rounded-xl border border-sand-200 bg-white p-4"><h3 class="mb-4 text-sm font-semibold">سهم دسته‌ها</h3><div data-sg-donut></div></div>
        <div class="rounded-xl border border-sand-200 bg-white p-4"><h3 class="mb-2 text-sm font-semibold">رتبه‌بندی</h3>${rankingBars(state.products.slice(0, 5).map((p) => ({ label: p.nameFa, value: p.stock, sub: brandById(p.brandId)?.nameFa })), { formatValue: (v) => `${num(v)} عدد` })}</div>
      </div>`)}
    ${section('حالت‌های خالی و بارگذاری', `<div class="grid grid-cols-1 gap-4 md:grid-cols-2"><div class="rounded-xl border border-sand-200 bg-white">${emptyState({ title: 'محصولی پیدا نشد', text: 'عبارت دیگری را جست‌وجو کنید یا فیلترها را تغییر دهید.', action: button({ label: 'پاک کردن فیلترها', variant: 'secondary', iconName: 'x' }) })}</div><div class="space-y-3 rounded-xl border border-sand-200 bg-white p-4">${skeleton('h-4 w-1/3')}${skeleton('h-10 w-full')}${skeleton('h-24 w-full')}</div></div>`)}
    </div>`;

    /* charts */
    const daily = state.dailyStats.slice(-30).map((d, i) => ({ label: num(i + 1), value: d.total }));
    lineChart(root.querySelector('[data-sg-line]'), { data: daily, height: 220, formatValue: money, formatAxis: (v) => num(v / 1e6) });
    barChart(root.querySelector('[data-sg-bar]'), { data: state.dailyStats.slice(-12).map((d, i) => ({ label: num(i + 1), value: d.total })), height: 220, formatValue: money, formatAxis: (v) => num(v / 1e6), color: CHART_COLORS.blush });
    donutChart(root.querySelector('[data-sg-donut]'), {
      data: [1, 2, 3, 4].map((i) => ({ label: `دسته ${num(i)}`, value: i * 12 + 5 })),
      centerTitle: 'کل فروش',
      centerValue: '۴۲۰ م',
      formatValue: (v) => `${num(v)} م`,
    });

    on(root, 'click', '[data-demo]', (e, t) => {
      const kind = t.dataset.demo;
      if (kind === 'modal') openModal({ title: 'ثبت تعدیل موجودی', size: 'sm', body: `<div class="space-y-4">${field({ label: 'تعداد', value: '۵', inputmode: 'numeric' })}${select({ label: 'دلیل', options: ['اصلاح شمارش', 'کالای آسیب‌دیده', 'نمونه ویترین'] })}</div>`, footer: `${button({ label: 'انصراف', variant: 'outline', action: 'layer-close' })}${button({ label: 'ثبت', iconName: 'check' })}` });
      if (kind === 'drawer') openDrawer({ title: 'جزئیات محصول', body: `<div class="space-y-3">${[1, 2, 3, 4].map((i) => skeleton(`h-${i === 3 ? 32 : 10} w-full`)).join('')}</div>`, footer: button({ label: 'بستن', variant: 'outline', action: 'layer-close', className: 'w-full' }) });
      if (kind === 'confirm') confirmDialog({ title: 'حذف محصول', text: 'این محصول برای همیشه حذف می‌شود و قابل بازگردانی نیست.', confirmLabel: 'حذف کن' });
      if (kind === 'toast') toast('فروش با موفقیت ثبت شد و موجودی به‌روزرسانی شد.', 'success');
    });
    on(root, 'click', '#demo-menu', (e, t) => openMenu(t, [{ label: 'مشاهده جزئیات', iconName: 'eye', action: 'noop' }, { label: 'ویرایش', iconName: 'pencil', action: 'noop' }, { label: 'حذف', iconName: 'trash', action: 'noop' }]));
    return {};
  },
};
