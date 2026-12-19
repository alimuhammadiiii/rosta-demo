// Point of sale: pick products, set quantities, choose customer and payment, record the sale.

import { pageHeader, button, iconButton, badge, emptyState, avatar, notice } from '../ui/primitives.js';
import { field } from '../ui/form.js';
import { productThumb } from '../ui/product.js';
import { openModal, toast, isDesktop } from '../ui/overlay.js';
import { icon } from '../ui/icons.js';
import { esc, on, bindActions } from '../core/dom.js';
import { money, num, toNumber, matchesSearch, formatMobile, isValidMobile, normalizeMobile } from '../core/format.js';
import { stockStatus, dailyVelocity } from '../core/domain.js';
import { brandById } from '../data/catalog.js';
import { recordSale, saveCustomer } from '../core/actions.js';
import { navigate } from '../core/router.js';

const PAYMENTS = [
  { value: 'pos', label: 'کارتخوان', iconName: 'smartphone' },
  { value: 'cash', label: 'نقدی', iconName: 'banknote' },
  { value: 'transfer', label: 'کارت به کارت', iconName: 'send' },
];

const keyOf = (productId, variant) => `${productId}|${variant ?? ''}`;

export default {
  render({ store, root, query }) {
    const cart = [];
    let customerId = Number(query.customer) || null;
    let discount = 0;
    let payment = 'pos';
    let q = '';
    let cartLayer = null;

    const byId = (id) => store.get().products.find((p) => p.id === Number(id));
    const available = (p, variant) => (variant && p.variantStock ? p.variantStock[variant] ?? 0 : p.stock);
    const inCartQty = (productId, variant) => cart.filter((l) => l.productId === productId && l.variant === variant).reduce((a, l) => a + l.qty, 0);
    const addToCart = (p, variant = null, qty = 1) => {
      const key = keyOf(p.id, variant);
      const line = cart.find((l) => l.key === key);
      const max = available(p, variant) - inCartQty(p.id, variant) + (line?.qty ?? 0);
      if (max <= 0) return toast('موجودی کافی نیست', 'warning');
      if (line) line.qty = Math.min(max, line.qty + qty);
      else cart.push({ key, productId: p.id, variant, qty: Math.min(max, qty) });
      renderCart();
      updateBar();
    };
    const changeQty = (key, delta) => {
      const line = cart.find((l) => l.key === key);
      if (!line) return;
      const p = byId(line.productId);
      const max = available(p, line.variant);
      line.qty = Math.max(0, Math.min(max, line.qty + delta));
      if (line.qty === 0) cart.splice(cart.indexOf(line), 1);
      renderCart();
      updateBar();
    };
    const totals = () => {
      const subtotal = cart.reduce((a, l) => a + l.qty * (byId(l.productId)?.salePrice ?? 0), 0);
      return { subtotal, discount: Math.min(subtotal, discount), total: Math.max(0, subtotal - discount), count: cart.reduce((a, l) => a + l.qty, 0), lines: cart.length };
    };

    /* ── markup ── */
    root.innerHTML = `${pageHeader({ title: 'ثبت فروش جدید', subtitle: 'محصول را انتخاب کنید، تعداد را مشخص کنید و فروش را ثبت کنید', back: '#/sales' })}
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section class="lg:col-span-7">
        <div class="relative">
          <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-4 text-sand-400">${icon('search', 'size-[18px]')}</span>
          <input type="search" name="q" placeholder="نام محصول، برند یا بارکد…" autocomplete="off" data-autofocus class="h-12 w-full rounded-full border border-sand-300 bg-white ps-11 pe-4 text-sm shadow-soft placeholder:text-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
        </div>
        <div class="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1" data-quick></div>
        <div class="mt-3 overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card" data-picker></div>
      </section>
      <aside class="hidden lg:col-span-5 lg:block">
        <div class="sticky top-20 overflow-hidden rounded-xl border border-sand-200 bg-white shadow-card" style="max-height: calc(100vh - 6.5rem)" data-cart-inline></div>
      </aside>
    </div>
    <div class="fixed inset-x-0 bottom-16 z-30 md:hidden px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]" data-bar></div>`;

    const pickerEl = root.querySelector('[data-picker]');
    const quickEl = root.querySelector('[data-quick]');

    const stepper = (key, qty) =>
      `<span class="inline-flex h-11 items-center rounded-full border border-plum-200 bg-white">
        <button type="button" data-action="qty-dec" data-key="${esc(key)}" class="flex size-10 cursor-pointer items-center justify-center rounded-full text-plum-700 hover:bg-plum-50" aria-label="کم کردن">${icon('minus', 'size-4')}</button>
        <span class="w-7 text-center text-sm font-semibold tabular">${num(qty)}</span>
        <button type="button" data-action="qty-inc" data-key="${esc(key)}" class="flex size-10 cursor-pointer items-center justify-center rounded-full text-plum-700 hover:bg-plum-50" aria-label="زیاد کردن">${icon('plus', 'size-4')}</button>
      </span>`;

    const renderPicker = () => {
      const state = store.get();
      const products = state.products
        .filter((p) => matchesSearch(q, p.nameFa, p.nameEn, brandById(p.brandId)?.nameFa, brandById(p.brandId)?.nameEn, p.barcode))
        .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || (q ? 0 : b.popularity - a.popularity))
        .slice(0, 30);
      quickEl.innerHTML = state.products
        .slice()
        .sort((a, b) => dailyVelocity(b.id, state.sales, 30) - dailyVelocity(a.id, state.sales, 30))
        .slice(0, 8)
        .map((p) => `<button type="button" data-action="quick-add" data-id="${p.id}" class="flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-sand-200 bg-white py-1.5 ps-1.5 pe-3 text-xs font-medium text-sand-800 shadow-soft transition hover:border-plum-300 disabled:opacity-50" ${p.stock <= 0 ? 'disabled' : ''}>${productThumb(p, 'size-8')}<span class="max-w-28 truncate">${esc(p.nameFa)}</span></button>`)
        .join('');

      if (!products.length) {
        pickerEl.innerHTML = emptyState({ iconName: 'search', title: 'محصولی پیدا نشد', text: 'نام دیگری را جست‌وجو کنید یا محصول جدید اضافه کنید.', action: button({ label: 'افزودن محصول', variant: 'secondary', href: '#/products/new' }) });
        return;
      }
      pickerEl.innerHTML = `<ul class="divide-y divide-sand-100">${products
        .map((p) => {
          const st = stockStatus(p);
          const inCart = cart.filter((l) => l.productId === p.id).reduce((a, l) => a + l.qty, 0);
          let trailing;
          if (p.stock <= 0) trailing = badge('ناموجود', 'danger');
          else if (p.variants.length) trailing = `<button type="button" data-action="open-variants" data-id="${p.id}" class="inline-flex h-11 cursor-pointer items-center gap-1 rounded-full bg-plum-700 px-4 text-sm font-medium text-white hover:bg-plum-800">${inCart ? `<span class="rounded-full bg-white/20 px-1.5 text-xs">${num(inCart)}</span>` : ''}${icon('plus', 'size-4')}انتخاب</button>`;
          else {
            const line = cart.find((l) => l.productId === p.id);
            trailing = line ? stepper(line.key, line.qty) : `<button type="button" data-action="add" data-id="${p.id}" class="inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-plum-50 text-plum-700 hover:bg-plum-100" aria-label="افزودن به سبد">${icon('plus', 'size-5')}</button>`;
          }
          return `<li class="flex items-center gap-3 px-4 py-3">
            ${productThumb(p, 'size-16')}
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-semibold text-sand-900">${esc(p.nameFa)}</div>
              <div class="truncate text-xs text-sand-500">${esc(brandById(p.brandId)?.nameFa ?? '')} · ${esc(p.size)}</div>
              <div class="mt-1 flex flex-wrap items-center gap-2"><span class="text-sm font-bold tabular text-sand-900">${money(p.salePrice)}</span>${st.key === 'ok' ? `<span class="text-xs tabular text-sand-500">موجودی ${num(p.stock)}</span>` : badge(st.label, st.tone)}</div>
            </div>
            <div class="shrink-0">${trailing}</div>
          </li>`;
        })
        .join('')}</ul>`;
    };

    const cartHtml = () => {
      const state = store.get();
      const t = totals();
      const customer = state.customers.find((c) => c.id === customerId);
      return `<div class="flex max-h-[85dvh] flex-col lg:max-h-none">
      <header class="flex items-center justify-between border-b border-sand-200 px-4 py-3">
        <div class="flex items-center gap-2"><h2 class="text-sm font-semibold text-sand-900">سبد فروش</h2><span class="rounded-full bg-sand-100 px-2 py-0.5 text-xs text-sand-600">${num(t.lines)} قلم · ${num(t.count)} عدد</span></div>
        ${cart.length ? `<button type="button" data-action="clear-cart" class="cursor-pointer text-xs font-medium text-sand-500 hover:text-danger-600">خالی کردن</button>` : ''}
      </header>
      <div class="min-h-0 flex-1 divide-y divide-sand-100 overflow-y-auto" data-cart-items>
        ${
          cart.length
            ? cart
                .map((l) => {
                  const p = byId(l.productId);
                  if (!p) return '';
                  return `<div class="flex items-center gap-3 px-4 py-3">
                    ${productThumb(p, 'size-14')}
                    <div class="min-w-0 flex-1">
                      <div class="truncate text-sm font-medium text-sand-900">${esc(p.nameFa)}</div>
                      <div class="truncate text-xs text-sand-500">${l.variant ? `${esc(l.variant)} · ` : ''}${num(l.qty)} × ${money(p.salePrice)}</div>
                      <div class="mt-0.5 text-sm font-semibold tabular text-sand-900">${money(l.qty * p.salePrice)}</div>
                    </div>
                    ${stepper(l.key, l.qty)}
                    <button type="button" data-action="line-remove" data-key="${esc(l.key)}" class="flex size-9 cursor-pointer items-center justify-center rounded-full text-sand-400 hover:bg-danger-50 hover:text-danger-600" aria-label="حذف">${icon('trash', 'size-4')}</button>
                  </div>`;
                })
                .join('')
            : emptyState({ iconName: 'cart', title: 'سبد فروش خالی است', text: 'از فهرست کنار، محصول انتخاب کنید.', className: 'py-10' })
        }
      </div>
      <footer class="shrink-0 space-y-3 border-t border-sand-200 px-4 py-4">
        <button type="button" data-action="pick-customer" class="flex h-12 w-full cursor-pointer items-center gap-3 rounded-lg border border-sand-300 px-3 text-start transition hover:border-sand-400">
          ${customer ? `${avatar(customer.name, { size: 'sm' })}<span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${esc(customer.name)}</span><span class="block text-xs tabular text-sand-500">${formatMobile(customer.mobile)}</span></span>` : `<span class="flex size-8 items-center justify-center rounded-full bg-sand-100 text-sand-500">${icon('user', 'size-4')}</span><span class="flex-1 text-sm text-sand-500">مشتری حضوری — انتخاب مشتری</span>`}
          ${icon('chevron-left', 'size-4 text-sand-400')}
        </button>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          ${field({ label: 'تخفیف (تومان)', name: 'discount', value: discount ? num(discount) : '', placeholder: '۰', inputmode: 'numeric', attrs: 'data-discount' })}
          <div>
            <span class="mb-1.5 block text-sm font-medium text-sand-800">روش پرداخت</span>
            <div class="grid h-11 grid-cols-3 gap-1 rounded-lg bg-sand-100 p-1">
              ${PAYMENTS.map((pm) => `<label class="flex cursor-pointer items-center justify-center gap-1 rounded-md text-xs font-medium transition has-checked:bg-white has-checked:shadow-soft has-checked:text-plum-800 text-sand-600"><input type="radio" name="payment" value="${pm.value}" ${payment === pm.value ? 'checked' : ''} class="sr-only" data-payment />${icon(pm.iconName, 'size-3.5')}${pm.label}</label>`).join('')}
            </div>
          </div>
        </div>
        <div data-totals>${totalsHtml()}</div>
        <button type="button" data-action="submit-sale" ${cart.length ? '' : 'disabled'} class="flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-plum-700 text-base font-semibold text-white shadow-soft transition hover:bg-plum-800 disabled:cursor-not-allowed disabled:opacity-40">${icon('check', 'size-5')}ثبت فروش</button>
        ${!cart.length ? '<p class="text-center text-xs text-sand-500">برای ثبت، حداقل یک محصول به سبد اضافه کنید</p>' : ''}
      </footer>
    </div>`;
    };

    const totalsHtml = () => {
      const t = totals();
      return `<dl class="space-y-1.5 text-sm">
        <div class="flex justify-between text-sand-600"><dt>جمع اقلام</dt><dd class="tabular">${money(t.subtotal)}</dd></div>
        ${t.discount ? `<div class="flex justify-between text-danger-600"><dt>تخفیف</dt><dd class="tabular">− ${money(t.discount)}</dd></div>` : ''}
        <div class="flex items-baseline justify-between pt-1 font-bold text-sand-900"><dt>قابل پرداخت</dt><dd class="text-lg tabular">${money(t.total)}</dd></div>
      </dl>`;
    };

    const renderCart = () => {
      document.querySelectorAll('[data-cart-live]').forEach((host) => (host.innerHTML = cartHtml()));
      updateBar();
    };

    const updateBar = () => {
      const t = totals();
      const bar = root.querySelector('[data-bar]');
      if (!bar) return;
      bar.innerHTML = cart.length
        ? `<button type="button" data-action="open-cart" class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-plum-900 px-4 py-3 text-white shadow-pop">
            <span class="flex items-center gap-2"><span class="flex size-7 items-center justify-center rounded-full bg-blush-500 text-xs font-bold">${num(t.count)}</span><span class="text-sm">مشاهده سبد فروش</span></span>
            <span class="text-base font-bold tabular">${money(t.total)}</span>
          </button>`
        : '';
    };

    const openCartSheet = () => {
      if (isDesktop()) return;
      cartLayer?.close();
      cartLayer = openModal({ title: 'سبد فروش', size: 'full', className: 'sm:max-w-lg', body: '<div data-cart-live></div>' });
      renderCart();
    };

    const openCustomerPicker = () => {
      const state = store.get();
      const m = openModal({
        title: 'انتخاب مشتری',
        size: 'sm',
        body: `<div class="space-y-3">
          <input type="search" name="cq" placeholder="نام یا شماره موبایل مشتری…" class="h-11 w-full rounded-lg border border-sand-300 px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" data-cq />
          <div class="divide-y divide-sand-100" data-clist></div>
          <div class="rounded-xl border border-sand-200 bg-sand-50 p-3">
            <div class="mb-2 text-xs font-semibold text-sand-600">مشتری جدید</div>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input type="text" name="nname" placeholder="نام و نام خانوادگی" class="h-11 rounded-lg border border-sand-300 px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" />
              <input type="tel" name="nmobile" placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹" inputmode="tel" class="h-11 rounded-lg border border-sand-300 px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" />
            </div>
            <button type="button" data-action="customer-new" class="mt-2 inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg bg-plum-50 px-3 text-sm font-medium text-plum-700 hover:bg-plum-100">${icon('plus', 'size-4')}افزودن و انتخاب</button>
          </div>
        </div>`,
      });
      const renderList = () => {
        const s = store.get();
        const f = m.body.querySelector('[data-cq]').value.trim();
        const list = s.customers.filter((c) => matchesSearch(f, c.name, c.mobile)).slice(0, 30);
        m.body.querySelector('[data-clist]').innerHTML =
          `<button type="button" data-action="customer-none" class="flex h-12 w-full cursor-pointer items-center gap-3 px-2 text-start text-sm text-sand-700 hover:bg-sand-50">${icon('user', 'size-4 text-sand-400')}بدون مشتری (حضوری)</button>` +
          list
            .map(
              (c) => `<button type="button" data-action="customer-select" data-id="${c.id}" class="flex h-12 w-full cursor-pointer items-center gap-3 px-2 text-start hover:bg-sand-50 ${c.id === customerId ? 'bg-plum-50' : ''}">
                ${avatar(c.name, { size: 'sm' })}<span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${esc(c.name)}</span><span class="block text-xs tabular text-sand-500">${formatMobile(c.mobile)}</span></span>
                ${c.id === customerId ? icon('check', 'size-4 text-plum-700') : ''}
              </button>`
            )
            .join('');
      };
      renderList();
      m.body.querySelector('[data-cq]').addEventListener('input', renderList);
      on(m.wrap, 'click', '[data-action="customer-none"]', () => {
        customerId = null;
        m.close();
        renderCart();
      });
      on(m.wrap, 'click', '[data-action="customer-select"]', (e, t) => {
        customerId = Number(t.dataset.id);
        m.close();
        renderCart();
      });
      on(m.wrap, 'click', '[data-action="customer-new"]', () => {
        const name = m.body.querySelector('[name="nname"]').value.trim();
        const mobile = normalizeMobile(m.body.querySelector('[name="nmobile"]').value);
        if (name.length < 3) return toast('نام مشتری را وارد کنید', 'warning');
        if (!isValidMobile(mobile)) return toast('شماره موبایل معتبر نیست (۰۹xxxxxxxxx)', 'warning');
        if (store.get().customers.some((c) => normalizeMobile(c.mobile) === mobile)) return toast('این شماره قبلاً ثبت شده است', 'warning');
        const c = saveCustomer(store, { name, mobile, gender: 'f', group: 'new', birthDate: null, inactiveSince: null, weight: 1, note: '' });
        customerId = c.id;
        m.close();
        renderCart();
        toast('مشتری جدید اضافه شد', 'success');
      });
    };

    const openVariants = (p) => {
      const m = openModal({
        title: p.nameFa,
        size: 'xs',
        body: `<div class="divide-y divide-sand-100">${p.variants
          .map((v) => {
            const qty = inCartQty(p.id, v);
            const stock = p.variantStock?.[v] ?? 0;
            return `<div class="flex items-center gap-3 py-2.5">
              <span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium text-sand-900">${esc(v)}</span><span class="block text-xs text-sand-500">${stock > 0 ? `موجودی ${num(stock)}` : 'ناموجود'}</span></span>
              ${qty ? stepper(keyOf(p.id, v), qty) : `<button type="button" data-action="add-variant" data-id="${p.id}" data-variant="${esc(v)}" ${stock <= 0 ? 'disabled' : ''} class="inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-plum-50 text-plum-700 hover:bg-plum-100 disabled:opacity-40">${icon('plus', 'size-5')}</button>`}
            </div>`;
          })
          .join('')}</div>`,
      });
      on(m.wrap, 'click', '[data-action="add-variant"]', (e, t) => addToCart(p, t.dataset.variant, 1));
    };

    const submit = () => {
      const state = store.get();
      if (!cart.length) return;
      for (const l of cart) {
        const p = byId(l.productId);
        if (!p || available(p, l.variant) < l.qty) return toast(`موجودی «${p?.nameFa ?? ''}» کافی نیست`, 'warning');
      }
      const items = cart.map((l) => {
        const p = byId(l.productId);
        return { productId: p.id, variant: l.variant, qty: l.qty, price: p.salePrice, cost: p.purchasePrice };
      });
      const sale = recordSale(store, { items, customerId, payment, discount: totals().discount, date: new Date() });
      cart.length = 0;
      cartLayer?.close();
      toast(`فاکتور ${num(sale.no)} ثبت شد و موجودی به‌روزرسانی شد`, 'success');
      navigate(`/sales/${sale.id}`);
    };

    /* ── events ── */
    let timer = null;
    root.addEventListener('input', (e) => {
      if (e.target.matches('input[name="q"]')) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          q = e.target.value.trim();
          renderPicker();
        }, 160);
      }
    });
    root.addEventListener('input', (e) => {
      if (e.target.matches('[data-discount]')) {
        discount = Math.max(0, toNumber(e.target.value));
        document.querySelectorAll('[data-totals]').forEach((t) => (t.innerHTML = totalsHtml()));
      }
    });
    root.addEventListener('change', (e) => {
      if (e.target.matches('[data-payment]')) payment = e.target.value;
    });

    const unbind = bindActions(document.getElementById('app'), {
      add: (e, t) => addToCart(byId(t.dataset.id)),
      'quick-add': (e, t) => {
        const p = byId(t.dataset.id);
        if (!p) return;
        if (p.variants.length) openVariants(p);
        else addToCart(p);
      },
      'open-variants': (e, t) => openVariants(byId(t.dataset.id)),
      'qty-inc': (e, t) => changeQty(t.dataset.key, 1),
      'qty-dec': (e, t) => changeQty(t.dataset.key, -1),
      'line-remove': (e, t) => changeQty(t.dataset.key, -Infinity),
      'clear-cart': () => {
        cart.length = 0;
        renderCart();
      },
      'open-cart': () => openCartSheet(),
      'pick-customer': () => openCustomerPicker(),
      'submit-sale': () => submit(),
    });

    // payment radios live inside the cart markup → delegate change on document
    const onPayment = (e) => {
      if (e.target.matches('[data-payment]')) payment = e.target.value;
    };
    document.addEventListener('change', onPayment);

    renderPicker();
    const inline = root.querySelector('[data-cart-inline]');
    inline.setAttribute('data-cart-live', '');
    inline.innerHTML = cartHtml();
    updateBar();

    // ?product=ID pre-fills the cart, ?customer=ID pre-selects the customer
    if (query.product) {
      const p = byId(query.product);
      if (p) {
        if (p.variants.length) openVariants(p);
        else addToCart(p, null, Math.max(1, Number(query.qty) || 1));
      }
    }
    if (query.items) {
      query.items.split(',').forEach((pair) => {
        const [id, qty] = pair.split(':');
        const p = byId(id);
        if (p && !p.variants.length) addToCart(p, null, Number(qty) || 1);
      });
    }

    return {
      cleanup: () => {
        unbind();
        document.removeEventListener('change', onPayment);
      },
    };
  },
};
