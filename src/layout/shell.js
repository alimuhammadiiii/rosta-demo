// Application shell: desktop sidebar, tablet rail, sticky header, mobile bottom navigation.

import { icon } from '../ui/icons.js';
import { esc, qs, bindActions } from '../core/dom.js';
import { iconButton, avatar, iconTile } from '../ui/primitives.js';
import { formatDate } from '../core/jalali.js';
import { alerts, recentActivity } from '../core/domain.js';
import { toFa } from '../core/format.js';
import { openMenu, openModal, openPopover, openLayer, confirmDialog, toast } from '../ui/overlay.js';
import { mountQuickSearch } from './quick-search.js';
import { navigate } from '../core/router.js';
import { placeholderImage } from '../ui/product.js';

export const NAV = [
  { path: '/', label: 'داشبورد', iconName: 'dashboard', group: 'main' },
  { path: '/products', label: 'محصولات', iconName: 'package', group: 'main' },
  { path: '/inventory', label: 'مدیریت انبار', iconName: 'archive', group: 'main' },
  { path: '/sales', label: 'فروش', iconName: 'receipt', group: 'main' },
  { path: '/purchases', label: 'خرید و تأمین‌کنندگان', iconName: 'truck', group: 'main' },
  { path: '/customers', label: 'مشتریان', iconName: 'users', group: 'main' },
  { path: '/sms', label: 'پنل پیامکی', iconName: 'sms', group: 'tools' },
  { path: '/reports', label: 'گزارش‌ها', iconName: 'chart', group: 'tools' },
  { path: '/settings', label: 'تنظیمات', iconName: 'settings', group: 'tools' },
];

export const isActive = (navPath, path) =>
  navPath === '/' ? path === '/' || path.startsWith('/styleguide') : path === navPath || path.startsWith(`${navPath}/`);

export const navTitle = (path) => NAV.find((n) => isActive(n.path, path))?.label ?? 'رستا';

/** Brand mark: ring + blush dot. variant 'dark' is for the plum sidebar. */
export function logoMark(cls = 'size-9', variant = 'dark') {
  const [bg, ring, dot] = variant === 'dark' ? ['#e37c93', '#3e1836', '#ffffff'] : ['#6d2c56', '#ffffff', '#e37c93'];
  return `<svg class="${cls} shrink-0" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="${bg}"/><circle cx="31" cy="35" r="12.5" fill="none" stroke="${ring}" stroke-width="5"/><circle cx="45" cy="19" r="6.5" fill="${dot}"/></svg>`;
}

/* ───────── Sidebar (desktop) ───────── */

function navItem(n, active) {
  return `<a href="#${n.path}" data-nav="${n.path}" aria-current="${active ? 'page' : 'false'}" class="group relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${active ? 'bg-white/12 text-white' : 'text-plum-100/75 hover:bg-white/[0.07] hover:text-white'}">
    <span data-indicator class="absolute inset-y-2 start-0 w-1 rounded-full bg-blush-400 ${active ? '' : 'hidden'}"></span>
    <span data-nav-icon class="${active ? 'text-blush-200' : ''}">${icon(n.iconName, 'size-5')}</span>
    <span class="truncate">${n.label}</span>
  </a>`;
}

const navGroups = (activePath) =>
  [
    ['مدیریت فروشگاه', NAV.filter((n) => n.group === 'main')],
    ['ابزارها', NAV.filter((n) => n.group === 'tools')],
  ]
    .map(
      ([title, items]) =>
        `<div class="mb-4"><div class="mb-1 px-3 text-xs font-semibold tracking-wide text-plum-200/60">${title}</div><div class="space-y-0.5">${items.map((n) => navItem(n, isActive(n.path, activePath))).join('')}</div></div>`
    )
    .join('');

function sidebarDesktop(store) {
  const s = store.get();
  return `<aside class="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col bg-plum-900 lg:flex" aria-label="منوی اصلی">
    <div class="flex h-16 shrink-0 items-center gap-3 px-5">
      ${logoMark('size-9')}
      <div class="leading-tight"><div class="text-lg font-bold text-white">رستا</div><div class="text-xs text-plum-200/80">مدیریت فروشگاه</div></div>
      <span class="ms-auto rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-plum-100">نسخه نمایشی</span>
    </div>
    <div class="px-4 pb-2">
      <a href="#/settings" class="flex items-center gap-3 rounded-xl bg-white/[0.07] p-3 transition hover:bg-white/[0.11]">
        <span class="rounded-full ring-2 ring-white/10">${avatar(s.store.name, { size: 'sm' })}</span>
        <span class="min-w-0 flex-1"><span class="block truncate text-sm font-semibold text-white" data-store-name>${esc(s.store.name)}</span><span class="block truncate text-xs text-plum-200/80">مدیر: ${esc(s.store.owner)}</span></span>
        ${icon('chevron-left', 'size-4 text-plum-200/50')}
      </a>
    </div>
    <nav class="flex-1 overflow-y-auto px-3 py-3" data-nav-desktop>${navGroups('/')}</nav>
    <div class="shrink-0 border-t border-white/10 p-4">
      <div class="rounded-xl bg-white/[0.07] p-3 text-xs leading-6 text-plum-100/80">این محیط نسخه نمایشی است؛ همه داده‌ها ساختگی‌اند و فقط در همین مرورگر ذخیره می‌شوند.</div>
      <button type="button" data-action="reset-demo" class="mt-3 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white/10 text-sm font-medium text-white transition hover:bg-white/[0.17]">${icon('rotate', 'size-4')}بازگردانی داده‌های نمایشی</button>
    </div>
  </aside>`;
}

/* ───────── Rail (tablet) ───────── */

const railItems = (activePath) =>
  NAV.map(
    (n) =>
      `<a href="#${n.path}" data-nav="${n.path}" title="${n.label}" aria-label="${n.label}" aria-current="${isActive(n.path, activePath) ? 'page' : 'false'}" class="flex size-12 items-center justify-center rounded-xl transition ${isActive(n.path, activePath) ? 'bg-white/12 text-blush-200' : 'text-plum-100/65 hover:bg-white/[0.07] hover:text-white'}">${icon(n.iconName, 'size-[22px]')}</a>`
  ).join('');

const sidebarRail = () =>
  `<aside class="fixed inset-y-0 start-0 z-40 hidden w-[76px] flex-col items-center bg-plum-900 py-3 md:flex lg:hidden" aria-label="منوی اصلی">${logoMark('size-10')}<nav class="mt-4 flex flex-1 flex-col items-center gap-1 overflow-y-auto" data-nav-rail>${railItems('/')}</nav></aside>`;

/* ───────── Header ───────── */

function headerHtml(store) {
  const s = store.get();
  return `<header class="sticky top-0 z-30 border-b border-sand-200 bg-white/85 backdrop-blur-md">
    <div class="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 md:h-16 md:px-6">
      <a href="#/" class="flex min-w-0 items-center gap-2 md:hidden">${logoMark('size-8', 'light')}<span class="truncate text-sm font-bold text-sand-900" data-store-name>${esc(s.store.name)}</span></a>
      <h1 class="hidden min-w-0 truncate text-base font-bold text-sand-900 md:block md:text-lg" data-page-title>داشبورد</h1>
      <span class="hidden xl:inline-flex h-8 items-center gap-1.5 rounded-full bg-sand-100 px-3 text-xs font-medium text-sand-600">${icon('calendar', 'size-3.5')}${formatDate(new Date(), { weekday: true })}</span>
      <div class="flex-1"></div>
      <div class="hidden w-full max-w-64 md:block lg:max-w-sm xl:max-w-md" id="quick-search-desktop"></div>
      <div class="flex items-center gap-1 md:gap-2">
        ${iconButton('search', { action: 'open-search', label: 'جست‌وجو', className: 'md:hidden' })}
        <a href="./shop/index.html" title="فروشگاه آنلاین آوینا" aria-label="فروشگاه آنلاین آوینا" class="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-plum-200 bg-plum-50 px-2.5 text-xs font-semibold text-plum-800 transition hover:bg-plum-100 sm:px-3">
          ${icon('bag', 'size-4')}<span class="hidden sm:inline">فروشگاه آنلاین</span>
        </a>
        <span class="relative">
          ${iconButton('bell', { action: 'open-notifications', label: 'اعلان‌ها' })}
          <span data-bell-dot class="pointer-events-none absolute top-1.5 end-1.5 hidden size-2.5 rounded-full bg-blush-500 ring-2 ring-white"></span>
        </span>
        <button type="button" data-action="open-profile" class="hidden h-10 cursor-pointer items-center gap-2 rounded-full py-1 ps-1 pe-2 transition hover:bg-sand-100 md:flex" aria-label="حساب کاربری">
          ${avatar(s.store.owner, { size: 'sm' })}
          <span class="hidden text-sm font-medium text-sand-800 lg:block">${esc(s.store.owner)}</span>
          ${icon('chevron-down', 'size-4 text-sand-400')}
        </button>
      </div>
    </div>
  </header>`;
}

/* ───────── Bottom navigation (mobile) ───────── */

const bottomItem = (n, active) =>
  `<a href="#${n.path}" data-nav="${n.path}" aria-current="${active ? 'page' : 'false'}" class="flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${active ? 'text-plum-700' : 'text-sand-500'}">
    <span class="flex h-7 w-14 items-center justify-center rounded-full transition ${active ? 'bg-plum-50' : ''}">${icon(n.iconName, 'size-[22px]')}</span>${n.label}
  </a>`;

const bottomNavHtml = () =>
  `<nav class="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 backdrop-blur-md md:hidden" aria-label="ناوبری اصلی" style="padding-bottom: env(safe-area-inset-bottom)">
    <div class="grid h-16 grid-cols-5" data-nav-bottom>
      ${bottomItem(NAV[0], true)}
      ${bottomItem(NAV[1], false)}
      <a href="#/sales" data-nav="/sales" aria-current="false" class="relative flex flex-col items-center justify-end pb-1.5 text-[11px] font-medium text-sand-700">
        <span data-sale-fab class="absolute -top-4 flex size-13 items-center justify-center rounded-full bg-plum-700 text-white shadow-pop ring-4 ring-white">${icon('plus', 'size-6')}</span>ثبت فروش
      </a>
      ${bottomItem({ ...NAV[2], label: 'انبار' }, false)}
      <button type="button" data-action="open-more" class="flex cursor-pointer flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-sand-500">
        <span class="flex h-7 w-14 items-center justify-center rounded-full">${icon('menu', 'size-[22px]')}</span>بیشتر
      </button>
    </div>
  </nav>`;

/* ───────── Popovers & sheets ───────── */

function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'اکنون';
  if (mins < 60) return `${toFa(mins)} دقیقه پیش`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${toFa(hours)} ساعت پیش`;
  return `${toFa(Math.round(hours / 24))} روز پیش`;
}

const ACTIVITY_DOT = { success: 'bg-success-500', info: 'bg-info-500', warning: 'bg-warning-500', blush: 'bg-blush-400' };

function showNotifications(store, anchor) {
  const state = store.get();
  const list = alerts(state);
  const activity = recentActivity(state, 3);
  const html = `
    <div class="divide-y divide-sand-200">
      ${
        list.length
          ? list
              .map(
                (a) => `<a href="${a.href}" class="flex items-start gap-3 px-4 py-3 transition hover:bg-sand-50">
                  ${iconTile(a.iconName, a.tone, 'sm')}
                  <span class="min-w-0 flex-1 pt-1"><span class="block text-sm font-medium text-sand-900">${a.text}</span><span class="block text-xs text-sand-500">نیاز به بررسی دارد</span></span>
                  ${icon('chevron-left', 'size-4 mt-2 text-sand-400')}
                </a>`
              )
              .join('')
          : '<div class="px-4 py-8 text-center text-sm text-sand-500">هشدار جدیدی وجود ندارد</div>'
      }
    </div>
    <div class="border-t border-sand-200 bg-sand-50 px-4 pt-2 pb-1 text-xs font-semibold text-sand-500">فعالیت‌های اخیر</div>
    <div class="divide-y divide-sand-100">
      ${activity
        .map(
          (a) => `<a href="${a.href}" class="flex items-center gap-3 px-4 py-2.5 text-sm transition hover:bg-sand-50">
            <span class="size-2 shrink-0 rounded-full ${ACTIVITY_DOT[a.tone] ?? 'bg-sand-400'}"></span>
            <span class="min-w-0 flex-1 truncate text-sand-800">${a.text}</span>
            <span class="shrink-0 text-xs text-sand-500">${timeAgo(a.date)}</span>
          </a>`
        )
        .join('')}
    </div>`;
  openPopover(anchor, {
    html,
    title: 'اعلان‌ها',
    width: 360,
    align: 'start',
    onClose: () => store.update('ui', (ui) => ({ ...ui, notificationsReadAt: new Date().toISOString() })),
  });
}

function showProfile(anchor) {
  openMenu(
    anchor,
    [
      { label: 'تنظیمات فروشگاه', iconName: 'settings', href: '#/settings' },
      { label: 'راهنمای دمو', iconName: 'info', action: 'open-guide' },
      { label: 'بازگردانی داده‌های نمایشی', iconName: 'rotate', action: 'reset-demo' },
    ],
    { align: 'start' }
  );
}

function showGuide() {
  const rows = [
    ['package', 'محصولات', 'افزودن، ویرایش و حذف محصول، تعریف قیمت، موجودی، تنوع و تاریخ انقضا'],
    ['receipt', 'ثبت فروش', 'با ثبت هر فروش، موجودی محصول به‌صورت خودکار کم می‌شود'],
    ['truck', 'خرید', 'ثبت سفارش و دریافت کالا، موجودی را افزایش می‌دهد'],
    ['sms', 'پنل پیامکی', 'ارسال کاملاً شبیه‌سازی می‌شود و هیچ پیامکی واقعاً ارسال نمی‌شود'],
    ['rotate', 'داده‌ها', 'تغییرات فقط در همین مرورگر ذخیره می‌شود و از تنظیمات قابل بازگردانی است'],
  ];
  openModal({
    title: 'راهنمای نسخه نمایشی',
    size: 'sm',
    body: `<div class="space-y-4 text-sm leading-7 text-sand-700">
      <p>این محیط، نسخه نمایشی <strong>رستا</strong> است؛ نرم‌افزار مدیریت فروشگاه‌های لوازم آرایشی، بهداشتی و زیبایی. همه اطلاعات ساختگی است و می‌توانید بدون نگرانی همه بخش‌ها را امتحان کنید.</p>
      <ul class="space-y-3">
        ${rows.map(([ic, t, d]) => `<li class="flex gap-3">${iconTile(ic, 'plum', 'sm')}<div class="min-w-0"><div class="font-semibold text-sand-900">${t}</div><div class="text-sand-600">${d}</div></div></li>`).join('')}
      </ul>
    </div>`,
    footer: `<button type="button" data-action="layer-close" class="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-lg bg-plum-700 text-sm font-medium text-white hover:bg-plum-800">شروع استفاده</button>`,
  });
}

function openMore(store) {
  const s = store.get();
  const items = NAV.filter((n) => ['/purchases', '/customers', '/sms', '/reports', '/settings'].includes(n.path));
  openModal({
    title: 'منوی کامل',
    size: 'xs',
    body: `
      <div class="mb-4 flex items-center gap-3 rounded-xl bg-sand-50 p-3">
        ${avatar(s.store.name, { size: 'md' })}
        <div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold text-sand-900">${esc(s.store.name)}</div><div class="text-xs text-sand-500">${formatDate(new Date(), { weekday: true })}</div></div>
      </div>
      <nav class="flex flex-col gap-1">
        ${items
          .map(
            (n) => `<a href="#${n.path}" class="flex h-13 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sand-800 transition hover:bg-sand-100">${icon(n.iconName, 'size-5 text-plum-600')}<span class="flex-1">${n.label}</span>${icon('chevron-left', 'size-4 text-sand-400')}</a>`
          )
          .join('')}
      </nav>
      <button type="button" data-action="reset-demo" class="mt-4 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-sand-200 text-sm font-medium text-sand-700 transition hover:bg-sand-50">${icon('rotate', 'size-4')}بازگردانی داده‌های نمایشی</button>`,
  });
}

function openMobileSearch(store) {
  const layer = openLayer({
    variant: 'sheet',
    hideHeader: true,
    size: 'full',
    className: 'h-dvh sm:h-auto sm:max-h-[90vh]',
    body: '<div data-qs-host></div>',
  });
  mountQuickSearch(layer.body.firstElementChild, { store, variant: 'mobile', onClose: () => layer.close() });
}

async function resetDemo(store) {
  const ok = await confirmDialog({
    title: 'بازگردانی داده‌های نمایشی',
    text: 'همه تغییرات شما پاک می‌شود و داده‌های نمونه نسبت به امروز دوباره ساخته می‌شود. ادامه می‌دهید؟',
    confirmLabel: 'بازگردانی داده‌ها',
    tone: 'danger',
    iconName: 'rotate',
  });
  if (!ok) return;
  store.reset();
  toast('داده‌های نمایشی بازگردانی شد', 'success');
  navigate('/');
}

/* ───────── Public API ───────── */

export function renderShell(app, store) {
  app.innerHTML = `
    ${sidebarDesktop(store)}
    ${sidebarRail()}
    <div class="md:ps-[76px] lg:ps-64">
      ${headerHtml(store)}
      <main id="main" class="mx-auto w-full max-w-[1440px] px-4 pt-4 pb-28 md:px-6 md:pt-6 md:pb-12"><div id="page"></div></main>
    </div>
    ${bottomNavHtml()}
    <div id="overlays"></div>`;

  mountQuickSearch(qs(app, '#quick-search-desktop'), { store, variant: 'desktop' });

  bindActions(app, {
    'reset-demo': () => resetDemo(store),
    'open-notifications': (e, t) => showNotifications(store, t),
    'open-profile': (e, t) => showProfile(t),
    'open-search': () => openMobileSearch(store),
    'open-more': () => openMore(store),
    'open-guide': () => showGuide(),
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (window.matchMedia('(min-width: 768px)').matches) qs(app, '[data-qs-input]')?.focus();
      else openMobileSearch(store);
    }
  });

  // Broken product photos fall back to the designed placeholder.
  app.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (img instanceof HTMLImageElement && img.dataset.fallback && !img.dataset.fbk) {
        img.dataset.fbk = '1';
        img.src = placeholderImage();
      }
    },
    true
  );

  const syncStoreBits = (state) => {
    document.querySelectorAll('[data-store-name]').forEach((n) => n.replaceChildren(document.createTextNode(state.store.name)));
    const unread = alerts(state).length > 0 && !state.ui.notificationsReadAt;
    qs(app, '[data-bell-dot]')?.classList.toggle('hidden', !unread);
  };
  syncStoreBits(store.get());
  store.subscribe(syncStoreBits);
}

/** Updates active navigation items and the header title for the current path. */
export function setActiveNav(path) {
  const title = navTitle(path);
  const t = qs(document, '[data-page-title]');
  if (t) t.textContent = title;
  document.title = `${title} | رستا`;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const active = isActive(a.dataset.nav, path);
    a.setAttribute('aria-current', active ? 'page' : 'false');
    if (a.closest('[data-nav-desktop]')) {
      a.classList.toggle('bg-white/12', active);
      a.classList.toggle('text-white', active);
      a.classList.toggle('text-plum-100/75', !active);
      a.querySelector('[data-indicator]')?.classList.toggle('hidden', !active);
      a.querySelector('[data-nav-icon]')?.classList.toggle('text-blush-200', active);
    } else if (a.closest('[data-nav-rail]')) {
      a.classList.toggle('bg-white/12', active);
      a.classList.toggle('text-blush-200', active);
      a.classList.toggle('text-plum-100/65', !active);
    } else if (a.closest('[data-nav-bottom]')) {
      a.classList.toggle('text-plum-700', active);
      a.classList.toggle('text-sand-500', !active);
      a.firstElementChild?.classList.toggle('bg-plum-50', active);
    }
  });
}
