// New purchase order: pick a supplier, choose products and quantities, record the order.

import { pageHeader, button, badge, emptyState, card, notice } from '../ui/primitives.js';
import { textarea } from '../ui/form.js';
import { productThumb } from '../ui/product.js';
import { toast, openModal, isDesktop } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, num, toNumber, matchesSearch, formatMobile } from '../core/format.js';
import { brands, brandById } from '../data/catalog.js';
import { createPurchase } from '../core/actions.js';
import { navigate } from '../core/router.js';

export default {
  render({ store, root, query }) {
    const state = store.get();
    let supplierId = Number(query.supplier) || state.suppliers[0]?.id;
    let q = '';
    const lines = new Map(); // productId → { qty, unitCost }
    let note = '';

    const byId = (id) => store.get().products.find((p) => p.id === Number(id));
    const supplierProducts = () => {
      const s = store.get();
      const own = s.products.filter((p) => brandById(p.brandId)?.supplierId === supplierId);
      return own.length ? own : s.products;
    };
    const activeLines = () => [...lines.entries()].filter(([, l]) => l.qty > 0).map(([productId, l]) => ({ productId: Number(productId), ...l }));
    const total = () => activeLines().reduce((a, l) => a + l.qty * l.unitCost, 0);

    root.innerHTML = `${pageHeader({
      title: 'ثبت سفارش خرید',
      subtitle: 'تأمین‌کننده و اقلام را انتخاب کنید؛ با دریافت کالا موجودی افزایش می‌یابد',
      back: '#/purchases',
      actions: `${button({ label: 'ثبت سفارش', iconName: 'check', action: 'submit-po' })}`,
    })}
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section class="space-y-4 lg:col-span-7">
        ${card({ title: 'تأمین‌کننده', iconName: 'store', bodyClassName: 'p-3', body: '<div class="no-scrollbar flex gap-2 overflow-x-auto pb-1" data-suppliers></div>' })}
        ${card({
          title: 'اقلام سفارش',
          iconName: 'package',
          subtitle: 'تعداد هر قلم را مشخص کنید',
          bodyClassName: '',
          body: `<div class="relative border-b border-sand-200 p-3">
              <span class="pointer-events-none absolute inset-y-0 start-6 flex items-center text-sand-400">${icon('search', 'size-[18px]')}</span>
              <input type="search" name="q" placeholder="جست‌وجوی محصول…" autocomplete="off" class="h-11 w-full rounded-lg border border-sand-300 bg-white ps-10 pe-3 text-sm placeholder:text-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
            </div>
            <div data-list></div>`,
        })}
      </section>
      <aside class="hidden lg:col-span-5 lg:block">
        <div class="sticky top-20 overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card" style="max-height: calc(100vh - 6.5rem)" data-summary-live></div>
      </aside>
    </div>
    <div class="fixed inset-x-0 bottom-16 z-30 px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] md:hidden" data-bar></div>`;

    const suppliersEl = root.querySelector('[data-suppliers]');
    const listEl = root.querySelector('[data-list]');

    const renderSuppliers = () => {
      const s = store.get();
      suppliersEl.innerHTML = s.suppliers
        .map((sup) => {
          const supBrands = brands.filter((b) => b.supplierId === sup.id);
          const active = sup.id === supplierId;
          return `<button type="button" data-action="pick-supplier" data-id="${sup.id}" aria-pressed="${active}" class="flex w-56 shrink-0 cursor-pointer flex-col gap-1.5 rounded-xl border p-3 text-start transition ${active ? 'border-plum-700 bg-plum-50 ring-2 ring-plum-500/20' : 'border-sand-200 bg-white hover:border-plum-300'}">
            <span class="flex items-center gap-2"><span class="flex size-8 items-center justify-center rounded-lg ${active ? 'bg-plum-700 text-white' : 'bg-sand-100 text-sand-600'}">${icon('store', 'size-4')}</span><span class="truncate text-sm font-semibold text-sand-900">${esc(sup.name)}</span></span>
            <span class="flex flex-wrap gap-1">${supBrands.map((b) => `<span class="rounded-full bg-white px-2 py-0.5 text-[11px] text-sand-600 ring-1 ring-sand-200">${esc(b.nameFa)}</span>`).join('')}</span>
            <span class="text-xs text-sand-500">${esc(sup.paymentTerm)} · تحویل ${num(sup.leadDays)} روزه</span>
          </button>`;
        })
        .join('');
    };

    const stepper = (p, qty) =>
      `<span class="inline-flex h-10 items-center rounded-full border ${qty ? 'border-plum-300 bg-plum-50' : 'border-sand-300 bg-white'}">
        <button type="button" data-action="dec" data-id="${p.id}" class="flex size-9 cursor-pointer items-center justify-center rounded-full ${qty ? 'text-plum-700' : 'text-sand-400'} hover:bg-plum-100" aria-label="کم کردن">${icon('minus', 'size-4')}</button>
        <span class="w-8 text-center text-sm font-semibold tabular ${qty ? 'text-plum-800' : 'text-sand-500'}">${num(qty)}</span>
        <button type="button" data-action="inc" data-id="${p.id}" class="flex size-9 cursor-pointer items-center justify-center rounded-full text-plum-700 hover:bg-plum-100" aria-label="زیاد کردن">${icon('plus', 'size-4')}</button>
      </span>`;

    const renderList = () => {
      const products = supplierProducts()
        .filter((p) => matchesSearch(q, p.nameFa, brandById(p.brandId)?.nameFa, p.barcode))
        .sort((a, b) => b.popularity - a.popularity);
      if (!products.length) {
        listEl.innerHTML = emptyState({ iconName: 'search', title: 'محصولی پیدا نشد', className: 'py-10' });
        return;
      }
      listEl.innerHTML = `<ul class="divide-y divide-sand-100">${products
        .map((p) => {
          const line = lines.get(p.id);
          const qty = line?.qty ?? 0;
          return `<li class="px-4 py-3">
            <div class="flex items-center gap-3">
              ${productThumb(p, 'size-14')}
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-semibold text-sand-900">${esc(p.nameFa)}</div>
                <div class="truncate text-xs text-sand-500">${esc(brandById(p.brandId)?.nameFa ?? '')} · موجودی فعلی ${num(p.stock)}</div>
                <div class="mt-0.5 text-sm tabular text-sand-800">خرید: ${money(line?.unitCost ?? p.purchasePrice)}</div>
              </div>
              ${stepper(p, qty)}
            </div>
            ${qty ? `<div class="mt-2 flex items-center justify-end gap-2 text-xs text-sand-500 me-0"><span>قیمت واحد خرید</span><input type="text" inputmode="numeric" data-cost="${p.id}" value="${num(line.unitCost)}" class="h-9 w-32 rounded-md border border-sand-300 px-2 text-end text-sm tabular focus:border-plum-500 focus:ring-2 focus:ring-plum-500/15 focus:outline-none" /><span>تومان</span><span class="font-semibold tabular text-sand-900">= ${money(qty * line.unitCost)}</span></div>` : ''}
          </li>`;
        })
        .join('')}</ul>`;
    };

    const summaryHtml = () => {
      const s = store.get();
      const sup = s.suppliers.find((x) => x.id === supplierId);
      const active = activeLines();
      return `<div class="flex max-h-[85dvh] flex-col lg:max-h-none">
        <header class="flex items-center justify-between border-b border-sand-200 px-4 py-3"><h2 class="text-sm font-semibold">خلاصه سفارش</h2><span class="text-xs text-sand-500">${num(active.length)} قلم</span></header>
        <div class="min-h-0 flex-1 divide-y divide-sand-100 overflow-y-auto">
          ${active.length ? active.map((l) => { const p = byId(l.productId); return `<div class="flex items-center gap-3 px-4 py-2.5">${p ? productThumb(p, 'size-11') : ''}<div class="min-w-0 flex-1"><div class="truncate text-sm font-medium text-sand-900">${esc(p?.nameFa ?? '')}</div><div class="text-xs tabular text-sand-500">${num(l.qty)} × ${num(l.unitCost)}</div></div><span class="text-sm font-semibold tabular">${money(l.qty * l.unitCost)}</span><button type="button" data-action="remove-line" data-id="${l.productId}" class="flex size-8 cursor-pointer items-center justify-center rounded-full text-sand-400 hover:bg-danger-50 hover:text-danger-600" aria-label="حذف">${icon('x', 'size-4')}</button></div>`; }).join('') : emptyState({ iconName: 'truck', title: 'هنوز قلمی انتخاب نشده', text: 'از فهرست، تعداد محصولات را مشخص کنید.', className: 'py-8' })}
        </div>
        <footer class="shrink-0 space-y-3 border-t border-sand-200 px-4 py-4">
          <div class="rounded-xl bg-sand-50 p-3 text-xs leading-6 text-sand-600"><div class="font-semibold text-sand-900">${esc(sup?.name ?? '')}</div>${sup ? `${esc(sup.contact)} · ${formatMobile(sup.mobile)}<br>${esc(sup.paymentTerm)} · زمان تحویل ${num(sup.leadDays)} روز` : ''}</div>
          <textarea name="note" rows="2" placeholder="توضیحات سفارش (اختیاری)" data-note class="w-full resize-y rounded-lg border border-sand-300 px-3 py-2 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none">${esc(note)}</textarea>
          <div class="flex items-baseline justify-between"><span class="text-sm text-sand-600">مبلغ کل سفارش</span><span class="text-xl font-bold tabular text-sand-900" data-total>${money(total())}</span></div>
          ${notice('با ثبت سفارش، موجودی تغییر نمی‌کند؛ پس از «دریافت کالا» به انبار اضافه می‌شود.', { tone: 'info', className: 'text-xs' })}
          <button type="button" data-action="submit-po" ${active.length ? '' : 'disabled'} class="flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-plum-700 text-base font-semibold text-white hover:bg-plum-800 disabled:cursor-not-allowed disabled:opacity-40">${icon('check', 'size-5')}ثبت سفارش خرید</button>
        </footer>
      </div>`;
    };

    const renderAll = () => {
      renderSuppliers();
      renderList();
      document.querySelectorAll('[data-summary-live]').forEach((el) => (el.innerHTML = summaryHtml()));
      const bar = root.querySelector('[data-bar]');
      const active = activeLines();
      bar.innerHTML = active.length
        ? `<button type="button" data-action="open-summary" class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-plum-900 px-4 py-3 text-white shadow-pop"><span class="flex items-center gap-2"><span class="flex size-7 items-center justify-center rounded-full bg-blush-500 text-xs font-bold">${num(active.length)}</span><span class="text-sm">خلاصه سفارش</span></span><span class="text-base font-bold tabular">${money(total())}</span></button>`
        : '';
    };

    const setQty = (id, delta) => {
      const p = byId(id);
      if (!p) return;
      const line = lines.get(p.id) ?? { qty: 0, unitCost: p.purchasePrice };
      line.qty = Math.max(0, line.qty + delta);
      lines.set(p.id, line);
      renderAll();
    };

    root.addEventListener('input', (e) => {
      if (e.target.matches('input[name="q"]')) {
        q = e.target.value.trim();
        renderList();
      }
      if (e.target.matches('[data-cost]')) {
        const line = lines.get(Number(e.target.dataset.cost));
        if (line) {
          line.unitCost = Math.max(0, toNumber(e.target.value));
          document.querySelectorAll('[data-total]').forEach((t) => (t.textContent = money(total())));
        }
      }
      if (e.target.matches('[data-note]')) note = e.target.value;
    });

    const submit = () => {
      const active = activeLines();
      if (!active.length) return toast('حداقل یک قلم به سفارش اضافه کنید', 'warning');
      const po = createPurchase(store, { supplierId, items: active.map((l) => ({ productId: l.productId, qty: l.qty, unitCost: l.unitCost })), note });
      toast(`سفارش ${po.no} ثبت شد؛ در انتظار دریافت کالا`, 'success');
      navigate(`/purchases/${po.id}`);
    };

    const unbind = bindActions(document.getElementById('app'), {
      'pick-supplier': (e, t) => {
        supplierId = Number(t.dataset.id);
        renderAll();
      },
      inc: (e, t) => setQty(t.dataset.id, 1),
      dec: (e, t) => setQty(t.dataset.id, -1),
      'remove-line': (e, t) => setQty(t.dataset.id, -Infinity),
      'submit-po': () => submit(),
      'open-summary': () => {
        if (isDesktop()) return;
        openModal({ title: 'خلاصه سفارش', size: 'full', className: 'sm:max-w-lg', body: `<div data-summary-live>${summaryHtml()}</div>` });
      },
    });

    if (query.supplier) supplierId = Number(query.supplier) || supplierId;
    if (query.product) {
      const p = byId(query.product);
      if (p) lines.set(p.id, { qty: Number(query.qty) || p.minStock * 2, unitCost: p.purchasePrice });
    }
    if (query.items) {
      query.items.split(',').forEach((pair) => {
        const [id, qty] = pair.split(':');
        const p = byId(id);
        if (p) lines.set(p.id, { qty: Number(qty) || 1, unitCost: p.purchasePrice });
        if (p && !query.supplier) supplierId = brandById(p.brandId)?.supplierId ?? supplierId;
      });
    }
    renderAll();
    return { cleanup: unbind };
  },
};
