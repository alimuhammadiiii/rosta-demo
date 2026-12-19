// Settings: store profile, alert preferences, demo data management and about.

import { pageHeader, button, badge, card, notice, keyValue } from '../ui/primitives.js';
import { field } from '../ui/form.js';
import { confirmDialog, toast } from '../ui/overlay.js';
import { bindActions } from '../core/dom.js';
import { num, formatMobile } from '../core/format.js';
import { formatDate } from '../core/jalali.js';
import { categories, brands, suppliers } from '../data/catalog.js';
import { STORE } from '../data/seed.js';

export default {
  render({ store, root }) {
    const state = store.get();
    const s = state.store;
    const sizeKb = Math.round(JSON.stringify(state).length / 1024);

    root.innerHTML = `${pageHeader({ title: 'تنظیمات', subtitle: 'اطلاعات فروشگاه، هشدارها و مدیریت داده‌های نمایشی', actions: button({ label: 'ذخیره تغییرات', iconName: 'check', type: 'submit', attrs: 'form="settings-form"' }) })}
    <form id="settings-form" class="mx-auto grid max-w-5xl grid-cols-1 gap-4 lg:grid-cols-2" novalidate>
      ${card({
        title: 'اطلاعات فروشگاه',
        iconName: 'store',
        body: `<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          ${field({ label: 'نام فروشگاه', name: 'name', value: s.name, required: true })}
          ${field({ label: 'نام مدیر', name: 'owner', value: s.owner, required: true })}
          ${field({ label: 'موبایل فروشگاه', name: 'mobile', value: formatMobile(s.mobile), inputmode: 'tel' })}
          ${field({ label: 'تلفن', name: 'phone', value: s.phone, dir: 'ltr' })}
          <div class="md:col-span-2">${field({ label: 'آدرس', name: 'address', value: s.address })}</div>
        </div>`,
      })}
      ${card({
        title: 'هشدارها و پنل پیامک',
        iconName: 'bell',
        body: `<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          ${field({ label: 'هشدار نزدیک انقضا (روز)', name: 'expiryWarnDays', value: num(state.settings.expiryWarnDays), inputmode: 'numeric', hint: 'محصولاتی که تا این تعداد روز منقضی می‌شوند هشدار می‌گیرند' })}
          ${field({ label: 'هزینه هر صفحه پیامک (تومان)', name: 'smsPagePrice', value: num(state.settings.smsPagePrice), inputmode: 'numeric' })}
          ${field({ label: 'شماره فرستنده پنل پیامک', name: 'smsSender', value: state.settings.smsSender, dir: 'ltr' })}
        </div>`,
      })}
      <div class="space-y-4">
        ${card({
          title: 'داده‌های نمایشی',
          iconName: 'database',
          body: `${notice('همه اطلاعات این دمو ساختگی است و فقط در مرورگر شما (localStorage) ذخیره می‌شود. هیچ داده‌ای به سروری ارسال نمی‌شود.', { tone: 'neutral', iconName: 'info' })}
            <dl class="mt-3 divide-y divide-sand-100 text-sm">
              ${keyValue('محصولات', num(state.products.length))}
              ${keyValue('مشتریان', num(state.customers.length))}
              ${keyValue('فروش‌های ثبت‌شده', num(state.sales.length))}
              ${keyValue('سفارش‌های خرید', num(state.purchases.length))}
              ${keyValue('حجم داده ذخیره‌شده', `${num(sizeKb)} کیلوبایت`)}
              ${keyValue('آخرین بازگردانی', formatDate(state.seededAt, { weekday: true }))}
            </dl>
            <div class="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              ${button({ label: 'خروجی گرفتن (JSON)', variant: 'outline', iconName: 'download', action: 'export-json' })}
              <label class="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-sand-300 bg-white text-sm font-medium text-sand-800 transition hover:bg-sand-100">ورودی از فایل (JSON)<input type="file" accept="application/json" class="hidden" data-import-json /></label>
              <div class="sm:col-span-2">${button({ label: 'بازگردانی داده‌های اولیه', variant: 'danger-soft', iconName: 'rotate', action: 'reset-demo', className: 'w-full' })}</div>
            </div>`,
        })}
      </div>
      <div class="space-y-4">
        ${card({
          title: 'درباره نسخه نمایشی رستا',
          iconName: 'info',
          body: `<p class="text-sm leading-7 text-sand-700">رستا نرم‌افزار مدیریت فروشگاه‌های لوازم آرایشی، بهداشتی و زیبایی است: محصولات و تنوع، موجودی و انقضا، ثبت فروش، خرید از تأمین‌کننده، مشتریان و پنل پیامک — همه در یک جا.</p>
            <div class="mt-3 flex flex-wrap gap-2">${badge(`${num(categories.length)} دسته‌بندی`, 'plum')}${badge(`${num(brands.length)} برند`, 'blush')}${badge(`${num(suppliers.length)} تأمین‌کننده`, 'info')}${badge('نسخه ۱٫۰ نمایشی', 'neutral')}</div>
            <dl class="mt-3 divide-y divide-sand-100 text-sm">
              ${keyValue('نمونه فروشگاه', STORE.name)}
              ${keyValue('واحد پول', 'تومان')}
              ${keyValue('تقویم', 'هجری شمسی')}
              ${keyValue('فونت', 'وزیرمتن (Vazirmatn)')}
            </dl>
            <p class="mt-3 text-xs leading-6 text-sand-500">تصاویر محصولات از سایت رسمی برندها تهیه شده‌اند و فقط برای نمایش استفاده می‌شوند؛ فهرست منبع‌ها در فایل CREDITS.md پروژه آمده است.</p>`,
        })}
      </div>
    </form>`;

    const unbind = bindActions(document.getElementById('app'), {
      'export-json': () => {
        const blob = new Blob([JSON.stringify({ schema: 2, exportedAt: new Date().toISOString(), state: store.get() }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `rosta-demo-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        toast('فایل پشتیبان دانلود شد', 'success');
      },
    });

    root.querySelector('[data-import-json]')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const next = parsed.state ?? parsed;
          if (!next.products || !next.sales) throw new Error('invalid');
          store.set(next);
          toast('داده‌ها از فایل بازیابی شد', 'success');
        } catch {
          toast('فایل معتبر نیست', 'error');
        }
      };
      reader.readAsText(file);
    });

    root.querySelector('#settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const name = f.name.value.trim();
      if (name.length < 2) return toast('نام فروشگاه را وارد کنید', 'warning');
      store.set((prev) => ({
        store: { ...prev.store, name, owner: f.owner.value.trim(), mobile: f.mobile.value.replace(/[\s-]/g, ''), phone: f.phone.value.trim(), address: f.address.value.trim() },
        settings: { ...prev.settings, expiryWarnDays: Math.max(1, Number(String(f.expiryWarnDays.value).replace(/[^\d۰-۹]/g, '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))) || 90), smsPagePrice: Math.max(0, Number(String(f.smsPagePrice.value).replace(/[^\d۰-۹]/g, '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))) || 290), smsSender: f.smsSender.value.trim() },
      }));
      toast('تنظیمات ذخیره شد', 'success');
    });

    return { cleanup: unbind };
  },
};
