// Overlays: modal / bottom sheet, drawer, confirm dialog, menus, popovers and toasts.
// On phones (<768px) dialogs become bottom sheets with large touch targets.

import { el, on, esc } from '../core/dom.js';
import { icon } from './icons.js';
import { button, iconButton, iconTile } from './primitives.js';

const SIZES = {
  xs: 'sm:max-w-sm',
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
  full: 'sm:max-w-6xl',
};

export const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;

let locks = 0;
function lockScroll(lock) {
  locks = Math.max(0, locks + (lock ? 1 : -1));
  document.documentElement.style.overflow = locks > 0 ? 'hidden' : '';
}

function overlaysRoot() {
  return document.getElementById('overlays');
}

/**
 * Opens a dialog layer. variant: 'sheet' (bottom sheet on mobile → centered on desktop)
 * or 'drawer' (full screen on mobile → side panel from the start edge on desktop).
 */
export function openLayer({
  variant = 'sheet',
  title,
  titleHtml,
  body,
  footer,
  size = 'md',
  onClose,
  className = '',
  hideHeader = false,
  closeButton = true,
} = {}) {
  const root = overlaysRoot();
  const previousFocus = document.activeElement;
  const headingId = `layer-${Math.random().toString(36).slice(2, 8)}`;

  const shell =
    variant === 'drawer'
      ? 'fixed inset-0 z-50 flex justify-start'
      : 'fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4';
  const panel =
    variant === 'drawer'
      ? 'relative flex h-full w-full flex-col bg-white shadow-pop animate-slide-in-start sm:animate-pop sm:max-w-md sm:rounded-none'
      : `relative flex max-h-[92dvh] w-full flex-col bg-white shadow-pop animate-sheet-up sm:max-h-[90vh] sm:animate-pop sm:rounded-2xl ${SIZES[size] ?? SIZES.md}`;

  const wrap = el(`<div class="${shell}" data-layer>
    <div class="absolute inset-0 bg-sand-900/45 backdrop-blur-[2px] animate-fade-in" data-layer-backdrop></div>
    <div role="dialog" aria-modal="true" aria-labelledby="${headingId}" class="${panel} ${className}" data-layer-panel>
      ${variant === 'sheet' ? '<div class="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-sand-200 sm:hidden"></div>' : ''}
      ${
        hideHeader
          ? ''
          : `<header class="flex shrink-0 items-start justify-between gap-3 border-b border-sand-200 px-4 py-3 sm:py-4">
              <div class="min-w-0 pt-1"><h2 id="${headingId}" class="text-base font-semibold text-sand-900">${titleHtml ?? esc(title ?? '')}</h2></div>
              ${closeButton ? iconButton('x', { action: 'layer-close', label: 'بستن', className: '-me-2 -mt-0.5' }) : ''}
            </header>`
      }
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4" data-layer-body></div>
      <footer class="hidden shrink-0 flex-wrap items-center justify-end gap-2 border-t border-sand-200 px-4 py-3 safe-bottom sm:py-4" data-layer-footer></footer>
    </div>
  </div>`);

  const bodyEl = wrap.querySelector('[data-layer-body]');
  const footerEl = wrap.querySelector('[data-layer-footer]');
  const panelEl = wrap.querySelector('[data-layer-panel]');
  if (body instanceof Node) bodyEl.appendChild(body);
  else bodyEl.innerHTML = body ?? '';
  if (footer) {
    footerEl.innerHTML = footer;
    footerEl.classList.remove('hidden');
    footerEl.classList.add('flex');
  }

  let closed = false;
  const onKey = (e) => {
    if (e.key === 'Escape' && wrap === root.lastElementChild) close();
    if (e.key === 'Tab') {
      const focusables = Array.from(panelEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')).filter((n) => n.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    lockScroll(false);
    wrap.style.transition = 'opacity .16s ease-out';
    wrap.style.opacity = '0';
    setTimeout(() => wrap.remove(), 170);
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    onClose?.();
  };

  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-layer-backdrop]') || e.target.closest('[data-action="layer-close"]')) close();
  });
  document.addEventListener('keydown', onKey);
  root.appendChild(wrap);
  lockScroll(true);

  // Focus: explicit [data-autofocus] always; otherwise the first field on desktop only.
  requestAnimationFrame(() => {
    const explicit = panelEl.querySelector('[data-autofocus]');
    const firstField = panelEl.querySelector('input:not([type=checkbox]):not([type=radio]), select, textarea');
    if (explicit) explicit.focus({ preventScroll: true });
    else if (firstField && isDesktop()) firstField.focus({ preventScroll: true });
    else panelEl.scrollIntoView({ block: 'start' });
  });

  return { wrap, panel: panelEl, body: bodyEl, footer: footerEl, close };
}

export const openModal = (opts) => openLayer({ variant: 'sheet', ...opts });
export const openDrawer = (opts) => openLayer({ variant: 'drawer', ...opts });

/** Promise-based confirmation dialog. */
export function confirmDialog({ title, text, confirmLabel = 'تأیید می‌کنم', cancelLabel = 'انصراف', tone = 'danger', iconName } = {}) {
  return new Promise((resolve) => {
    let result = false;
    const ic = iconName ?? (tone === 'danger' ? 'alert-triangle' : 'info');
    const m = openModal({
      title,
      size: 'xs',
      onClose: () => resolve(result),
      body: `<div class="flex gap-3"><span class="mt-0.5">${iconTile(ic, tone, 'lg')}</span><p class="text-sm leading-7 text-sand-700">${text}</p></div>`,
      footer: `${button({ label: cancelLabel, variant: 'outline', action: 'confirm-cancel' })}${button({ label: confirmLabel, variant: tone === 'danger' ? 'danger' : 'primary', action: 'confirm-ok', attrs: 'data-autofocus' })}`,
    });
    on(m.wrap, 'click', '[data-action="confirm-cancel"]', () => m.close());
    on(m.wrap, 'click', '[data-action="confirm-ok"]', () => {
      result = true;
      m.close();
    });
  });
}

/* ───────── Toasts ───────── */

const TOAST_TONE = {
  success: { icon: 'circle-check', color: 'text-[#86e7b8]' },
  error: { icon: 'circle-x', color: 'text-[#ff9aa8]' },
  warning: { icon: 'alert-triangle', color: 'text-[#fbd67a]' },
  info: { icon: 'info', color: 'text-[#a9ccf3]' },
};

export function toast(message, type = 'success', { duration = 3200 } = {}) {
  let host = document.getElementById('toasts');
  if (!host) {
    host = el('<div id="toasts" class="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite"></div>');
    document.body.appendChild(host);
  }
  const t = TOAST_TONE[type] ?? TOAST_TONE.info;
  const item = el(`<div class="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-sand-900 px-4 py-3 text-sm text-white shadow-pop animate-rise">
    <span class="${t.color}">${icon(t.icon, 'size-5')}</span><div class="min-w-0 flex-1 leading-6">${message}</div></div>`);
  host.appendChild(item);
  setTimeout(() => {
    item.style.transition = 'opacity .25s, transform .25s';
    item.style.opacity = '0';
    item.style.transform = 'translateY(8px)';
    setTimeout(() => item.remove(), 260);
  }, duration);
  return item;
}

/* ───────── Menus (row actions, header menus) ───────── */

/**
 * items: [{ label, iconName, href, action, attrs, tone: 'danger'|'default', onClick }]
 * Desktop: anchored popover. Mobile: bottom sheet list.
 */
export function openMenu(anchor, items, { title, align = 'start' } = {}) {
  const row = (it, i) =>
    (it.href
      ? `<a href="${it.href}" class="${MENU_ITEM}" data-menu-item="${i}" ${it.attrs ?? ''}>`
      : `<button type="button" class="${MENU_ITEM}" data-menu-item="${i}" ${it.action ? `data-action="${it.action}"` : ''} ${it.attrs ?? ''}>`) +
    `${it.iconName ? icon(it.iconName, 'size-[18px]') : ''}${esc(it.label)}</${it.href ? 'a' : 'button'}>`;

  const attach = (host) =>
    host.querySelectorAll('[data-menu-item]').forEach((el) => {
      const it = items[Number(el.dataset.menuItem)];
      if (it?.onClick) el.addEventListener('click', (e) => it.onClick(e, el));
      if (it.tone === 'danger') {
        el.classList.add('text-danger-600');
        el.classList.remove('text-sand-800');
      }
    });

  if (!isDesktop()) {
    const m = openModal({
      title,
      size: 'xs',
      className: 'sm:hidden',
      body: `<nav class="flex flex-col gap-1">${items.map(row).join('')}</nav>`,
    });
    attach(m.body);
    m.wrap.addEventListener('click', (e) => {
      const item = e.target.closest('[data-menu-item]');
      if (item && (item.tagName === 'A' || !item.hasAttribute('data-action'))) setTimeout(() => m.close(), 0);
    });
    return m;
  }

  const root = overlaysRoot();
  const panel = el(`<div class="fixed z-[60] w-56 rounded-xl border border-sand-200 bg-white p-1.5 shadow-pop animate-pop" role="menu" data-menu>${items.map(row).join('')}</div>`);
  root.appendChild(panel);
  attach(panel);
  const rect = anchor.getBoundingClientRect();
  const pw = panel.offsetWidth;
  const ph = panel.offsetHeight;
  let top = rect.bottom + 6;
  if (top + ph > window.innerHeight - 8) top = Math.max(8, rect.top - ph - 6);
  let left = align === 'start' ? rect.right - pw : rect.left;
  left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
  panel.style.top = `${top}px`;
  panel.style.left = `${left}px`;

  const close = () => {
    panel.remove();
    document.removeEventListener('pointerdown', onDown, true);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', close);
    window.removeEventListener('scroll', close, true);
  };
  const onDown = (e) => {
    if (!panel.contains(e.target) && !anchor.contains(e.target)) close();
  };
  const onKey = (e) => e.key === 'Escape' && close();
  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', close);
  window.addEventListener('scroll', close, true);
  panel.addEventListener('click', (e) => {
    const item = e.target.closest('[data-action], a[href]');
    if (item) setTimeout(close, 0);
  });
  return { panel, close };
}

const MENU_ITEM =
  'flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-start text-sm text-sand-800 transition hover:bg-sand-100';

/* ───────── Popover (notifications, quick actions) ───────── */

export function openPopover(anchor, { html, width = 320, align = 'start', onClose, className = '', title = '' } = {}) {
  if (!isDesktop()) return openModal({ title, size: 'xs', body: html, onClose, className });
  const root = overlaysRoot();
  const panel = el(`<div class="fixed z-[60] overflow-hidden rounded-xl border border-sand-200 bg-white shadow-pop animate-pop" data-popover>${html}</div>`);
  panel.style.width = `${width}px`;
  root.appendChild(panel);
  const rect = anchor.getBoundingClientRect();
  const pw = panel.offsetWidth;
  const ph = panel.offsetHeight;
  let top = rect.bottom + 8;
  let maxHeight = window.innerHeight - top - 12;
  if (maxHeight < 220) {
    top = Math.max(12, rect.top - Math.min(ph, 480) - 8);
    maxHeight = rect.top - top - 8;
  }
  let left = align === 'start' ? rect.right - pw : rect.left;
  left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
  panel.style.top = `${top}px`;
  panel.style.left = `${left}px`;
  panel.style.maxHeight = `${Math.max(200, maxHeight)}px`;
  panel.style.overflowY = 'auto';

  const close = () => {
    panel.remove();
    document.removeEventListener('pointerdown', onDown, true);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', close);
    window.removeEventListener('scroll', close, true);
    onClose?.();
  };
  const onDown = (e) => {
    if (!panel.contains(e.target) && !anchor.contains(e.target)) close();
  };
  const onKey = (e) => e.key === 'Escape' && close();
  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', close);
  window.addEventListener('scroll', close, true);
  panel.addEventListener('click', (e) => {
    if (e.target.closest('a[href]') || e.target.closest('[data-popover-close]')) setTimeout(close, 0);
  });
  return { panel, close };
}

export { button };
