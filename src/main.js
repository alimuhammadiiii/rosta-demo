// Application bootstrap: fonts, styles, store, shell and routes.

import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/600.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import './styles/theme.css';
import './styles/base.css';

import { createStore } from './core/store.js';
import { buildSeed } from './data/seed.js';
import { route, start } from './core/router.js';
import { renderShell, setActiveNav } from './layout/shell.js';
import { emptyState, button } from './ui/primitives.js';

const store = createStore(buildSeed);
const app = document.getElementById('app');
renderShell(app, store);

route('/', () => import('./pages/dashboard.js'));
route('/products', () => import('./pages/products.js'));
route('/products/new', () => import('./pages/product-form.js'));
route('/products/:id/edit', () => import('./pages/product-form.js'));
route('/products/:id', () => import('./pages/product-detail.js'));
route('/inventory', () => import('./pages/inventory.js'));
route('/sales', () => import('./pages/sales.js'));
route('/sales/new', () => import('./pages/sale-new.js'));
route('/sales/:id', () => import('./pages/sale-detail.js'));
route('/purchases', () => import('./pages/purchases.js'));
route('/purchases/new', () => import('./pages/purchase-new.js'));
route('/purchases/:id', () => import('./pages/purchase-detail.js'));
route('/customers', () => import('./pages/customers.js'));
route('/customers/:id', () => import('./pages/customer-detail.js'));
route('/sms', () => import('./pages/sms.js'));
route('/reports', () => import('./pages/reports.js'));
route('/settings', () => import('./pages/settings.js'));
route('/styleguide', () => import('./pages/styleguide.js'));
route('*', () => import('./pages/not-found.js'));

const pageEl = document.getElementById('page');
let disposers = [];
let runId = 0;

start(async ({ route: r, params, query, path }) => {
  const id = ++runId;
  disposers.forEach((fn) => fn());
  disposers = [];
  setActiveNav(path);

  try {
    const mod = await r.loader();
    if (id !== runId) return;
    pageEl.innerHTML = '';
    pageEl.classList.remove('animate-rise');
    void pageEl.offsetWidth;
    pageEl.classList.add('animate-rise');
    const result =
      mod.default.render({
        store,
        params,
        query,
        path,
        root: pageEl,
        // subscribe(fn): re-run on store changes; subscriptions are cleaned up on navigation.
        subscribe: (fn) => disposers.push(store.subscribe(fn)),
        listen: (target, type, fn, opts) => {
          target.addEventListener(type, fn, opts);
          disposers.push(() => target.removeEventListener(type, fn, opts));
        },
      }) ?? {};
    if (result.cleanup) disposers.push(result.cleanup);
  } catch (error) {
    console.error('[rosta] page failed to render', error);
    if (id !== runId) return;
    pageEl.innerHTML = emptyState({
      iconName: 'alert-triangle',
      title: 'نمایش این صفحه با مشکل روبه‌رو شد',
      text: 'دوباره تلاش کنید یا داده‌های نمایشی را بازگردانی کنید.',
      action: button({ label: 'بازگشت به داشبورد', href: '#/', iconName: 'dashboard' }),
    });
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
});
