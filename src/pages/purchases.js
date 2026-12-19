// Purchases: orders list (pending / received) and supplier directory.

import { pageHeader, button, iconButton, badge, card, tabs, emptyState, statCard, kpiStrip, segmented, iconTile } from '../ui/primitives.js';
import { searchInput } from '../ui/form.js';
import { dataTable, mobileCard } from '../ui/table.js';
import { productThumb } from '../ui/product.js';
import { openModal } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, moneyShort, num, matchesSearch, formatMobile, formatPhone } from '../core/format.js';
import { brands, brandById } from '../data/catalog.js';
import { replaceQuery } from '../core/router.js';
import { formatDate, toJalaali } from '../core/jalali.js';

const STATUS = {
  pending: { label: 'در انتظار دریافت', tone: 'warning' },
  received: { label: 'دریافت شده', tone: 'success' },
};

export default {
  render({ store, root, query, path }) {
    let tab = query.tab === 'suppliers' ? 'suppliers' : 'orders';
    let status = ['pending', 'received'].includes(query.status) ? query.status : '';
    let q = query.q ?? '';

    root.innerHTML = `${pageHeader({
      title: 'خرید و تأمین‌کنندگان',
      subtitle: 'سفارش خرید، دریافت کالا و اطلاعات تأمین‌کنندگان',
      actions: `${button({ label: 'ثبت سفارش خرید', iconName: 'plus', href: '#/purchases/new' })}`,
    })}
    <div data-kpis></div>
    <div class="mt-4 md:mt-6"><div data-tabs>${tabs({ value: tab, items: [{ value: 'orders', label: 'سفارش‌های خرید' }, { value: 'suppliers', label: 'تأمین‌کنندگان' }] })}</div></div>
    <div data-body class="mt-4"></div>`;

    const kpisEl = root.querySelector('[data-kpis]');
    const body = root.querySelector('[data-body]');
    const tabsEl = root.querySelector('[data-tabs]');

    const render = () => {
      replaceQuery(path, { ...(tab !== 'orders' ? { tab } : {}), ...(status ? { status } : {}), ...(q ? { q } : {}) });
      const state = store.get();
      const pending = state.purchases.filter((p) => p.status === 'pending');
      const j = toJalaali(new Date());
      const month = state.purchases.filter((p) => {
        const pj = toJalaali(new Date(p.date));
        return pj.jy === j.jy && pj.jm === j.jm;
      });
      kpisEl.innerHTML = kpiStrip([
        statCard({ label: 'در انتظار دریافت', value: `${num(pending.length)} سفارش`, sub: `${num(pending.reduce((a, p) => a + p.items.length, 0))} قلم کالا`, iconName: 'truck', tone: pending.length ? 'warning' : 'success', href: '#/purchases?status=pending' }),
        statCard({ label: 'ارزش سفارش‌های در انتظار', value: moneyShort(pending.reduce((a, p) => a + p.total, 0)), sub: 'به قیمت خرید', iconName: 'wallet', tone: 'blush' }),
        statCard({ label: 'خرید ماه جاری', value: moneyShort(month.reduce((a, p) => a + p.total, 0)), sub: `${num(month.length)} سفارش`, iconName: 'banknote', tone: 'plum' }),
        statCard({ label: 'تأمین‌کنندگان', value: `${num(state.suppliers.length)} فعال`, sub: `${num(brands.length)} برند`, iconName: 'store', tone: 'neutral' }),
      ]);

      if (tab === 'orders') {
        const list = state.purchases
          .filter((p) => !status || p.status === status)
          .filter((p) => !q || matchesSearch(q, p.no, state.suppliers.find((s) => s.id === p.supplierId)?.name))
          .reverse();
        body.innerHTML = `<div class="mb-3 flex flex-wrap items-center gap-2">
            ${segmented({ name: 'status', value: status || 'all', options: [{ value: 'all', label: 'همه' }, { value: 'pending', label: 'در انتظار' }, { value: 'received', label: 'دریافت‌شده' }], attrs: 'data-status' })}
            <div class="min-w-0 flex-1 basis-56">${searchInput({ name: 'q', value: q, placeholder: 'شماره سفارش یا تأمین‌کننده…' })}</div>
          </div>
          <div class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card">${dataTable({
            columns: [
              { title: 'سفارش', render: (p) => `<a href="#/purchases/${p.id}" class="font-semibold tabular text-plum-700 hover:underline">${p.no}</a>` },
              { title: 'تاریخ', render: (p) => `<span class="tabular">${formatDate(p.date)}</span>`, className: 'text-sand-600' },
              { title: 'تأمین‌کننده', render: (p) => esc(state.suppliers.find((s) => s.id === p.supplierId)?.name ?? ''), hideBelow: 'md' },
              { title: 'اقلام', render: (p) => `${num(p.items.reduce((a, it) => a + it.qty, 0))} عدد`, className: 'text-end', hideBelow: 'lg' },
              { title: 'مبلغ', render: (p) => `<span class="font-semibold tabular">${money(p.total)}</span>`, className: 'text-end' },
              { title: 'وضعیت', render: (p) => badge(STATUS[p.status]?.label ?? p.status, STATUS[p.status]?.tone ?? 'neutral', { dot: true }) },
              { title: '', render: (p) => `<a href="#/purchases/${p.id}" class="inline-flex size-9 items-center justify-center rounded-full text-sand-600 hover:bg-sand-100" aria-label="مشاهده">${icon('chevron-left', 'size-4')}</a>`, className: 'text-end' },
            ],
            rows: list,
            mobileCard: (p) =>
              mobileCard({
                title: p.no,
                href: `#/purchases/${p.id}`,
                subtitle: `${formatDate(p.date)} · ${esc(state.suppliers.find((s) => s.id === p.supplierId)?.name ?? '')}`,
                rows: [
                  ['مبلغ', `<span class="font-semibold">${money(p.total)}</span>`],
                  ['اقلام', `${num(p.items.reduce((a, it) => a + it.qty, 0))} عدد`],
                ],
                trailing: badge(STATUS[p.status]?.label ?? p.status, STATUS[p.status]?.tone ?? 'neutral'),
              }),
          })}</div>`;
      } else {
        body.innerHTML = state.suppliers.length
          ? `<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">${state.suppliers
              .map((s) => {
                const pos = state.purchases.filter((p) => p.supplierId === s.id);
                const supplierBrands = brands.filter((b) => b.supplierId === s.id);
                const last = pos[pos.length - 1];
                return `<article class="flex flex-col rounded-xl border border-sand-200 bg-white p-4 shadow-card">
                  <div class="flex items-start gap-3">
                    ${iconTile('store', 'plum', 'lg')}
                    <div class="min-w-0 flex-1">
                      <h3 class="text-base font-bold text-sand-900">${esc(s.name)}</h3>
                      <div class="text-xs text-sand-500">مدیر فروش: ${esc(s.contact)}</div>
                      <div class="mt-1.5 flex flex-wrap gap-1.5">${supplierBrands.map((b) => badge(b.nameFa, 'neutral')).join('') || '<span class="text-xs text-sand-400">بدون برند</span>'}</div>
                    </div>
                  </div>
                  <dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div><dt class="text-xs text-sand-500">موبایل</dt><dd class="tabular font-medium text-sand-900"><a href="tel:${s.mobile}" class="hover:text-plum-700" dir="ltr">${formatMobile(s.mobile)}</a></dd></div>
                    <div><dt class="text-xs text-sand-500">تلفن</dt><dd class="tabular font-medium text-sand-900" dir="ltr">${formatPhone(s.phone)}</dd></div>
                    <div><dt class="text-xs text-sand-500">شرایط پرداخت</dt><dd class="font-medium text-sand-900">${esc(s.paymentTerm)}</dd></div>
                    <div><dt class="text-xs text-sand-500">زمان تحویل</dt><dd class="font-medium text-sand-900">${num(s.leadDays)} روز</dd></div>
                    <div><dt class="text-xs text-sand-500">کل خرید</dt><dd class="tabular font-medium text-sand-900">${money(pos.reduce((a, p) => a + p.total, 0))}</dd></div>
                    <div><dt class="text-xs text-sand-500">آخرین سفارش</dt><dd class="font-medium text-sand-900">${last ? formatDate(last.date, { year: false }) : '—'}</dd></div>
                  </dl>
                  <div class="mt-3 text-xs leading-5 text-sand-500">${icon('map-pin', 'size-3.5 inline -mt-0.5')} ${esc(s.address)}</div>
                  <div class="mt-4 flex gap-2 border-t border-sand-100 pt-3">
                    ${button({ label: 'ثبت سفارش', iconName: 'plus', size: 'sm', href: `#/purchases/new?supplier=${s.id}`, className: 'flex-1' })}
                    ${button({ label: 'سوابق', iconName: 'history', size: 'sm', variant: 'outline', action: 'supplier-history', attrs: `data-id="${s.id}"`, className: 'flex-1' })}
                  </div>
                </article>`;
              })
              .join('')}</div>`
          : emptyState({ iconName: 'truck', title: 'تأمین‌کننده‌ای ثبت نشده', className: 'py-16' });
      }
    };

    let timer = null;
    const onInput = (e) => {
      if (!e.target.matches('input[name="q"]')) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        q = e.target.value.trim();
        render();
        body.querySelector('input[name="q"]')?.focus();
      }, 220);
    };
    root.addEventListener('input', onInput);

    const unbind = bindActions(document.getElementById('app'), {
      tab: (e, t) => {
        tab = t.dataset.value;
        tabsEl.innerHTML = tabs({ value: tab, items: [{ value: 'orders', label: 'سفارش‌های خرید' }, { value: 'suppliers', label: 'تأمین‌کنندگان' }] });
        render();
      },
      segment: (e, t) => {
        if (!t.closest('[data-status]')) return;
        status = t.dataset.value === 'all' ? '' : t.dataset.value;
        render();
      },
      'clear-search': () => {
        q = '';
        render();
      },
      'supplier-history': (e, t) => {
        const state = store.get();
        const s = state.suppliers.find((x) => x.id === Number(t.dataset.id));
        if (!s) return;
        const pos = state.purchases.filter((p) => p.supplierId === s.id).reverse();
        openModal({
          title: `سوابق خرید — ${s.name}`,
          size: 'md',
          body: pos.length
            ? `<ul class="divide-y divide-sand-100">${pos
                .map((p) => {
                  const lines = p.items
                    .map((it) => {
                      const prod = state.products.find((x) => x.id === it.productId);
                      return `<li class="flex items-center gap-2 py-1 text-xs text-sand-600">${prod ? productThumb(prod, 'size-7') : ''}<span class="truncate">${esc(prod?.nameFa ?? '')}</span><span class="ms-auto tabular">${num(it.qty)} × ${num(it.unitCost)}</span></li>`;
                    })
                    .join('');
                  return `<li class="py-3">
                    <div class="flex items-center justify-between gap-2 text-sm"><a href="#/purchases/${p.id}" class="font-semibold tabular text-plum-700">${p.no}</a><span class="text-xs text-sand-500">${formatDate(p.date)}</span>${badge(STATUS[p.status].label, STATUS[p.status].tone)}</div>
                    <ul class="mt-1.5 space-y-1">${lines}</ul>
                    <div class="mt-1.5 text-end text-sm font-semibold tabular">${money(p.total)}</div>
                  </li>`;
                })
                .join('')}</ul>`
            : emptyState({ iconName: 'history', title: 'سفارشی برای این تأمین‌کننده ثبت نشده', className: 'py-8' }),
        });
      },
    });

    render();
    return { cleanup: () => { unbind(); root.removeEventListener('input', onInput); } };
  },
};
