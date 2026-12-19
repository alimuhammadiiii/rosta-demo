// Purchase order details: supplier info, lines, and the "receive goods" flow that raises stock.

import { pageHeader, button, badge, card, keyValue, notice } from '../ui/primitives.js';
import { productThumb } from '../ui/product.js';
import { confirmDialog, toast } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, num, formatMobile, formatPhone } from '../core/format.js';
import { receivePurchase } from '../core/actions.js';
import { formatDate, formatDateTime } from '../core/jalali.js';

export default {
  render({ store, root, params }) {
    const renderPage = () => {
      const state = store.get();
      const po = state.purchases.find((p) => p.id === params.id || p.no === params.id);
      if (!po) {
        root.innerHTML = `<div class="py-20 text-center text-sm text-sand-500">این سفارش پیدا نشد. <a href="#/purchases" class="font-medium text-plum-700">بازگشت به خرید</a></div>`;
        return;
      }
      const sup = state.suppliers.find((s) => s.id === po.supplierId);
      const pending = po.status === 'pending';
      const total = po.items.reduce((a, it) => a + it.qty * it.unitCost, 0);

      root.innerHTML = `${pageHeader({
        title: `سفارش خرید ${po.no}`,
        subtitle: `${sup?.name ?? ''} · ${formatDate(po.date)}`,
        back: '#/purchases',
        meta: pending ? badge('در انتظار دریافت', 'warning', { dot: true }) : badge('دریافت شده', 'success', { dot: true, iconName: 'check' }),
        actions: `${button({ label: 'سفارش جدید', variant: 'outline', iconName: 'plus', href: `#/purchases/new${sup ? `?supplier=${sup.id}` : ''}` })}${pending ? button({ label: 'دریافت کالا', iconName: 'archive', action: 'receive' }) : ''}`,
      })}
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div class="space-y-4 lg:col-span-2">
          <div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card">
            <header class="flex items-center justify-between gap-3 border-b border-sand-200 px-4 py-3"><h2 class="text-sm font-semibold text-sand-900">اقلام سفارش</h2><span class="text-xs text-sand-500">${num(po.items.length)} قلم · ${num(po.items.reduce((a, it) => a + it.qty, 0))} عدد</span></header>
            <ul class="divide-y divide-sand-100">${po.items
              .map((it, i) => {
                const p = state.products.find((x) => x.id === it.productId);
                return `<li class="flex flex-wrap items-center gap-3 px-4 py-3" data-line="${i}">
                  ${pending ? `<input type="checkbox" checked data-receive="${i}" class="size-5 cursor-pointer rounded accent-plum-700" aria-label="دریافت این قلم" />` : ''}
                  ${p ? productThumb(p, 'size-14') : ''}
                  <div class="min-w-0 flex-1 basis-40">
                    <a href="#/products/${it.productId}" class="block truncate text-sm font-medium text-sand-900 hover:text-plum-700">${esc(p?.nameFa ?? 'محصول حذف‌شده')}</a>
                    <div class="text-xs text-sand-500">${num(it.unitCost)} تومان هر واحد${p ? ` · موجودی فعلی ${num(p.stock)}` : ''}</div>
                  </div>
                  ${pending ? `<label class="flex items-center gap-1.5 text-xs text-sand-600"><span>تعداد دریافتی</span><input type="text" inputmode="numeric" data-qty="${i}" value="${num(it.qty)}" class="h-10 w-20 rounded-md border border-sand-300 px-2 text-center text-sm tabular focus:border-plum-500 focus:ring-2 focus:ring-plum-500/15 focus:outline-none" /></label>` : `<span class="text-sm tabular text-sand-700">${num(it.qty)} عدد</span>`}
                  <span class="w-32 text-end text-sm font-semibold tabular text-sand-900">${money(it.qty * it.unitCost)}</span>
                </li>`;
              })
              .join('')}</ul>
            <footer class="flex items-center justify-between gap-3 border-t border-sand-200 bg-sand-50 px-4 py-3 text-sm"><span class="text-sand-600">مبلغ کل سفارش</span><span class="text-lg font-bold tabular text-sand-900">${money(total)}</span></footer>
          </div>
          ${po.note ? notice(`<strong>توضیحات:</strong> ${esc(po.note)}`, { tone: 'neutral' }) : ''}
          ${!pending ? notice(`کالا در ${formatDateTime(po.receivedAt)} دریافت شده و موجودی محصولات افزایش یافته است. <a href="#/inventory?tab=history" class="font-medium text-plum-700 hover:underline">مشاهده تاریخچه انبار</a>`, { tone: 'success', iconName: 'circle-check' }) : notice('این سفارش هنوز دریافت نشده است. با تأیید «دریافت کالا»، اقلام انتخاب‌شده به موجودی انبار اضافه می‌شوند.', { tone: 'warning', iconName: 'truck' })}
        </div>
        <div>
          ${card({
            title: 'تأمین‌کننده',
            iconName: 'store',
            body: sup
              ? `<dl class="divide-y divide-sand-100">
                  ${keyValue('نام', `<span class="font-semibold">${esc(sup.name)}</span>`)}
                  ${keyValue('مدیر فروش', esc(sup.contact))}
                  ${keyValue('موبایل', `<a href="tel:${sup.mobile}" class="tabular text-plum-700 hover:underline" dir="ltr">${formatMobile(sup.mobile)}</a>`)}
                  ${keyValue('تلفن', `<span class="tabular" dir="ltr">${formatPhone(sup.phone)}</span>`)}
                  ${keyValue('شرایط پرداخت', esc(sup.paymentTerm))}
                  ${keyValue('زمان تحویل', `${num(sup.leadDays)} روز`)}
                  <div class="py-2 text-sm"><dt class="text-sand-500">آدرس</dt><dd class="mt-1 leading-6 text-sand-800">${esc(sup.address)}</dd></div>
                </dl>`
              : '<p class="text-sm text-sand-500">—</p>',
          })}
        </div>
      </div>`;
    };

    renderPage();
    const unsub = store.subscribe(renderPage);

    const unbind = bindActions(document.getElementById('app'), {
      receive: async () => {
        const state = store.get();
        const po = state.purchases.find((p) => p.id === params.id);
        if (!po || po.status !== 'pending') return;
        const receivedItems = po.items
          .map((it, i) => {
            const checked = document.querySelector(`[data-receive="${i}"]`)?.checked ?? true;
            const qty = Math.max(0, Math.round(Number(String(document.querySelector(`[data-qty="${i}"]`)?.value ?? it.qty).replace(/[^\d۰-۹]/g, '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))) || 0));
            return { ...it, qty, received: checked && qty > 0 };
          })
          .filter((it) => it.received);
        if (!receivedItems.length) return toast('حداقل یک قلم را برای دریافت انتخاب کنید', 'warning');
        const units = receivedItems.reduce((a, it) => a + it.qty, 0);
        const ok = await confirmDialog({
          title: 'دریافت کالا',
          text: `موجودی <strong>${num(receivedItems.length)} قلم</strong> به مجموع <strong>${num(units)} عدد</strong> افزایش می‌یابد و در تاریخچه انبار ثبت می‌شود.`,
          confirmLabel: 'تأیید دریافت',
          tone: 'primary',
          iconName: 'archive',
        });
        if (!ok) return;
        receivePurchase(store, po.id, { date: new Date(), receivedItems });
        toast('کالا دریافت شد و موجودی به‌روزرسانی شد', 'success');
      },
    });

    return { cleanup: () => { unsub(); unbind(); } };
  },
};
