// Customers: searchable list with loyalty groups, add / edit dialog.

import { pageHeader, button, iconButton, badge, avatar, emptyState, statCard, kpiStrip } from '../ui/primitives.js';
import { searchInput, select } from '../ui/form.js';
import { dataTable, mobileCard } from '../ui/table.js';
import { openMenu, confirmDialog, toast } from '../ui/overlay.js';
import { openCustomerForm } from '../ui/quick-actions.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, moneyShort, num, dec, matchesSearch, formatMobile } from '../core/format.js';
import { CUSTOMER_GROUPS, customerGroupLabel, customerGroupTone } from '../core/domain.js';
import { replaceQuery } from '../core/router.js';
import { formatDate, toJalaali, daysFromToday } from '../core/jalali.js';

const SORTS = [
  { value: 'spend', label: 'بیشترین خرید' },
  { value: 'recent', label: 'آخرین خرید' },
  { value: 'orders', label: 'تعداد سفارش' },
  { value: 'name', label: 'نام (الف تا ی)' },
];

export default {
  render({ store, root, query, path }) {
    let group = CUSTOMER_GROUPS.some((g) => g.id === query.group) ? query.group : '';
    let q = query.q ?? '';
    let sort = SORTS.some((s) => s.value === query.sort) ? query.sort : 'spend';

    root.innerHTML = `${pageHeader({
      title: 'مشتریان',
      subtitle: 'مشتریان وفادار، جدید و غیرفعال فروشگاه',
      actions: `${button({ label: 'مشتری جدید', iconName: 'user-plus', action: 'add-customer' })}`,
    })}
    <div data-kpis></div>
    <div class="mt-4 flex flex-wrap items-center gap-2 md:mt-6">
      <div class="no-scrollbar flex gap-2 overflow-x-auto" data-groups></div>
      <div class="min-w-0 flex-1 basis-56">${searchInput({ name: 'q', value: q, placeholder: 'نام یا شماره موبایل مشتری…' })}</div>
      <div class="hidden w-44 md:block">${select({ name: 'sort', value: sort, options: SORTS, attrs: 'data-sort' })}</div>
    </div>
    <div data-list class="mt-3 overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card"></div>
    <div class="mt-2 w-full md:hidden">${select({ name: 'sort', value: sort, options: SORTS, attrs: 'data-sort' })}</div>`;

    const kpisEl = root.querySelector('[data-kpis]');
    const groupsEl = root.querySelector('[data-groups]');
    const listEl = root.querySelector('[data-list]');

    const groupChips = () =>
      [{ id: '', label: 'همه', count: store.get().customers.length }, ...CUSTOMER_GROUPS.map((g) => ({ ...g, count: store.get().customers.filter((c) => c.group === g.id).length }))]
        .map((g) => `<button type="button" data-action="group" data-value="${g.id}" aria-pressed="${group === g.id}" class="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition ${group === g.id ? 'border-plum-700 bg-plum-700 text-white' : 'border-sand-300 bg-white text-sand-700 hover:border-sand-400'}">${esc(g.label)}<span class="rounded-full ${group === g.id ? 'bg-white/20' : 'bg-sand-100'} px-1.5 text-xs tabular">${num(g.count)}</span></button>`)
        .join('');

    const render = () => {
      replaceQuery(path, { ...(group ? { group } : {}), ...(q ? { q } : {}), ...(sort !== 'spend' ? { sort } : {}) });
      const state = store.get();
      const j = toJalaali(new Date());
      const birthdayThisMonth = state.customers.filter((c) => c.birthDate && toJalaali(new Date(c.birthDate)).jm === j.jm).length;
      kpisEl.innerHTML = kpiStrip([
        statCard({ label: 'کل مشتریان', value: `${num(state.customers.length)} نفر`, sub: `${num(state.customers.filter((c) => c.group === 'new').length)} عضو جدید در ۴۵ روز`, iconName: 'users', tone: 'plum' }),
        statCard({ label: 'مشتریان وفادار', value: `${num(state.customers.filter((c) => c.group === 'loyal').length)} نفر`, sub: `${dec((state.customers.filter((c) => c.group === 'loyal').reduce((a, c) => a + c.totalSpend, 0) / Math.max(1, state.customers.reduce((a, c) => a + c.totalSpend, 0))) * 100)}٪ از کل خرید`, iconName: 'star', tone: 'blush' }),
        statCard({ label: 'مشتریان غیرفعال', value: `${num(state.customers.filter((c) => c.group === 'inactive').length)} نفر`, sub: 'بدون خرید در ۴۵ روز', iconName: 'clock', tone: 'warning', href: '#/customers?group=inactive' }),
        statCard({ label: 'تولد این ماه', value: `${num(birthdayThisMonth)} نفر`, sub: 'مناسب ارسال پیامک تولد', iconName: 'gift', tone: 'success', href: '#/sms?audience=birthday' }),
      ]);
      groupsEl.innerHTML = groupChips();

      const collator = new Intl.Collator('fa');
      const list = state.customers
        .filter((c) => !group || c.group === group)
        .filter((c) => !q || matchesSearch(q, c.name, c.mobile))
        .sort((a, b) => (sort === 'recent' ? new Date(b.lastPurchase ?? 0) - new Date(a.lastPurchase ?? 0) : sort === 'orders' ? b.orders - a.orders : sort === 'name' ? collator.compare(a.name, b.name) : b.totalSpend - a.totalSpend));

      if (!list.length) {
        listEl.innerHTML = emptyState({ iconName: 'users', title: q ? 'مشتری پیدا نشد' : 'در این گروه مشتری نیست', text: q ? 'نام یا شماره دیگری را جست‌وجو کنید.' : '', action: q ? button({ label: 'پاک کردن جست‌وجو', variant: 'secondary', action: 'clear-search' }) : button({ label: 'افزودن مشتری', iconName: 'user-plus', action: 'add-customer' }) });
        return;
      }
      const nameCell = (c) => `<a href="#/customers/${c.id}" class="flex items-center gap-3">${avatar(c.name, { size: 'sm' })}<span class="min-w-0"><span class="block truncate font-medium text-sand-900 hover:text-plum-700">${esc(c.name)}</span><span class="block text-xs tabular text-sand-500">${formatMobile(c.mobile)}</span></span></a>`;
      const actions = (c) => `<span class="flex items-center gap-1">${iconButton('sms', { action: 'sms', attrs: `data-id="${c.id}"`, label: 'ارسال پیامک', size: 'sm' })}${iconButton('more-v', { action: 'row-menu', attrs: `data-id="${c.id}"`, label: 'عملیات', size: 'sm' })}</span>`;
      listEl.innerHTML = dataTable({
        columns: [
          { title: 'مشتری', render: nameCell },
          { title: 'گروه', render: (c) => badge(customerGroupLabel(c.group).replace('مشتریان ', ''), customerGroupTone(c.group)) },
          { title: 'تعداد سفارش', className: 'tabular text-end', hideBelow: 'md', render: (c) => num(c.orders) },
          { title: 'مجموع خرید', className: 'text-end', render: (c) => `<span class="font-semibold tabular">${money(c.totalSpend)}</span>` },
          { title: 'آخرین خرید', hideBelow: 'lg', render: (c) => (c.lastPurchase ? formatDate(c.lastPurchase) : '<span class="text-sand-400">هنوز خرید نکرده</span>') },
          { title: '', render: actions, className: 'text-end' },
        ],
        rows: list,
        mobileCard: (c) =>
          mobileCard({
            title: c.name,
            href: `#/customers/${c.id}`,
            subtitle: formatMobile(c.mobile),
            badges: badge(customerGroupLabel(c.group).replace('مشتریان ', ''), customerGroupTone(c.group)),
            rows: [
              ['مجموع خرید', `<span class="font-semibold">${money(c.totalSpend)}</span>`],
              ['سفارش‌ها', num(c.orders)],
              ['آخرین خرید', c.lastPurchase ? formatDate(c.lastPurchase, { year: false }) : '—'],
            ],
            trailing: actions(c),
          }),
      });
      root.querySelectorAll('[data-sort]').forEach((sel) => {
        sel.addEventListener('change', () => {
          sort = sel.value;
          render();
        });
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
      'add-customer': () => openCustomerForm(store),
      group: (e, t) => {
        group = t.dataset.value;
        render();
      },
      sms: (e, t) => (location.hash = `#/sms?customer=${t.dataset.id}`),
      'clear-search': () => {
        q = '';
        render();
      },
      'row-menu': (e, t) => {
        const c = store.get().customers.find((x) => x.id === Number(t.dataset.id));
        if (!c) return;
        openMenu(t, [
          { label: 'مشاهده پروفایل', iconName: 'user', href: `#/customers/${c.id}` },
          { label: 'ثبت فروش برای این مشتری', iconName: 'cart', href: `#/sales/new?customer=${c.id}` },
          { label: 'ارسال پیامک', iconName: 'sms', href: `#/sms?customer=${c.id}` },
          { label: 'ویرایش', iconName: 'pencil', onClick: () => openCustomerForm(store, c) },
          {
            label: 'حذف مشتری',
            iconName: 'trash',
            tone: 'danger',
            onClick: async () => {
              const ok = await confirmDialog({ title: 'حذف مشتری', text: `«${esc(c.name)}» از فهرست مشتریان حذف می‌شود. سوابق فاکتورهای او باقی می‌ماند.`, confirmLabel: 'حذف مشتری' });
              if (!ok) return;
              store.update('customers', (list) => list.filter((x) => x.id !== c.id));
              toast('مشتری حذف شد', 'info');
            },
          },
        ]);
      },
    });

    render();
    return { cleanup: () => { unbind(); root.removeEventListener('input', onInput); } };
  },
};
