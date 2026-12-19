// Sales history: today / week / month / all with search by invoice number or customer.

import { pageHeader, button, badge, emptyState, statCard, kpiStrip, segmented, iconButton } from '../ui/primitives.js';
import { searchInput } from '../ui/form.js';
import { dataTable, mobileCard } from '../ui/table.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, moneyShort, num, dec, matchesSearch } from '../core/format.js';
import { salesInRange } from '../core/domain.js';
import { PAYMENT_METHODS } from '../data/seed.js';
import { replaceQuery } from '../core/router.js';
import { addDays, startOfDay, toJalaali, formatDateTime, formatDate } from '../core/jalali.js';

const RANGES = [
  { value: 'today', label: 'امروز' },
  { value: 'week', label: '۷ روز' },
  { value: 'month', label: 'این ماه' },
  { value: 'all', label: 'همه' },
];
const PAYMENT_ICON = { pos: 'smartphone', cash: 'banknote', transfer: 'send' };
const PAYMENT_TONE = { pos: 'plum', cash: 'success', transfer: 'info' };

export default {
  render({ store, root, query, path }) {
    let range = RANGES.some((r) => r.value === query.range) ? query.range : 'today';
    let q = query.q ?? '';

    root.innerHTML = `${pageHeader({
      title: 'فروش',
      subtitle: 'فاکتورهای ثبت‌شده و رسید فروش',
      actions: `${button({ label: 'ثبت فروش جدید', iconName: 'plus', href: '#/sales/new' })}`,
    })}
    <div data-kpis></div>
    <div class="mt-4 flex flex-wrap items-center gap-2 md:mt-6">
      ${segmented({ name: 'range', value: range, options: RANGES, attrs: 'data-range' })}
      <div class="min-w-0 flex-1 basis-56">${searchInput({ name: 'q', value: q, placeholder: 'شماره فاکتور یا نام مشتری…' })}</div>
    </div>
    <div data-list class="mt-3 overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card"></div>`;

    const kpisEl = root.querySelector('[data-kpis]');
    const listEl = root.querySelector('[data-list]');

    const inRange = (state) => {
      const now = new Date();
      if (range === 'today') return state.sales.filter((s) => startOfDay(new Date(s.date)).getTime() === startOfDay(now).getTime());
      if (range === 'week') return salesInRange(state.sales, addDays(startOfDay(now), -6), now);
      if (range === 'month') {
        const j = toJalaali(now);
        return state.sales.filter((s) => {
          const sj = toJalaali(new Date(s.date));
          return sj.jy === j.jy && sj.jm === j.jm;
        });
      }
      return state.sales;
    };

    const render = () => {
      replaceQuery(path, { ...(range !== 'today' ? { range } : {}), ...(q ? { q } : {}) });
      const state = store.get();
      const all = inRange(state);
      const list = all
        .filter((s) => !q || matchesSearch(q, String(s.no), state.customers.find((c) => c.id === s.customerId)?.name, state.customers.find((c) => c.id === s.customerId)?.mobile))
        .reverse();
      const total = all.reduce((a, s) => a + s.total, 0);
      const profit = all.reduce((a, s) => a + s.total - s.cost, 0);
      const j = toJalaali(new Date());
      const monthSales = state.sales.filter((s) => {
        const sj = toJalaali(new Date(s.date));
        return sj.jy === j.jy && sj.jm === j.jm;
      });
      const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? '';
      kpisEl.innerHTML = kpiStrip([
        statCard({ label: `فروش ${rangeLabel === 'همه' ? 'کل' : rangeLabel}`, value: moneyShort(total), sub: `${num(all.length)} فاکتور`, iconName: 'receipt', tone: 'plum' }),
        statCard({ label: 'میانگین هر فاکتور', value: moneyShort(all.length ? total / all.length : 0), sub: `${num(all.length ? Math.round(all.reduce((a, s) => a + s.items.reduce((x, it) => x + it.qty, 0), 0) / all.length) : 0)} قلم در هر فاکتور`, iconName: 'cart', tone: 'blush' }),
        statCard({ label: `سود ${rangeLabel === 'همه' ? 'کل' : rangeLabel}`, value: moneyShort(profit), sub: total ? `${dec((profit / total) * 100)}٪ از فروش` : '—', iconName: 'percent', tone: 'success' }),
        statCard({ label: 'فروش ماه جاری', value: moneyShort(monthSales.reduce((a, s) => a + s.total, 0)), sub: `${num(monthSales.length)} فاکتور`, iconName: 'wallet', tone: 'info', href: '#/reports' }),
      ]);

      if (!list.length) {
        listEl.innerHTML = emptyState({ iconName: 'receipt', title: q ? 'فاکتوری با این مشخصات پیدا نشد' : 'در این بازه فاکتوری ثبت نشده', text: q ? 'عبارت جست‌وجو را تغییر دهید.' : 'با ثبت اولین فروش شروع کنید.', action: q ? button({ label: 'پاک کردن جست‌وجو', variant: 'secondary', action: 'clear-search' }) : button({ label: 'ثبت فروش جدید', iconName: 'plus', href: '#/sales/new' }) });
        return;
      }

      const customerCell = (s) => {
        const c = state.customers.find((x) => x.id === s.customerId);
        return c ? `<span class="flex items-center gap-2"><span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-plum-50 text-[11px] font-semibold text-plum-700">${esc(c.name.slice(0, 1))}</span><span class="truncate">${esc(c.name)}</span></span>` : '<span class="text-sand-400">حضوری</span>';
      };
      listEl.innerHTML = dataTable({
        columns: [
          { title: 'فاکتور', render: (s) => `<a href="#/sales/${s.id}" class="font-semibold tabular text-plum-700 hover:underline">${num(s.no)}</a>` },
          { title: 'زمان', render: (s) => `<span class="tabular">${formatDateTime(s.date)}</span>`, className: 'text-sand-600' },
          { title: 'مشتری', render: customerCell, hideBelow: 'md' },
          { title: 'اقلام', render: (s) => `${num(s.items.reduce((a, it) => a + it.qty, 0))} قلم`, className: 'text-end', hideBelow: 'lg' },
          { title: 'تخفیف', render: (s) => (s.discount ? money(s.discount) : '—'), className: 'text-end', hideBelow: 'xl' },
          { title: 'مبلغ', render: (s) => `<span class="font-semibold tabular">${money(s.total)}</span>`, className: 'text-end' },
          { title: 'پرداخت', render: (s) => badge(PAYMENT_METHODS[s.payment] ?? s.payment, PAYMENT_TONE[s.payment] ?? 'neutral', { iconName: PAYMENT_ICON[s.payment] }), hideBelow: 'lg' },
          { title: '', render: (s) => `<a href="#/sales/${s.id}" class="inline-flex size-9 items-center justify-center rounded-full text-sand-600 transition hover:bg-sand-100" aria-label="مشاهده رسید">${icon('chevron-left', 'size-4')}</a>`, className: 'text-end' },
        ],
        rows: list,
        mobileCard: (s) => {
          const c = state.customers.find((x) => x.id === s.customerId);
          return mobileCard({
            title: `فاکتور ${num(s.no)}`,
            href: `#/sales/${s.id}`,
            subtitle: `${formatDate(s.date, { year: false })} · ${new Date(s.date).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}${c ? ` · ${esc(c.name)}` : ''}`,
            rows: [
              ['مبلغ', `<span class="font-semibold">${money(s.total)}</span>`],
              ['اقلام', `${num(s.items.reduce((a, it) => a + it.qty, 0))} قلم`],
            ],
            trailing: badge(PAYMENT_METHODS[s.payment] ?? s.payment, PAYMENT_TONE[s.payment] ?? 'neutral'),
            attrs: 'data-sale-row',
          });
        },
      });
    };

    let timer = null;
    const onInput = (e) => {
      if (!e.target.matches('input[name="q"]')) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        q = e.target.value.trim();
        render();
        root.querySelector('input[name="q"]')?.focus();
      }, 220);
    };
    root.addEventListener('input', onInput);

    const unbind = bindActions(document.getElementById('app'), {
      segment: (e, t) => {
        if (!t.closest('[data-range]')) return;
        range = t.dataset.value;
        root.querySelector('[data-range]').outerHTML = segmented({ name: 'range', value: range, options: RANGES, attrs: 'data-range' });
        render();
      },
      'clear-search': () => {
        q = '';
        root.querySelector('input[name="q"]').value = '';
        render();
      },
    });

    render();
    return { cleanup: () => { unbind(); root.removeEventListener('input', onInput); } };
  },
};
