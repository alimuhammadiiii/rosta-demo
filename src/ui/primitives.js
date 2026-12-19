// Design-system primitives: buttons, badges, cards, tabs, avatars, stat cards…
// All are plain functions returning HTML strings that share the tokens in theme.css.

import { icon } from './icons.js';
import { esc } from '../core/dom.js';
import { num, initials } from '../core/format.js';

/* ───────── Button ───────── */

const BTN_BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap select-none cursor-pointer transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';

const BTN_VARIANT = {
  primary: 'bg-plum-700 text-white shadow-soft hover:bg-plum-800',
  secondary: 'bg-plum-50 text-plum-700 hover:bg-plum-100',
  outline: 'border border-sand-300 bg-white text-sand-800 hover:border-sand-400 hover:bg-sand-100',
  ghost: 'text-sand-700 hover:bg-sand-100 hover:text-sand-900',
  danger: 'bg-danger-500 text-white shadow-soft hover:bg-danger-600',
  'danger-soft': 'bg-danger-50 text-danger-600 hover:bg-danger-100',
  success: 'bg-success-500 text-white shadow-soft hover:bg-success-600',
  blush: 'bg-blush-500 text-white shadow-soft hover:bg-blush-600',
};

const BTN_SIZE = {
  xs: 'h-8 px-2.5 text-xs',
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

/**
 * button({ label, iconName, iconEnd, variant, size, href, action, attrs, className })
 * `attrs` holds raw attributes such as data-id="12" aria-label="…".
 */
export function button({
  label,
  iconName,
  iconEnd,
  variant = 'primary',
  size = 'md',
  type = 'button',
  href,
  action,
  attrs = '',
  className = '',
  title,
  disabled = false,
} = {}) {
  const classes = `${BTN_BASE} ${BTN_VARIANT[variant] ?? BTN_VARIANT.primary} ${BTN_SIZE[size] ?? BTN_SIZE.md} ${className}`;
  const inner = `${iconName ? icon(iconName, 'size-[18px]') : ''}${label ? `<span>${esc(label)}</span>` : ''}${iconEnd ? icon(iconEnd, 'size-[18px]') : ''}`;
  const data = `${action ? `data-action="${action}" ` : ''}${attrs}`;
  if (href) {
    return `<a href="${href}" class="${classes}" ${data}${disabled ? ' aria-disabled="true"' : ''}${title ? ` title="${esc(title)}"` : ''}>${inner}</a>`;
  }
  return `<button type="${type}" class="${classes}" ${data}${disabled ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}>${inner}</button>`;
}

/** Round 44px (40px on desktop) icon-only button. */
export function iconButton(iconName, { action, attrs = '', label, variant = 'ghost', className = '', size = 'md', type = 'button' } = {}) {
  const tones = {
    ghost: 'text-sand-600 hover:bg-sand-100 hover:text-sand-700',
    plum: 'bg-plum-50 text-plum-700 hover:bg-plum-100',
    danger: 'text-danger-600 hover:bg-danger-50',
    solid: 'bg-plum-700 text-white hover:bg-plum-800 shadow-soft',
    outline: 'border border-sand-300 bg-white text-sand-700 hover:bg-sand-100',
  };
  const dim = size === 'sm' ? 'size-9' : 'size-11 md:size-10';
  return `<button type="${type}" class="inline-flex ${dim} shrink-0 items-center justify-center rounded-full transition cursor-pointer active:scale-95 disabled:pointer-events-none disabled:opacity-40 ${tones[variant] ?? tones.ghost} ${className}" ${action ? `data-action="${action}" ` : ''}${attrs} aria-label="${esc(label ?? iconName)}" title="${esc(label ?? '')}">${icon(iconName, size === 'sm' ? 'size-4' : 'size-5')}</button>`;
}

/* ───────── Badge ───────── */

const BADGE_TONE = {
  neutral: 'bg-sand-100 text-sand-700',
  plum: 'bg-plum-50 text-plum-700',
  blush: 'bg-blush-50 text-blush-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-600',
  info: 'bg-info-50 text-info-700',
};

const DOT_TONE = {
  neutral: 'bg-sand-400',
  plum: 'bg-plum-500',
  blush: 'bg-blush-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
  info: 'bg-info-500',
};

/** badge('کم‌موجودی', 'warning', { dot: true, iconName: 'box' }) */
export function badge(text, tone = 'neutral', { dot = false, iconName, className = '', dotClass } = {}) {
  return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-5 whitespace-nowrap ${BADGE_TONE[tone] ?? BADGE_TONE.neutral} ${className}">${dot ? `<span class="size-1.5 rounded-full ${dotClass ?? DOT_TONE[tone] ?? DOT_TONE.neutral}"></span>` : ''}${iconName ? icon(iconName, 'size-3.5') : ''}${esc(text)}</span>`;
}

/* ───────── Card ───────── */

export function card({ title, subtitle, iconName, action, body, className = '', bodyClassName = 'p-4', flush = false, id } = {}) {
  const header =
    title || action
      ? `<header class="flex items-center justify-between gap-3 border-b border-sand-200 px-4 py-3">
          <div class="flex min-w-0 items-center gap-2">
            ${iconName ? `<span class="text-plum-600">${icon(iconName, 'size-[18px]')}</span>` : ''}
            <div class="min-w-0">
              <h2 class="truncate text-sm font-semibold text-sand-900">${esc(title ?? '')}</h2>
              ${subtitle ? `<p class="truncate text-xs text-sand-500">${esc(subtitle)}</p>` : ''}
            </div>
          </div>
          ${action ? `<div class="shrink-0">${action}</div>` : ''}
        </header>`
      : '';
  return `<section ${id ? `id="${id}"` : ''} class="overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card ${className}">${header}<div class="${flush ? '' : bodyClassName}">${body ?? ''}</div></section>`;
}

/* ───────── Page header ───────── */

export function pageHeader({ title, subtitle, actions, back, meta }) {
  return `<div class="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 md:mb-6">
    <div class="flex min-w-0 items-start gap-3">
      ${back ? `<a href="${back}" class="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sand-700 hover:bg-sand-100" aria-label="بازگشت">${icon('arrow-right', 'size-5')}</a>` : ''}
      <div class="min-w-0">
        <h1 class="text-xl leading-8 font-bold text-sand-900 md:text-2xl md:leading-9">${title}</h1>
        ${subtitle ? `<p class="mt-0.5 text-sm text-sand-500">${subtitle}</p>` : ''}
        ${meta ? `<div class="mt-2 flex flex-wrap items-center gap-2">${meta}</div>` : ''}
      </div>
    </div>
    ${actions ? `<div class="flex flex-wrap items-center gap-2">${actions}</div>` : ''}
  </div>`;
}

/* ───────── Avatar ───────── */

const AVATAR_TONES = ['bg-plum-100 text-plum-700', 'bg-blush-100 text-blush-700', 'bg-success-50 text-success-700', 'bg-info-50 text-info-700', 'bg-warning-50 text-warning-700', 'bg-sand-100 text-sand-700'];

export function avatar(name, { size = 'md', className = '' } = {}) {
  const tones = AVATAR_TONES;
  let h = 0;
  for (const ch of String(name ?? '')) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const dim = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-12 text-base', xl: 'size-16 text-xl' }[size] ?? 'size-10 text-sm';
  return `<span class="inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${dim} ${tones[h % tones.length]} ${className}" aria-hidden="true">${esc(initials(name))}</span>`;
}

/* ───────── Segmented control ───────── */

export function segmented({ name, options, value, attrs = '', className = '' }) {
  return `<div role="group" aria-label="${esc(name)}" class="inline-flex rounded-lg bg-sand-100 p-1 ${className}" ${attrs}>
    ${options
      .map(
        (o) => `<button type="button" data-action="segment" data-value="${esc(o.value)}" aria-pressed="${o.value === value}" class="inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap transition cursor-pointer ${o.value === value ? 'bg-white text-sand-900 shadow-soft' : 'text-sand-600 hover:text-sand-900'}">${o.iconName ? icon(o.iconName, 'size-4') : ''}${esc(o.label)}</button>`
      )
      .join('')}
  </div>`;
}

/* ───────── Tabs (underline) ───────── */

export function tabs({ items, value, attrs = '' }) {
  return `<div role="tablist" class="no-scrollbar flex gap-1 overflow-x-auto border-b border-sand-200" ${attrs}>
    ${items
      .map(
        (it) => `<button type="button" role="tab" data-action="tab" data-value="${esc(it.value)}" aria-selected="${it.value === value}" class="relative shrink-0 cursor-pointer rounded-t-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition ${it.value === value ? 'text-plum-700 after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-plum-700' : 'text-sand-500 hover:text-sand-900'}">${esc(it.label)}${it.count != null ? ` <span class="ms-1 text-xs ${it.value === value ? 'text-plum-500' : 'text-sand-400'}">${num(it.count)}</span>` : ''}</button>`
      )
      .join('')}
  </div>`;
}

/* ───────── Progress ───────── */

export function progressBar(value, { tone = 'plum', className = '', size = 'md' } = {}) {
  const width = Math.max(0, Math.min(100, Number(value) || 0));
  const fill = { plum: 'bg-plum-500', success: 'bg-success-500', warning: 'bg-warning-500', danger: 'bg-danger-500', blush: 'bg-blush-400', info: 'bg-info-500' }[tone] ?? 'bg-plum-500';
  return `<div class="w-full overflow-hidden rounded-full bg-sand-100 ${size === 'sm' ? 'h-1' : 'h-1.5'} ${className}" role="progressbar" aria-valuenow="${Math.round(width)}" aria-valuemin="0" aria-valuemax="100"><div class="h-full rounded-full ${fill} transition-[width] duration-500" style="width:${width}%"></div></div>`;
}

/* ───────── Empty / loading states ───────── */

export function emptyState({ iconName = 'inbox', title, text, action, className = '' }) {
  return `<div class="flex flex-col items-center justify-center px-6 py-12 text-center ${className}">
    <span class="flex size-14 items-center justify-center rounded-2xl bg-plum-50 text-plum-500">${icon(iconName, 'size-7')}</span>
    <h3 class="mt-4 text-base font-semibold text-sand-900">${title}</h3>
    ${text ? `<p class="mt-1 max-w-sm text-sm leading-6 text-sand-500">${text}</p>` : ''}
    ${action ? `<div class="mt-5">${action}</div>` : ''}
  </div>`;
}

export const skeleton = (className = 'h-4 w-full') => `<div class="animate-pulse rounded-lg bg-sand-200 ${className}"></div>`;

export const spinner = (className = 'size-5') =>
  `<svg class="animate-spin ${className}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-opacity="0.2" stroke-width="4"/><path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;

/* ───────── Stat card ───────── */

const TONE_SOFT = {
  plum: 'bg-plum-50 text-plum-600',
  blush: 'bg-blush-50 text-blush-600',
  success: 'bg-success-50 text-success-600',
  warning: 'bg-warning-50 text-warning-600',
  danger: 'bg-danger-50 text-danger-600',
  info: 'bg-info-50 text-info-600',
  neutral: 'bg-sand-100 text-sand-600',
};

export function statCard({ label, value, sub, iconName, tone = 'plum', href, delta, className = '' }) {
  const tag = href ? 'a' : 'div';
  const deltaHtml = delta
    ? `<span class="inline-flex items-center gap-1 font-medium text-success-600 [&_.text-danger-600]:text-danger-600">${delta}</span>`
    : '';
  // Money values ending in "تومان" are split so the number stays on one line on phones.
  let shown = String(value ?? '');
  let subline = sub;
  if (shown.endsWith(' تومان')) {
    shown = shown.slice(0, -6);
    subline = ['تومان', sub].filter(Boolean).join(' · ');
  }
  return `<${tag} ${href ? `href="${href}"` : ''} class="group flex h-full min-w-0 flex-col gap-3 rounded-xl border border-sand-200 bg-white p-4 shadow-soft transition ${href ? 'hover:border-plum-200 hover:shadow-card' : ''} ${className}">
    <div class="flex min-w-0 items-center gap-2.5">
      <span class="flex size-9 shrink-0 items-center justify-center rounded-xl ${TONE_SOFT[tone] ?? TONE_SOFT.plum}">${icon(iconName, 'size-5')}</span>
      <span class="min-w-0 truncate text-xs font-medium text-sand-500">${esc(label)}</span>
    </div>
    <div class="min-w-0">
      <div class="truncate text-xl leading-8 font-bold tabular text-sand-900">${shown}</div>
      <div class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-5 text-sand-500">${deltaHtml}${subline ? `<span class="truncate">${subline}</span>` : ''}</div>
    </div>
  </${tag}>`;
}

/* ───────── KPI strip ───────── */

/** Horizontally scrollable KPI row on phones (one line), responsive grid from md up. */
export function kpiStrip(cards, className = '') {
  return `<div class="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:pb-0 lg:grid-cols-4 ${className}">${cards
    .map((c) => `<div class="w-44 shrink-0 snap-start md:w-auto">${c}</div>`)
    .join('')}</div>`;
}

/* ───────── Small pieces ───────── */

export function iconTile(iconName, tone = 'plum', size = 'md') {
  const dim = { sm: 'size-9 rounded-lg', md: 'size-11 rounded-xl', lg: 'size-14 rounded-2xl' }[size] ?? 'size-11 rounded-xl';
  const ic = { sm: 'size-[18px]', md: 'size-[22px]', lg: 'size-7' }[size] ?? 'size-[22px]';
  return `<span class="inline-flex shrink-0 items-center justify-center ${dim} ${TONE_SOFT[tone] ?? TONE_SOFT.plum}">${icon(iconName, ic)}</span>`;
}

export function keyValue(label, value, { className = '' } = {}) {
  return `<div class="flex items-start justify-between gap-3 py-2 text-sm ${className}"><dt class="shrink-0 text-sand-500">${label}</dt><dd class="min-w-0 text-end font-medium text-sand-900">${value}</dd></div>`;
}

export function notice(text, { tone = 'info', iconName, className = '' } = {}) {
  const tones = {
    info: 'bg-info-50 text-info-700',
    warning: 'bg-warning-50 text-warning-700',
    danger: 'bg-danger-50 text-danger-600',
    success: 'bg-success-50 text-success-700',
    neutral: 'bg-sand-100 text-sand-700',
    plum: 'bg-plum-50 text-plum-700',
  };
  return `<div class="flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm leading-6 ${tones[tone] ?? tones.info} ${className}">${icon(iconName ?? (tone === 'danger' ? 'alert-circle' : tone === 'warning' ? 'alert-triangle' : 'info'), 'size-[18px] mt-1')}<div class="min-w-0 flex-1">${text}</div></div>`;
}

/** Delta chip: ↑ ۱۲٪ نسبت به دیروز */
export function deltaChip(current, previous, { suffix = '' } = {}) {
  if (!previous) return '';
  const pct = ((current - previous) / previous) * 100;
  const up = pct >= 0;
  return `${icon(up ? 'chart-up' : 'chart-down', 'size-3.5')} ${num(Math.abs(pct))}٪${suffix}`;
}
