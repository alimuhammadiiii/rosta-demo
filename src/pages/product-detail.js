// Product detail: image, pricing & margin, stock, expiry, variants, supplier,
// recent sales and the full stock history of one product.

import { pageHeader, button, iconButton, badge, card, keyValue, progressBar, emptyState, statCard, kpiStrip, notice } from '../ui/primitives.js';
import { icon } from '../ui/icons.js';
import { productImg, productThumb, productLine } from '../ui/product.js';
import { barcodeSvg, copyText } from '../ui/barcode.js';
import { openMenu, confirmDialog, toast } from '../ui/overlay.js';
import { openAdjustStock } from '../ui/quick-actions.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, moneyShort, num, dec, percent, toFa } from '../core/format.js';
import { stockStatus, expiryStatus, marginPercent, dailyVelocity, reorderSuggestion, salesInRange, stockHealth } from '../core/domain.js';
import { brandById, categoryById, supplierById } from '../data/catalog.js';
import { formatDate, addDays, startOfDay, formatDateTime as jDateTime } from '../core/jalali.js';
import { deleteProduct } from '../core/actions.js';

const HISTORY_TYPE = {
  sale: { label: 'فروش', tone: 'danger', sign: -1 },
  purchase: { label: 'دریافت سفارش خرید', tone: 'success', sign: 1 },
  'adjust-in': { label: 'افزایش دستی', tone: 'info', sign: 1 },
  'adjust-out': { label: 'کاهش دستی', tone: 'warning', sign: -1 },
  initial: { label: 'موجودی اولیه', tone: 'neutral', sign: 1 },
  return: { label: 'مرجوعی', tone: 'info', sign: 1 },
};

export default {
  render({ store, root, params }) {
    const id = Number(params.id);

    const renderPage = () => {
      const state = store.get();
      const p = state.products.find((x) => x.id === id);
      if (!p) {
        root.innerHTML = emptyState({ iconName: 'package', title: 'این محصول پیدا نشد', text: 'ممکن است حذف شده باشد.', className: 'py-20', action: button({ label: 'بازگشت به محصولات', href: '#/products', variant: 'secondary' }) });
        return;
      }
      const brand = brandById(p.brandId);
      const category = categoryById(p.categoryId);
      const supplier = supplierById(p.supplierId);
      const warnDays = state.settings.expiryWarnDays ?? 90;
      const stock = stockStatus(p);
      const exp = expiryStatus(p, warnDays);
      const now = new Date();
      const velocity = dailyVelocity(p.id, state.sales, 30, now);
      const reorder = reorderSuggestion(p, state.sales, now);
      const recentSales = state.sales
        .filter((s) => s.items.some((it) => it.productId === p.id))
        .slice(-6)
        .reverse();
      const monthSales = salesInRange(state.sales, addDays(startOfDay(now), -29), now);
      const monthUnits = monthSales.reduce((a, s) => a + s.items.filter((it) => it.productId === p.id).reduce((x, it) => x + it.qty, 0), 0);
      const monthRevenue = monthSales.reduce((a, s) => a + s.items.filter((it) => it.productId === p.id).reduce((x, it) => x + it.qty * it.price, 0), 0);
      const history = state.stockHistory.filter((h) => h.productId === p.id);
      const margin = p.salePrice - p.purchasePrice;
      const unit = p.unit ?? 'عدد';

      const expBadge = exp.key === 'expired' ? badge('منقضی‌شده', 'danger') : exp.key === 'soon' ? badge(exp.label, 'danger') : exp.key === 'warn' ? badge(exp.label, 'warning') : '';
      const stockBadge = stock.key === 'ok' ? badge(`${num(p.stock)} موجود`, 'success', { dot: true }) : badge(stock.label, stock.tone);

      root.innerHTML = `${pageHeader({
        title: esc(p.nameFa),
        subtitle: `${brand?.nameFa ?? ''} · ${category?.name ?? ''} · ${p.size}`,
        back: '#/products',
        meta: [stockBadge, expBadge, p.variants.length ? badge(`${num(p.variants.length)} تنوع`, 'plum') : ''].join(''),
        actions: `${iconButton('more-v', { action: 'product-menu', label: 'عملیات بیشتر' })}${button({ label: 'ویرایش', variant: 'outline', iconName: 'pencil', href: `#/products/${p.id}/edit` })}${button({ label: 'افزودن به فروش', iconName: 'cart', href: `#/sales/new?product=${p.id}` })}`,
      })}
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div class="lg:col-span-4">
          <div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card lg:sticky lg:top-20">
            <div class="relative aspect-square bg-white p-5 sm:p-8">
              ${productImg(p, 'size-full object-contain')}
              <div class="absolute inset-x-3 top-3 flex items-start justify-between gap-2">${expBadge}${p.variants.length ? '' : stockBadge}</div>
            </div>
            <div class="border-t border-sand-100 p-4">
              <div class="flex items-end justify-between gap-3">
                <div>
                  <div class="text-xs text-sand-500">قیمت فروش</div>
                  <div class="text-xl font-bold tabular text-sand-900">${money(p.salePrice)}</div>
                </div>
                <div class="text-end">
                  <div class="text-xs text-sand-500">قیمت خرید</div>
                  <div class="text-sm font-medium tabular text-sand-700">${money(p.purchasePrice)}</div>
                </div>
              </div>
              <div class="mt-3 flex items-center justify-between text-xs text-sand-500"><span>حاشیه سود</span><span class="font-semibold tabular text-plum-700">${percent(marginPercent(p), true)}</span></div>
              ${progressBar(marginPercent(p), { tone: 'plum', className: 'mt-1.5' })}
            </div>
          </div>
        </div>

        <div class="space-y-4 lg:col-span-8">
          ${kpiStrip([statCard({ label: 'موجودی فعلی', value: `${num(p.stock)} ${unit}`, sub: `حداقل: ${num(p.minStock)}`, iconName: 'archive', tone: stock.key === 'ok' ? 'success' : 'warning' }),
            statCard({ label: 'سود هر واحد', value: moneyShort(margin), sub: `حاشیه ${percent(marginPercent(p), true)}`, iconName: 'percent', tone: 'plum' }),
            statCard({ label: 'فروش ۳۰ روز', value: `${num(monthUnits)} ${unit}`, sub: money(monthRevenue), iconName: 'chart-up', tone: 'blush' }),
            statCard({ label: 'میانگین فروش روزانه', value: `${dec(velocity)} ${unit}`, sub: `تا انقضا: ${exp.daysLeft == null ? '—' : num(exp.daysLeft) + ' روز'}`, iconName: 'clock', tone: exp.daysLeft != null && exp.daysLeft <= warnDays ? 'warning' : 'neutral' })])}

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            ${card({
              title: 'موجودی و انقضا',
              iconName: 'archive',
              action: button({ label: 'تعدیل', size: 'sm', variant: 'secondary', action: 'adjust', iconName: 'plus' }),
              body: `<dl class="divide-y divide-sand-100">
                  ${keyValue('موجودی فعلی', `<span class="tabular">${num(p.stock)}</span> ${esc(unit)} ${stockBadge}`)}
                  ${keyValue('حداقل موجودی', `<span class="tabular">${num(p.minStock)}</span> ${esc(p.unit ?? 'عدد')}`)}
                  ${keyValue('سطح موجودی', `<span class="inline-block w-28">${progressBar(stockHealth(p), { tone: stock.key === 'ok' ? 'success' : stock.key === 'low' ? 'warning' : 'danger' })}</span>`)}
                  ${keyValue('تاریخ انقضا', `${formatDate(p.expiry)} ${expBadge}`)}
                  ${keyValue('تاریخ ثبت محصول', formatDate(p.createdAt, { year: true }))}
                </dl>
                ${reorder.qty > 0 ? notice(`بر اساس فروش ماه اخیر، پیشنهاد می‌شود <strong>${num(reorder.qty)} ${esc(unit)}</strong> سفارش مجدد ثبت کنید.`, { tone: 'warning', iconName: 'cart', className: 'mt-3' }) : notice('موجودی برای حدود یک ماه آینده کافی است.', { tone: 'success', className: 'mt-3' })}`,
            })}
            ${card({
              title: 'اطلاعات محصول',
              iconName: 'info',
              body: `<dl class="divide-y divide-sand-100">
                  ${keyValue('برند', `${esc(brand?.nameFa ?? '—')}${brand?.nameEn ? ` <span class="text-xs text-sand-500" dir="ltr">${esc(brand.nameEn)}</span>` : ''}`)}
                  ${keyValue('دسته‌بندی', esc(category?.name ?? '—'))}
                  ${keyValue('حجم / وزن', esc(p.size || '—'))}
                  ${keyValue('واحد شمارش', esc(unit))}
                  ${keyValue('تأمین‌کننده', supplier ? `<a href="#/purchases" class="text-plum-700 hover:underline">${esc(supplier.name)}</a>` : '—')}
                  ${keyValue('کد محصول', `<span class="tabular">${toFa(p.id)}</span>`)}
                </dl>
                <div class="mt-4 rounded-xl border border-sand-200 bg-sand-50 p-3">
                  <div class="mb-1 flex items-center justify-between text-xs text-sand-500"><span>بارکد</span><button type="button" data-action="copy-barcode" class="inline-flex cursor-pointer items-center gap-1 font-medium text-plum-700 hover:text-plum-800">${icon('copy', 'size-3.5')}کپی</button></div>
                  <div class="text-sand-900">${barcodeSvg(p.barcode, 'h-12 w-full')}</div>
                  <div class="mt-1 text-center text-xs tabular tracking-widest text-sand-700" dir="ltr">${esc(p.barcode)}</div>
                </div>`,
            })}
          </div>

          ${
            p.variants.length
              ? card({
                  title: 'تنوع محصول',
                  subtitle: `${num(p.variants.length)} گزینه · مجموع ${num(p.stock)} ${unit}`,
                  iconName: 'layers',
                  className: 'mt-4',
                  body: `<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">${p.variants
                    .map((v) => {
                      const q = p.variantStock?.[v] ?? 0;
                      const pct = p.stock ? (q / p.stock) * 100 : 0;
                      return `<div class="rounded-lg border border-sand-200 p-3"><div class="flex items-center justify-between gap-2 text-sm"><span class="truncate font-medium text-sand-900">${esc(v)}</span><span class="tabular text-sand-700">${num(q)} ${esc(unit)}</span></div>${progressBar(pct, { tone: q === 0 ? 'danger' : q <= p.minStock ? 'warning' : 'plum', className: 'mt-2', size: 'sm' })}</div>`;
                    })
                    .join('')}</div>`,
                })
              : ''
          }

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            ${card({
              title: 'فروش‌های اخیر این محصول',
              iconName: 'receipt',
              action: `<a href="#/sales" class="text-xs font-medium text-plum-700">همه فروش‌ها</a>`,
              body: recentSales.length
                ? `<ul class="divide-y divide-sand-100">${recentSales
                    .map((s) => {
                      const items = s.items.filter((it) => it.productId === p.id);
                      const qty = items.reduce((a, it) => a + it.qty, 0);
                      const customer = state.customers.find((c) => c.id === s.customerId);
                      return `<li class="flex items-center gap-3 py-2.5 text-sm">
                          <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blush-50 text-blush-600">${icon('cart', 'size-4')}</span>
                          <span class="min-w-0 flex-1"><span class="block truncate text-sand-900">فاکتور ${num(s.no)} · ${num(qty)} ${esc(unit)}${items[0].variant ? ` · ${esc(items[0].variant)}` : ''}</span><span class="block truncate text-xs text-sand-500">${jDateTime(s.date)}${customer ? ` · ${esc(customer.name)}` : ''}</span></span>
                          <span class="shrink-0 text-sm font-semibold tabular">${money(items.reduce((a, it) => a + it.qty * it.price, 0))}</span>
                        </li>`;
                    })
                    .join('')}</ul>`
                : emptyState({ iconName: 'receipt', title: 'فروشی ثبت نشده', className: 'py-6' }),
              bodyClassName: 'p-2',
            })}
            ${card({
              title: 'سوابق خرید از تأمین‌کننده',
              iconName: 'truck',
              action: `<a href="#/purchases" class="text-xs font-medium text-plum-700">همه سفارش‌ها</a>`,
              body: (() => {
                const pos = state.purchases.filter((po) => po.items.some((it) => it.productId === p.id)).reverse().slice(0, 5);
                return pos.length
                  ? `<ul class="divide-y divide-sand-100">${pos
                      .map((po) => {
                        const line = po.items.find((it) => it.productId === p.id);
                        const sup = state.suppliers.find((s) => s.id === po.supplierId);
                        return `<li class="flex items-center gap-3 py-2.5 text-sm">
                            <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-info-50 text-info-600">${icon('truck', 'size-4')}</span>
                            <span class="min-w-0 flex-1"><span class="block truncate text-sand-900">${po.no} · ${num(line.qty)} ${esc(unit)}</span><span class="block truncate text-xs text-sand-500">${sup?.name ?? ''} · ${formatDate(po.date)}</span></span>
                            <span class="shrink-0">${po.status === 'received' ? badge('دریافت شده', 'success') : badge('در انتظار', 'warning')}</span>
                          </li>`;
                      })
                      .join('')}</ul>`
                  : emptyState({ iconName: 'truck', title: 'سفارش خرید ثبت نشده', className: 'py-6' });
              })(),
              bodyClassName: 'p-2',
            })}
          </div>

          ${card({
            title: 'تاریخچه موجودی',
            subtitle: `${num(history.length)} مورد · از جدیدترین`,
            iconName: 'history',
            body: history.length
              ? `<ol class="relative space-y-0">${history
                  .map((h) => {
                    const t = HISTORY_TYPE[h.type] ?? HISTORY_TYPE.initial;
                    const positive = h.delta > 0;
                    return `<li class="relative flex gap-3 pb-4 last:pb-0">
                        <span class="relative flex size-8 shrink-0 items-center justify-center rounded-full ${positive ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600'}">${icon(positive ? 'plus' : 'minus', 'size-4')}</span>
                        <span class="absolute start-4 top-8 bottom-0 w-px bg-sand-200 last:hidden"></span>
                        <span class="min-w-0 flex-1 -mt-0.5">
                          <span class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"><span class="font-medium text-sand-900">${t.label}</span><span class="tabular font-semibold ${positive ? 'text-success-600' : 'text-danger-600'}">${positive ? '+' : '−'}${num(Math.abs(h.delta))}</span>${h.variant ? badge(h.variant, 'neutral') : ''}</span>
                          <span class="block text-xs text-sand-500">${jDateTime(h.date)} · موجودی بعد از تغییر: ${num(h.qtyAfter)}${h.ref ? ` · ارجاع ${h.type === 'sale' ? 'فاکتور ' : ''}${toFa(h.ref)}` : ''}${h.note ? ` · ${esc(h.note)}` : ''}</span>
                        </span>
                      </li>`;
                  })
                  .join('')}</ol>`
              : emptyState({ iconName: 'history', title: 'تاریخچه‌ای ثبت نشده', className: 'py-6' }),
          })}
        </div>
      </div>`;
    };

    renderPage();
    const unsubscribe = store.subscribe(renderPage);
    const current = () => store.get().products.find((x) => x.id === id);
    const unbind = bindActions(document.getElementById('app'), {
      adjust: () => current() && openAdjustStock(store, current()),
      'copy-barcode': async () => {
        const ok = await copyText(current()?.barcode ?? '');
        toast(ok ? 'بارکد کپی شد' : 'کپی انجام نشد', ok ? 'success' : 'warning');
      },
      'product-menu': (e, t) => {
        const p = current();
        if (!p) return;
        openMenu(
          t,
          [
            { label: 'ثبت سفارش خرید', iconName: 'truck', href: `#/purchases/new?product=${p.id}` },
            { label: 'تعدیل موجودی', iconName: 'archive', onClick: () => openAdjustStock(store, p) },
            {
              label: 'حذف محصول',
              iconName: 'trash',
              tone: 'danger',
              onClick: async () => {
                const ok = await confirmDialog({ title: 'حذف محصول', text: `«${esc(p.nameFa)}» از فهرست محصولات حذف می‌شود. سوابق فروش آن باقی می‌ماند.`, confirmLabel: 'حذف محصول' });
                if (!ok) return;
                deleteProduct(store, p.id);
                toast('محصول حذف شد', 'info');
                location.hash = '#/products';
              },
            },
          ],
          { title: 'عملیات محصول' }
        );
      },
    });
    return {
      cleanup: () => {
        unsubscribe();
        unbind();
      },
    };
  },
};
