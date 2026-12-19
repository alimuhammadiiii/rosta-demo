// Jalali (Persian) date picker: button field + calendar popover (desktop) or bottom sheet (mobile).
// Usage: put datePickerField() in the form markup, then bindJalaliPicker(formRoot, { onChange }).
// Read the value with pickerValue(formRoot, name) → Date | null.

import { icon } from './icons.js';
import { esc, on } from '../core/dom.js';
import { toFa } from '../core/format.js';
import { toJalaali, toGregorianDate, jalaaliMonthLength, MONTHS, formatDateISO, startOfDay } from '../core/jalali.js';
import { openModal, isDesktop } from './overlay.js';

const DAY_LETTERS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']; // Saturday → Friday

export function datePickerField({ label, name, value = null, hint, id }) {
  const fid = id ?? `dp-${name}`;
  const date = value ? new Date(value) : null;
  return `<div class="relative" data-picker="${esc(name)}">
    <span class="mb-1.5 block text-sm font-medium text-sand-800">${esc(label)}</span>
    <button type="button" id="${fid}" data-picker-trigger class="flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-sand-300 bg-white px-3 text-start text-sm text-sand-900 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] transition hover:border-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" data-value="${date ? date.toISOString() : ''}">
      ${icon('calendar', 'size-[18px] text-sand-400')}
      <span data-picker-label class="${date ? '' : 'text-sand-400'}">${date ? formatDateISO(date) : 'انتخاب تاریخ'}</span>
      ${date ? `<span data-picker-clear class="ms-auto rounded-full p-1 text-sand-400 hover:bg-sand-100 hover:text-sand-700" role="button" aria-label="پاک کردن">${icon('x', 'size-4')}</span>` : ''}
    </button>
    ${hint ? `<p class="mt-1.5 text-xs text-sand-500">${esc(hint)}</p>` : ''}
  </div>`;
}

export function pickerValue(scope, name) {
  const raw = scope.querySelector(`[data-picker="${CSS.escape(name)}"] [data-picker-trigger]`)?.dataset.value;
  return raw ? new Date(raw) : null;
}

function shiftMonth({ jy, jm }, delta) {
  let m = jm + delta;
  let y = jy;
  if (m < 1) {
    m = 12;
    y -= 1;
  }
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return { jy: y, jm: m };
}

function calendarHtml(view, selected, today) {
  const first = toGregorianDate(view.jy, view.jm, 1);
  const offset = (first.getDay() + 1) % 7; // 0 = Saturday
  const len = jalaaliMonthLength(view.jy, view.jm);
  const sel = selected ? toJalaali(selected) : null;
  const td = toJalaali(today);
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('<span></span>');
  for (let d = 1; d <= len; d++) {
    const isSel = sel && sel.jy === view.jy && sel.jm === view.jm && sel.jd === d;
    const isToday = td.jy === view.jy && td.jm === view.jm && td.jd === d;
    cells.push(
      `<button type="button" data-cal-day="${d}" aria-pressed="${!!isSel}" class="flex h-10 items-center justify-center rounded-full text-sm tabular transition cursor-pointer ${isSel ? 'bg-plum-700 font-semibold text-white' : isToday ? 'bg-plum-50 font-semibold text-plum-700 ring-1 ring-plum-200' : 'text-sand-800 hover:bg-sand-100'}">${toFa(d)}</button>`
    );
  }
  while (cells.length % 7) cells.push('<span></span>');
  return `<div class="calendar" dir="rtl">
    <div class="mb-2 flex items-center justify-between">
      <button type="button" data-cal-nav="-1" class="flex size-9 cursor-pointer items-center justify-center rounded-full text-sand-600 transition hover:bg-sand-100" aria-label="ماه قبل">${icon('chevron-right', 'size-4')}</button>
      <div class="text-sm font-semibold text-sand-900">${MONTHS[view.jm - 1]} <span class="tabular">${toFa(view.jy)}</span></div>
      <button type="button" data-cal-nav="1" class="flex size-9 cursor-pointer items-center justify-center rounded-full text-sand-600 transition hover:bg-sand-100" aria-label="ماه بعد">${icon('chevron-left', 'size-4')}</button>
    </div>
    <div class="grid grid-cols-7 text-center text-xs font-medium text-sand-500">${DAY_LETTERS.map((d) => `<span class="py-1">${d}</span>`).join('')}</div>
    <div class="grid grid-cols-7 gap-y-0.5">${cells.join('')}</div>
    <div class="mt-2 flex items-center justify-between border-t border-sand-100 pt-2">
      <button type="button" data-cal-today class="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-plum-700 hover:bg-plum-50">امروز</button>
      <button type="button" data-cal-clear class="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-sand-600 hover:bg-sand-100">پاک کردن</button>
    </div>
  </div>`;
}

/** Wire every [data-picker-trigger] inside `scope`. */
export function bindJalaliPicker(scope, { onChange } = {}) {
  const today = startOfDay(new Date());

  const mountCalendar = (host, trigger) => {
    let selected = trigger.dataset.value ? new Date(trigger.dataset.value) : null;
    let view = selected ? toJalaali(selected) : toJalaali(today);
    const render = () => host.replaceChildren(htmlToEl(calendarHtml(view, selected, today)));
    const commit = (date) => {
      selected = date;
      trigger.dataset.value = date ? date.toISOString() : '';
      const label = trigger.querySelector('[data-picker-label]');
      label.textContent = date ? formatDateISO(date) : 'انتخاب تاریخ';
      label.classList.toggle('text-sand-400', !date);
      trigger.querySelector('[data-picker-clear]')?.remove();
      if (date) trigger.insertAdjacentHTML('beforeend', `<span data-picker-clear class="ms-auto rounded-full p-1 text-sand-400 hover:bg-sand-100 hover:text-sand-700" role="button" aria-label="پاک کردن">${icon('x', 'size-4')}</span>`);
      onChange?.(date);
    };
    render();

    on(host, 'click', '[data-cal-nav]', (e, t) => {
      view = shiftMonth(view, Number(t.dataset.calNav));
      render();
    });
    on(host, 'click', '[data-cal-day]', (e, t) => {
      commit(toGregorianDate(view.jy, view.jm, Number(t.dataset.calDay)));
      close();
    });
    on(host, 'click', '[data-cal-today]', () => {
      view = toJalaali(today);
      commit(today);
      close();
    });
    on(host, 'click', '[data-cal-clear]', () => {
      commit(null);
      close();
    });
    let close = () => {};
    return { setClose: (fn) => (close = fn) };
  };

  on(scope, 'click', '[data-picker-clear]', (e, t) => {
    e.stopImmediatePropagation();
    const trigger = t.closest('[data-picker-trigger]');
    trigger.dataset.value = '';
    const label = trigger.querySelector('[data-picker-label]');
    label.textContent = 'انتخاب تاریخ';
    label.classList.add('text-sand-400');
    t.remove();
    onChange?.(null);
  });

  on(scope, 'click', '[data-picker-trigger]', (e, t) => {
    e.preventDefault();
    if (!isDesktop()) {
      const m = openModal({ title: 'انتخاب تاریخ', size: 'xs', body: '<div data-cal-host></div>' });
      const ctl = mountCalendar(m.body.querySelector('[data-cal-host]'), t);
      ctl.setClose(() => m.close());
      return;
    }
    const wrapper = t.closest('[data-picker]');
    wrapper.querySelector('[data-picker-popover]')?.remove();
    const pop = htmlToEl(`<div data-picker-popover class="absolute inset-x-0 top-full z-30 mt-1 rounded-xl border border-sand-200 bg-white p-3 shadow-pop animate-pop">${calendarHtml(toJalaali(t.dataset.value ? new Date(t.dataset.value) : today), t.dataset.value ? new Date(t.dataset.value) : null, today)}</div>`);
    wrapper.appendChild(pop);
    const ctl = mountCalendar(pop, t);
    const onDown = (ev) => {
      if (!pop.contains(ev.target) && ev.target !== t) closePop();
    };
    const onKey = (ev) => ev.key === 'Escape' && closePop();
    const closePop = () => {
      pop.remove();
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
    ctl.setClose(closePop);
    setTimeout(() => {
      document.addEventListener('pointerdown', onDown, true);
      document.addEventListener('keydown', onKey);
    }, 0);
  });
}

function htmlToEl(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}
