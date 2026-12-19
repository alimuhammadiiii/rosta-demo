// SMS panel: templates, audience groups, character/page/cost calculation, preview,
// simulated send and history. Nothing is ever really sent — the UI says so clearly.

import { pageHeader, button, badge, avatar, card, emptyState, statCard, notice, iconTile, kpiStrip } from '../ui/primitives.js';
import { textarea, field } from '../ui/form.js';
import { openModal, confirmDialog, toast } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, num, dec, matchesSearch, formatMobile } from '../core/format.js';
import { SMS_TEMPLATES } from '../data/seed.js';
import { sendSms, smsPageCount } from '../core/actions.js';
import { replaceQuery } from '../core/router.js';
import { formatDateTime, toJalaali, toGregorianDate, daysFromToday, addDays } from '../core/jalali.js';
import { dataTable, mobileCard } from '../ui/table.js';

const TEMPLATE_ICON = { discount: 'percent', birthday: 'cake', 'in-stock': 'bell', thanks: 'heart', festival: 'party' };

export default {
  render({ store, root, query, path }) {
    let templateId = SMS_TEMPLATES.some((t) => t.id === query.template) ? query.template : 'discount';
    let text = SMS_TEMPLATES.find((t) => t.id === templateId).text;
    let audienceId = query.audience === 'birthday' ? 'birthday' : 'loyal';
    let customIds = query.customer ? [Number(query.customer)] : [];

    root.innerHTML = `${pageHeader({
      title: 'پنل پیامکی',
      subtitle: 'ارسال گروهی و هدفمند پیامک به مشتریان فروشگاه',
      meta: badge('ارسال شبیه‌سازی‌شده — هیچ پیامکی واقعاً ارسال نمی‌شود', 'warning', { dot: true, iconName: 'info' }),
    })}
    <div data-kpis></div>
    <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
      <div class="space-y-4 lg:col-span-3">
        ${card({
          title: 'متن پیامک',
          iconName: 'sms',
          action: `<span class="text-xs text-sand-500">قالب‌های آماده</span>`,
          body: `<div class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1" data-templates></div>
            <textarea name="text" rows="5" data-text class="w-full resize-y rounded-lg border border-sand-300 px-3 py-2.5 text-sm leading-7 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" placeholder="متن پیامک را بنویسید…">${esc(text)}</textarea>
            <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-sand-500">
              <span>از <code class="rounded bg-sand-100 px-1.5 py-0.5 text-plum-700" dir="ltr">{'{name}'}</code> برای نام و <code class="rounded bg-sand-100 px-1.5 py-0.5 text-plum-700" dir="ltr">{'{product}'}</code> برای نام محصول استفاده کنید</span>
              <span data-count class="font-medium tabular"></span>
            </div>`,
        })}
        ${card({ title: 'مخاطبان', iconName: 'users', subtitle: 'گروه دریافت‌کنندگان پیامک', body: '<div data-audience class="space-y-3"></div>' })}
      </div>
      <div class="space-y-4 lg:col-span-2">
        ${card({ title: 'پیش‌نمایش', iconName: 'smartphone', body: '<div data-preview class="pt-1"></div>' })}
        ${card({ title: 'خلاصه ارسال', iconName: 'info', body: '<div data-summary></div>' })}
        <button type="button" data-action="send" class="flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-plum-700 text-base font-semibold text-white shadow-soft transition hover:bg-plum-800">${icon('send', 'size-5')}ارسال پیامک</button>
      </div>
    </div>
    <div class="mt-4">${card({ title: 'تاریخچه ارسال', iconName: 'history', subtitle: 'پیامک‌های شبیه‌سازی‌شده اخیر', body: '<div data-history></div>', bodyClassName: 'p-0' })}</div>`;

    const kpisEl = root.querySelector('[data-kpis]');
    const templatesEl = root.querySelector('[data-templates]');
    const audienceEl = root.querySelector('[data-audience]');
    const previewEl = root.querySelector('[data-preview]');
    const summaryEl = root.querySelector('[data-summary]');
    const historyEl = root.querySelector('[data-history]');
    const textEl = root.querySelector('[data-text]');

    const audiences = (state) => {
      const today = new Date();
      const upcomingBirthday = (c) => {
        if (!c.birthDate) return false;
        const b = toJalaali(new Date(c.birthDate));
        const tj = toJalaali(today);
        let d = toGregorianDate(tj.jy, b.jm, b.jd);
        if (!d || d < today) d = toGregorianDate(tj.jy + 1, b.jm, b.jd);
        return d ? daysFromToday(d, today) <= 30 : false;
      };
      return [
        { id: 'all', label: 'همه مشتریان', iconName: 'users', list: state.customers },
        { id: 'loyal', label: 'مشتریان وفادار', iconName: 'star', list: state.customers.filter((c) => c.group === 'loyal') },
        { id: 'inactive', label: 'مشتریان غیرفعال', iconName: 'clock', list: state.customers.filter((c) => c.group === 'inactive') },
        { id: 'new', label: 'مشتریان جدید', iconName: 'sparkles', list: state.customers.filter((c) => c.group === 'new') },
        { id: 'buyers', label: 'خریدکنندگان ۳۰ روز اخیر', iconName: 'receipt', list: state.customers.filter((c) => c.lastPurchase && daysFromToday(new Date(c.lastPurchase), today) >= -30) },
        { id: 'birthday', label: 'تولدهای ۳۰ روز آینده', iconName: 'cake', list: state.customers.filter(upcomingBirthday) },
        { id: 'custom', label: 'انتخاب دستی', iconName: 'user-plus', list: state.customers.filter((c) => customIds.includes(c.id)) },
      ];
    };

    const currentAudience = () => audiences(store.get()).find((a) => a.id === audienceId) ?? audiences(store.get())[0];
    const renderText = (t, name = 'مریم') => t.replace(/\{name\}/g, name).replace(/\{product\}/g, 'سرم ویتامین C');

    const render = () => {
      const state = store.get();
      replaceQuery(path, { ...(templateId !== 'discount' ? { template: templateId } : {}), ...(audienceId !== 'loyal' ? { audience: audienceId } : {}) });
      const pagePrice = state.settings.smsPagePrice ?? 290;
      const pages = smsPageCount(text.length);
      const audience = currentAudience();
      const count = audience.list.length;
      const cost = count * pages * pagePrice;

      kpisEl.innerHTML = kpiStrip([
        statCard({ label: 'اعتبار باقی‌مانده', value: money(state.sms.credit), sub: `معادل ${num(Math.floor(state.sms.credit / pagePrice))} پیامک`, iconName: 'wallet', tone: 'plum' }),
        statCard({ label: 'پیامک‌های ارسال‌شده', value: `${num(state.sms.totalSent)} پیامک`, sub: `${num(state.sms.history.length)} ارسال گروهی اخیر`, iconName: 'send', tone: 'blush' }),
        statCard({ label: 'مخاطبان قابل ارسال', value: `${num(state.customers.length)} مشتری`, sub: `هر پیامک ${money(pagePrice)}`, iconName: 'users', tone: 'neutral' }),
      ]);

      templatesEl.innerHTML = SMS_TEMPLATES.map(
        (t) => `<button type="button" data-action="template" data-id="${t.id}" aria-pressed="${t.id === templateId}" class="flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition ${t.id === templateId ? 'border-plum-700 bg-plum-700 text-white' : 'border-sand-300 bg-white text-sand-700 hover:border-plum-300'}">${icon(TEMPLATE_ICON[t.id] ?? 'sms', 'size-4')}${esc(t.title)}</button>`
      ).join('');

      audienceEl.innerHTML = `<div class="grid grid-cols-2 gap-2 md:grid-cols-3">${audiences(state)
        .map(
          (a) => `<button type="button" data-action="audience" data-id="${a.id}" aria-pressed="${a.id === audienceId}" class="flex flex-col items-start gap-1.5 rounded-xl border p-3 text-start transition cursor-pointer ${a.id === audienceId ? 'border-plum-700 bg-plum-50 ring-2 ring-plum-500/20' : 'border-sand-200 bg-white hover:border-plum-300'}">
            <span class="flex size-8 items-center justify-center rounded-lg ${a.id === audienceId ? 'bg-plum-700 text-white' : 'bg-sand-100 text-sand-600'}">${icon(a.iconName, 'size-4')}</span>
            <span class="text-sm font-medium text-sand-900">${esc(a.label)}</span>
            <span class="text-xs tabular text-sand-500">${num(a.list.length)} مخاطب</span>
          </button>`
        )
        .join('')}</div>
        ${audienceId === 'custom' ? `<button type="button" data-action="pick-custom" class="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-plum-50 px-3 text-sm font-medium text-plum-700 hover:bg-plum-100">${icon('user-plus', 'size-4')}انتخاب مشتریان (${num(customIds.length)} انتخاب‌شده)</button>` : ''}
        <div class="flex flex-wrap items-center gap-2 text-xs text-sand-500">
          <span>دریافت‌کنندگان:</span>
          <span class="flex -space-x-2 space-x-reverse">${audience.list.slice(0, 6).map((c) => avatar(c.name, { size: 'sm', className: 'ring-2 ring-white' })).join('')}</span>
          <span>${count > 6 ? `و ${num(count - 6)} نفر دیگر` : ''}</span>
        </div>`;

      const sample = audience.list[0];
      previewEl.innerHTML = `<div class="mx-auto w-full max-w-64">
        <div class="rounded-[2rem] bg-sand-900 p-2 shadow-pop">
          <div class="flex h-96 flex-col overflow-hidden rounded-[1.6rem] bg-white">
            <div class="flex items-center justify-center pt-2 text-[10px] font-semibold text-sand-500">۹:۴۱</div>
            <div class="mt-2 flex items-center gap-2 border-b border-sand-100 px-3 pb-2">${icon('chevron-right', 'size-3 text-sand-400')}<span class="flex size-7 items-center justify-center rounded-full bg-plum-700 text-[10px] font-bold text-white">ر</span><div class="min-w-0 flex-1"><div class="text-[11px] font-semibold text-sand-900">رستا — پیامک فروشگاه</div><div class="text-[10px] tabular text-sand-500">${esc(state.settings.smsSender ?? '50004275')}</div></div></div>
            <div class="flex-1 space-y-2 overflow-hidden bg-sand-50 p-3">
              <div class="ms-auto w-fit max-w-[88%] rounded-2xl rounded-ss-sm bg-white px-3 py-2 text-xs leading-6 text-sand-800 shadow-soft">${esc(renderText(text, sample ? sample.name.split(' ')[0] : 'مشتری'))}</div>
              <div class="text-end text-[10px] text-sand-400">اکنون · تحویل‌شده (شبیه‌سازی)</div>
            </div>
            <div class="border-t border-sand-100 px-3 py-2 text-[10px] text-sand-400">پیش‌نمایش برای ${sample ? esc(sample.name) : 'مشتری نمونه'}</div>
          </div>
        </div>
      </div>`;

      const remaining = state.sms.credit - cost;
      summaryEl.innerHTML = `<dl class="divide-y divide-sand-100 text-sm">
        <div class="flex justify-between py-2"><dt class="text-sand-500">گروه مخاطبان</dt><dd class="font-medium">${esc(audience.label)}</dd></div>
        <div class="flex justify-between py-2"><dt class="text-sand-500">تعداد دریافت‌کنندگان</dt><dd class="font-semibold tabular">${num(count)} نفر</dd></div>
        <div class="flex justify-between py-2"><dt class="text-sand-500">تعداد کاراکتر</dt><dd class="tabular">${num(text.length)}</dd></div>
        <div class="flex justify-between py-2"><dt class="text-sand-500">صفحه‌های هر پیامک</dt><dd class="tabular">${num(pages)}</dd></div>
        <div class="flex justify-between py-2"><dt class="text-sand-500">هزینه هر مخاطب</dt><dd class="tabular">${money(pages * pagePrice)}</dd></div>
        <div class="flex items-baseline justify-between py-2 font-bold text-sand-900"><dt>هزینه کل ارسال</dt><dd class="text-lg tabular">${money(cost)}</dd></div>
        <div class="flex justify-between py-2"><dt class="text-sand-500">اعتبار بعد از ارسال</dt><dd class="tabular ${remaining < 0 ? 'font-semibold text-danger-600' : ''}">${money(Math.max(0, remaining))}</dd></div>
      </dl>`;

      const countEl = root.querySelector('[data-count]');
      countEl.innerHTML = `<span class="${pages > 3 ? 'text-warning-700' : ''}">${num(text.length)} کاراکتر · ${num(pages)} پیامک</span>`;

      const history = state.sms.history;
      historyEl.innerHTML = history.length
        ? dataTable({
            columns: [
              { title: 'تاریخ', render: (h) => `<span class="tabular">${formatDateTime(h.date)}</span>`, className: 'text-sand-600' },
              { title: 'قالب', render: (h) => esc(SMS_TEMPLATES.find((t) => t.id === h.templateId)?.title ?? 'پیامک دلخواه') },
              { title: 'گروه مخاطبان', render: (h) => esc(h.audience), hideBelow: 'md' },
              { title: 'دریافت‌کنندگان', render: (h) => `${num(h.recipients)} نفر`, className: 'tabular text-end' },
              { title: 'صفحه', render: (h) => num(h.pages), className: 'tabular text-end', hideBelow: 'lg' },
              { title: 'هزینه', render: (h) => `<span class="tabular">${money(h.cost)}</span>`, className: 'text-end' },
              { title: 'وضعیت', render: () => badge('ارسال شد', 'success', { dot: true }) },
            ],
            rows: history,
            mobileCard: (h) => mobileCard({ title: SMS_TEMPLATES.find((t) => t.id === h.templateId)?.title ?? 'پیامک', subtitle: `${formatDateTime(h.date)} · ${esc(h.audience)}`, rows: [['دریافت‌کنندگان', `${num(h.recipients)} نفر`], ['هزینه', money(h.cost)]], trailing: badge('ارسال شد', 'success'), iconName: TEMPLATE_ICON[h.templateId] ?? 'sms' }),
          })
        : emptyState({ iconName: 'sms', title: 'هنوز پیامکی ارسال نشده', className: 'py-8' });
    };

    const pickCustom = () => {
      const state = store.get();
      const m = openModal({
        title: 'انتخاب مخاطبان',
        size: 'sm',
        body: `<input type="search" name="cq" placeholder="جست‌وجوی مشتری…" class="mb-2 h-11 w-full rounded-lg border border-sand-300 px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" />
          <div class="max-h-96 divide-y divide-sand-100 overflow-y-auto" data-clist></div>`,
        footer: `${button({ label: 'انتخاب همه', variant: 'ghost', action: 'pick-all' })}${button({ label: 'تأیید', action: 'pick-done', iconName: 'check' })}`,
      });
      const renderList = () => {
        const f = m.body.querySelector('[name="cq"]').value.trim();
        m.body.querySelector('[data-clist]').innerHTML = state.customers
          .filter((c) => matchesSearch(f, c.name, c.mobile))
          .map(
            (c) => `<label class="flex cursor-pointer items-center gap-3 px-2 py-2.5 hover:bg-sand-50">
              <input type="checkbox" value="${c.id}" ${customIds.includes(c.id) ? 'checked' : ''} class="size-5 rounded accent-plum-700" data-pick />
              ${avatar(c.name, { size: 'sm' })}
              <span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${esc(c.name)}</span><span class="block text-xs tabular text-sand-500">${formatMobile(c.mobile)}</span></span>
            </label>`
          )
          .join('');
      };
      renderList();
      m.body.querySelector('[name="cq"]').addEventListener('input', renderList);
      m.body.addEventListener('change', (e) => {
        if (!e.target.matches('[data-pick]')) return;
        const id = Number(e.target.value);
        customIds = e.target.checked ? [...new Set([...customIds, id])] : customIds.filter((x) => x !== id);
      });
      on(m.wrap, 'click', '[data-action="pick-all"]', () => {
        customIds = state.customers.map((c) => c.id);
        renderList();
      });
      on(m.wrap, 'click', '[data-action="pick-done"]', () => {
        m.close();
        render();
      });
    };

    const send = async () => {
      const state = store.get();
      const audience = currentAudience();
      const pagePrice = state.settings.smsPagePrice ?? 290;
      const pages = smsPageCount(text.length);
      const cost = audience.list.length * pages * pagePrice;
      if (!text.trim()) return toast('متن پیامک را وارد کنید', 'warning');
      if (!audience.list.length) return toast('گروه مخاطبان خالی است', 'warning');
      if (cost > state.sms.credit) return toast('اعتبار پنل برای این ارسال کافی نیست', 'error');
      const ok = await confirmDialog({
        title: 'تأیید ارسال پیامک',
        tone: 'primary',
        iconName: 'send',
        text: `<dl class="space-y-2"><div class="flex justify-between"><dt>دریافت‌کنندگان</dt><dd class="font-semibold tabular">${num(audience.list.length)} نفر (${esc(audience.label)})</dd></div><div class="flex justify-between"><dt>هر پیامک</dt><dd class="font-semibold tabular">${num(pages)} صفحه</dd></div><div class="flex justify-between"><dt>هزینه کل</dt><dd class="font-semibold tabular">${money(cost)}</dd></div></dl><p class="mt-3 rounded-lg bg-warning-50 px-3 py-2 text-xs leading-6 text-warning-700">این یک ارسال شبیه‌سازی‌شده است؛ هیچ پیامکی واقعاً ارسال نمی‌شود و فقط اعتبار فرضی کم می‌شود.</p>`,
        confirmLabel: 'تأیید و ارسال (شبیه‌سازی)',
      });
      if (!ok) return;
      sendSms(store, { templateId, text, recipients: audience.list.length, audienceLabel: audience.label, date: new Date() });
      toast(`پیامک برای ${num(audience.list.length)} مخاطب «ارسال» شد (شبیه‌سازی)`, 'success');
      render();
    };

    textEl.addEventListener('input', () => {
      text = textEl.value;
      const state = store.get();
      const pages = smsPageCount(text.length);
      root.querySelector('[data-count]').innerHTML = `<span class="${pages > 3 ? 'text-warning-700' : ''}">${num(text.length)} کاراکتر · ${num(pages)} پیامک</span>`;
      const audience = currentAudience();
      const pagePrice = state.settings.smsPagePrice ?? 290;
      const cost = audience.list.length * pages * pagePrice;
      const preview = previewEl.querySelector('.rounded-2xl');
      if (preview) preview.textContent = renderText(text, audience.list[0] ? audience.list[0].name.split(' ')[0] : 'مشتری');
      const dds = summaryEl.querySelectorAll('dd');
      if (dds.length >= 6) {
        dds[2].textContent = num(text.length);
        dds[3].textContent = num(pages);
        dds[4].textContent = money(pages * pagePrice);
        dds[5].textContent = money(cost);
        dds[6].textContent = money(Math.max(0, state.sms.credit - cost));
      }
    });

    const unbind = bindActions(document.getElementById('app'), {
      template: (e, t) => {
        templateId = t.dataset.id;
        text = SMS_TEMPLATES.find((x) => x.id === templateId).text;
        textEl.value = text;
        render();
      },
      audience: (e, t) => {
        audienceId = t.dataset.id;
        render();
        if (audienceId === 'custom' && !customIds.length) pickCustom();
      },
      'pick-custom': () => pickCustom(),
      send: () => send(),
    });

    if (query.customer) audienceId = 'custom';
    render();
    return { cleanup: unbind };
  },
};
