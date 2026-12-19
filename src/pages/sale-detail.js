// Sale receipt (#/sales/:id) with print support.

import { pageHeader, button, badge, notice, iconButton } from '../ui/primitives.js';
import { productThumb } from '../ui/product.js';
import { openMenu, toast } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, bindActions } from '../core/dom.js';
import { money, num, toWords, formatPhone } from '../core/format.js';
import { PAYMENT_METHODS } from '../data/seed.js';
import { barcodeSvg } from '../ui/barcode.js';
import { formatDateTime } from '../core/jalali.js';

export default {
  render({ store, root, params }) {
    const state = store.get();
    const sale = state.sales.find((s) => s.id === params.id || String(s.no) === params.id);
    if (!sale) {
      root.innerHTML = `<div class="py-20 text-center text-sm text-sand-500">این فاکتور پیدا نشد. <a href="#/sales" class="font-medium text-plum-700">بازگشت به فروش‌ها</a></div>`;
      return {};
    }
    const customer = state.customers.find((c) => c.id === sale.customerId);
    const s = state.store;

    root.innerHTML = `${pageHeader({
      title: `رسید فروش ${num(sale.no)}`,
      subtitle: `${formatDateTime(sale.date)} · ${num(sale.items.reduce((a, it) => a + it.qty, 0))} قلم کالا`,
      back: '#/sales',
      actions: `${iconButton('more-v', { action: 'sale-menu', label: 'عملیات' })}${button({ label: 'چاپ رسید', variant: 'outline', iconName: 'printer', action: 'print-receipt' })}${button({ label: 'فروش جدید', iconName: 'plus', href: '#/sales/new' })}`,
    })}
    <div class="mx-auto max-w-xl" data-receipt>
      <div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card print:border-0 print:shadow-none print:rounded-none">
        <div class="border-b border-dashed border-sand-300 px-6 py-5 text-center">
          <div class="text-lg font-bold text-sand-900">${esc(s.name)}</div>
          <div class="mt-1 text-xs text-sand-500">${esc(s.address)}</div>
          <div class="text-xs tabular text-sand-500">${formatPhone(s.phone)}</div>
          <div class="mt-4 text-base font-semibold text-plum-800">رسید فروش</div>
          <div class="mt-1 text-xs text-sand-600">شماره فاکتور <span class="font-semibold tabular">${num(sale.no)}</span> · <span class="tabular">${formatDateTime(sale.date)}</span></div>
        </div>
        <ul class="divide-y divide-sand-100 md:hidden">
          ${sale.items
            .map((it, i) => {
              const p = state.products.find((x) => x.id === it.productId);
              return `<li class="flex items-start gap-3 px-4 py-3">${p ? productThumb(p, 'size-12') : ''}<div class="min-w-0 flex-1"><div class="text-sm font-medium text-sand-900">${esc(p?.nameFa ?? 'محصول حذف‌شده')}</div>${it.variant ? `<div class="text-xs text-sand-500">${esc(it.variant)}</div>` : ''}<div class="mt-0.5 text-xs tabular text-sand-600">${num(it.qty)} × ${num(it.price)} تومان</div></div><div class="shrink-0 text-sm font-semibold tabular text-sand-900">${num(it.qty * it.price)}</div></li>`;
            })
            .join('')}
        </ul>
        <table class="hidden w-full text-sm md:table">
          <thead class="text-xs text-sand-500"><tr class="border-b border-sand-200"><th class="px-4 py-2 text-start font-medium">#</th><th class="px-2 py-2 text-start font-medium">محصول</th><th class="px-2 py-2 text-center font-medium">تعداد</th><th class="px-2 py-2 text-end font-medium">قیمت واحد</th><th class="px-4 py-2 text-end font-medium">جمع</th></tr></thead>
          <tbody class="divide-y divide-sand-100">
            ${sale.items
              .map((it, i) => {
                const p = state.products.find((x) => x.id === it.productId);
                return `<tr class="align-top">
                  <td class="px-4 py-2 tabular">${num(i + 1)}</td>
                  <td class="px-2 py-2"><div class="flex items-center gap-2"><span class="print:hidden">${p ? productThumb(p, 'size-9') : ''}</span><span class="min-w-0"><span class="block text-sand-900">${esc(p?.nameFa ?? 'محصول حذف‌شده')}</span>${it.variant ? `<span class="block text-xs text-sand-500">${esc(it.variant)}</span>` : ''}</span></div></td>
                  <td class="px-2 py-2 text-center tabular">${num(it.qty)}</td>
                  <td class="px-2 py-2 text-end tabular">${num(it.price)}</td>
                  <td class="px-4 py-2 text-end font-medium tabular">${num(it.qty * it.price)}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
        <div class="border-t border-dashed border-sand-300 px-6 py-4">
          <dl class="space-y-1.5 text-sm">
            <div class="flex justify-between text-sand-600"><dt>جمع اقلام</dt><dd class="tabular">${money(sale.subtotal)}</dd></div>
            ${sale.discount ? `<div class="flex justify-between text-danger-600"><dt>تخفیف</dt><dd class="tabular">− ${money(sale.discount)}</dd></div>` : ''}
            <div class="flex items-baseline justify-between pt-2 text-base font-bold text-sand-900"><dt>قابل پرداخت</dt><dd class="text-xl tabular">${money(sale.total)}</dd></div>
            <div class="pt-1 text-xs text-sand-500">مبلغ به حروف: ${toWords(sale.total)} تومان</div>
          </dl>
          <div class="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div class="rounded-lg bg-sand-50 px-3 py-2"><span class="text-xs text-sand-500">روش پرداخت</span><div class="font-medium">${PAYMENT_METHODS[sale.payment] ?? sale.payment}</div></div>
            <div class="rounded-lg bg-sand-50 px-3 py-2"><span class="text-xs text-sand-500">مشتری</span><div class="truncate font-medium">${customer ? esc(customer.name) : 'حضوری'}</div></div>
          </div>
        </div>
        <div class="border-t border-sand-100 px-6 py-4 text-center">
          <div class="mx-auto w-40 text-sand-800">${barcodeSvg(sale.barcode ?? `20${sale.no}`, 'h-8 w-full')}</div>
          <div class="mt-2 text-xs text-sand-500">از خرید شما متشکریم</div>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        ${notice('موجودی محصولات این فاکتور به‌صورت خودکار کم شده و در تاریخچه انبار ثبت شده است.', { tone: 'success', iconName: 'circle-check' })}
        ${notice(`سود این فاکتور: <strong>${money(sale.total - sale.cost)}</strong> (${num(Math.round(((sale.total - sale.cost) / Math.max(1, sale.total)) * 100))}٪)`, { tone: 'plum', iconName: 'percent' })}
      </div>
      ${customer ? `<div class="mt-3 flex flex-wrap items-center justify-center gap-2">
        <a href="#/customers/${customer.id}" class="inline-flex h-10 items-center gap-1 rounded-lg border border-sand-300 bg-white px-3 text-sm font-medium text-sand-800 hover:bg-sand-50">${icon('user', 'size-4')}پروفایل ${esc(customer.name)}</a>
        <a href="#/sms?customer=${customer.id}" class="inline-flex h-10 items-center gap-1 rounded-lg border border-sand-300 bg-white px-3 text-sm font-medium text-sand-800 hover:bg-sand-50">${icon('sms', 'size-4')}ارسال پیامک تشکر</a>
      </div>` : ''}
    </div>`;

    return {
      cleanup: bindActions(document.getElementById('app'), {
        'print-receipt': () => window.print(),
        'sale-menu': (e, t) =>
          openMenu(t, [
            { label: 'چاپ رسید', iconName: 'printer', onClick: () => window.print() },
            { label: 'کپی شماره فاکتور', iconName: 'copy', onClick: () => navigator.clipboard?.writeText(String(sale.no)).then(() => toast('شماره فاکتور کپی شد', 'success')) },
          ]),
      }),
    };
  },
};
