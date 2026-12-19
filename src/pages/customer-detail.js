// Customer profile: statistics, purchase history and quick actions (SMS, new sale, edit).

import { pageHeader, button, badge, avatar, card, keyValue, emptyState, statCard, kpiStrip, notice, iconButton } from '../ui/primitives.js';
import { productThumb } from '../ui/product.js';
import { openMenu, confirmDialog, toast } from '../ui/overlay.js';
import { openCustomerForm } from '../ui/quick-actions.js';
import { icon } from '../ui/icons.js';
import { esc, bindActions } from '../core/dom.js';
import { money, moneyShort, num, dec, formatMobile } from '../core/format.js';
import { customerGroupLabel, customerGroupTone } from '../core/domain.js';
import { PAYMENT_METHODS } from '../data/seed.js';
import { formatDateTime, formatDate, toJalaali, daysFromToday, MONTHS } from '../core/jalali.js';

export default {
  render({ store, root, params }) {
    const renderPage = () => {
      const state = store.get();
      const c = state.customers.find((x) => x.id === Number(params.id));
      if (!c) {
        root.innerHTML = emptyState({ iconName: 'users', title: 'این مشتری پیدا نشد', text: 'ممکن است حذف شده باشد.', className: 'py-20', action: button({ label: 'بازگشت به مشتریان', href: '#/customers', variant: 'secondary' }) });
        return;
      }
      const sales = state.sales.filter((s) => s.customerId === c.id).reverse();
      const avg = c.orders ? c.totalSpend / c.orders : 0;
      const sinceLast = c.lastPurchase ? daysFromToday(new Date(c.lastPurchase)) : null;
      const birth = c.birthDate ? new Date(c.birthDate) : null;
      const birthJ = birth ? toJalaali(birth) : null;
      const todayJ = toJalaali(new Date());

      root.innerHTML = `${pageHeader({
        title: esc(c.name),
        subtitle: `${formatMobile(c.mobile)} · عضویت ${formatDate(c.joinDate, { year: true })}`,
        back: '#/customers',
        meta: [badge(customerGroupLabel(c.group).replace('مشتریان ', ''), customerGroupTone(c.group)), birthJ ? badge(`تولد: ${num(birthJ.jd)} ${MONTHS[birthJ.jm - 1]}`, 'blush', { iconName: 'cake' }) : ''].join(''),
        actions: `${iconButton('more-v', { action: 'customer-menu', label: 'عملیات' })}${button({ label: 'ویرایش', variant: 'outline', iconName: 'pencil', action: 'edit' })}${button({ label: 'ارسال پیامک', variant: 'secondary', iconName: 'sms', href: `#/sms?customer=${c.id}` })}${button({ label: 'ثبت فروش', iconName: 'cart', href: `#/sales/new?customer=${c.id}` })}`,
      })}
      ${kpiStrip([statCard({ label: 'مجموع خرید', value: moneyShort(c.totalSpend), sub: `${num(c.orders)} فاکتور`, iconName: 'wallet', tone: 'plum' }),
        statCard({ label: 'میانگین هر خرید', value: moneyShort(avg), sub: `${num(sales.length ? Math.round(sales.reduce((a, s) => a + s.items.reduce((x, it) => x + it.qty, 0), 0) / sales.length) : 0)} قلم در هر فاکتور`, iconName: 'receipt', tone: 'blush' }),
        statCard({ label: 'آخرین خرید', value: c.lastPurchase ? formatDate(c.lastPurchase, { year: false }) : '—', sub: sinceLast != null ? `${num(Math.abs(sinceLast))} روز پیش` : 'هنوز خرید نکرده', iconName: 'history', tone: 'neutral' }),
        statCard({ label: 'وضعیت', value: c.group === 'inactive' ? 'غیرفعال' : c.group === 'loyal' ? 'وفادار' : c.group === 'new' ? 'جدید' : 'عادی', sub: c.group === 'inactive' ? 'برای ارسال پیامک تشویقی مناسب است' : c.group === 'new' ? 'خرید اول را انجام داده' : 'مشتری فعال فروشگاه', iconName: 'star', tone: customerGroupTone(c.group) === 'neutral' ? 'info' : customerGroupTone(c.group) })])}

      <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div class="lg:col-span-2">${card({
          title: 'تاریخچه خرید',
          subtitle: `${num(sales.length)} فاکتور`,
          iconName: 'receipt',
          body: sales.length
            ? `<ul class="divide-y divide-sand-100">${sales
                .slice(0, 30)
                .map((s) => {
                  const first = s.items[0];
                  const p = state.products.find((x) => x.id === first?.productId);
                  const count = s.items.reduce((a, it) => a + it.qty, 0);
                  return `<li><a href="#/sales/${s.id}" class="flex items-center gap-3 px-4 py-3 transition hover:bg-sand-50">
                    ${p ? productThumb(p, 'size-12') : `<span class="flex size-12 items-center justify-center rounded-lg bg-sand-100 text-sand-400">${icon('receipt', 'size-5')}</span>`}
                    <span class="min-w-0 flex-1">
                      <span class="block truncate text-sm font-medium text-sand-900">فاکتور ${num(s.no)} · ${num(count)} قلم${s.items.length > 1 ? ` · ${esc(state.products.find((x) => x.id === s.items[1].productId)?.nameFa ?? '')} و…` : ''}</span>
                      <span class="block text-xs text-sand-500">${formatDateTime(s.date)} · ${PAYMENT_METHODS[s.payment] ?? ''}</span>
                    </span>
                    <span class="shrink-0 text-sm font-semibold tabular text-sand-900">${money(s.total)}</span>
                    ${icon('chevron-left', 'size-4 text-sand-400')}
                  </a></li>`;
                })
                .join('')}</ul>`
            : emptyState({ iconName: 'receipt', title: 'هنوز خریدی ثبت نشده', action: button({ label: 'ثبت اولین فروش', size: 'sm', iconName: 'cart', href: `#/sales/new?customer=${c.id}` }), className: 'py-8' }),
          bodyClassName: 'p-0',
        })}</div>
        <div class="space-y-4">
          ${card({
            title: 'اطلاعات تماس',
            iconName: 'user',
            body: `<div class="flex items-center gap-3">${avatar(c.name, { size: 'xl' })}<div class="min-w-0"><div class="text-base font-bold text-sand-900">${esc(c.name)}</div><a href="tel:${c.mobile}" class="block text-sm tabular text-plum-700 hover:underline" dir="ltr">${formatMobile(c.mobile)}</a></div></div>
              <dl class="mt-3 divide-y divide-sand-100">
                ${keyValue('گروه', badge(customerGroupLabel(c.group).replace('مشتریان ', ''), customerGroupTone(c.group)))}
                ${keyValue('تاریخ عضویت', formatDate(c.joinDate))}
                ${keyValue('تاریخ تولد', birthJ ? `${num(birthJ.jd)} ${MONTHS[birthJ.jm - 1]}` : 'ثبت نشده')}
                ${keyValue('جنسیت', c.gender === 'm' ? 'مرد' : 'زن')}
              </dl>
              ${c.note ? `<p class="mt-3 rounded-lg bg-sand-50 p-3 text-xs leading-6 text-sand-600">${esc(c.note)}</p>` : ''}`,
          })}
          ${c.group === 'inactive' ? notice(`این مشتری بیش از ۴۵ روز است خرید نکرده است. <a href="#/sms?customer=${c.id}&template=discount" class="font-medium underline underline-offset-4">ارسال پیامک تخفیف</a> می‌تواند او را برگرداند.`, { tone: 'warning', iconName: 'sms' }) : ''}
          ${birthJ && birthJ.jm === todayJ.jm ? notice('تولد این مشتری در ماه جاری است؛ یک پیامک تبریک بفرستید.', { tone: 'blush', iconName: 'gift' }) : ''}
        </div>
      </div>`;
    };

    renderPage();
    const unsub = store.subscribe(renderPage);
    const current = () => store.get().customers.find((x) => x.id === Number(params.id));

    const unbind = bindActions(document.getElementById('app'), {
      edit: () => current() && openCustomerForm(store, current()),
      'customer-menu': (e, t) => {
        const c = current();
        if (!c) return;
        openMenu(t, [
          { label: 'ویرایش اطلاعات', iconName: 'pencil', onClick: () => openCustomerForm(store, c) },
          { label: 'کپی شماره موبایل', iconName: 'copy', onClick: () => navigator.clipboard?.writeText(c.mobile).then(() => toast('شماره موبایل کپی شد', 'success')) },
          {
            label: 'حذف مشتری',
            iconName: 'trash',
            tone: 'danger',
            onClick: async () => {
              const ok = await confirmDialog({ title: 'حذف مشتری', text: `«${esc(c.name)}» از فهرست مشتریان حذف می‌شود. سوابق فاکتورهای او باقی می‌ماند.`, confirmLabel: 'حذف مشتری' });
              if (!ok) return;
              store.update('customers', (list) => list.filter((x) => x.id !== c.id));
              toast('مشتری حذف شد', 'info');
              location.hash = '#/customers';
            },
          },
        ]);
      },
    });
    return { cleanup: () => { unsub(); unbind(); } };
  },
};
