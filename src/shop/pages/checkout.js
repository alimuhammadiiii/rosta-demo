// Checkout: mock shipping + payment, validation, order confirmation.
// Nothing is sent anywhere — the order is saved in localStorage and shown as a demo receipt.

import { esc } from '../../core/dom.js';
import { num, money, toFa, toEn, num as faNum, isValidMobile, normalizeMobile } from '../../core/format.js';
import { formatDate } from '../../core/jalali.js';
import { icon } from '../../ui/icons.js';
import { INPUT_BASE } from '../../ui/form.js';
import { emptyState, button } from '../../ui/primitives.js';
import { toast } from '../../ui/overlay.js';
import { provinces, productById } from '../data.js';
import { productImage } from '../components.js';
import { shop, cartLines, cartSubtotal, cartCount, promoDiscount, promoHint, FREE_SHIPPING, STANDARD_SHIPPING } from '../state.js';

const EXPRESS_SHIPPING = 89000;

const PAYMENT_LABEL = { online: 'پرداخت آنلاین (شبیه‌سازی‌شده)', cash: 'پرداخت در محل' };
const SHIPPING_LABEL = { standard: 'پست پیشتاز', express: 'ارسال اکسپرس', pickup: 'تحویل حضوری' };

const faDigits = (v) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

function fieldBlock({ label, name, type = 'text', value = '', placeholder = '', iconName, inputmode, autocomplete, dir, hint, optional = false, className = '', rows }) {
  const control = rows
    ? `<textarea id="co-${name}" name="${name}" rows="${rows}" placeholder="${esc(placeholder)}" aria-describedby="co-${name}-err" class="${INPUT_BASE.replace('h-11 ', 'min-h-24 ')} resize-y border-sand-300">${esc(value)}</textarea>`
    : iconName
      ? `<div class="relative">
          <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-sand-400">${icon(iconName, 'size-[18px]')}</span>
          <input id="co-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${inputmode ? `inputmode="${inputmode}"` : ''} ${autocomplete ? `autocomplete="${autocomplete}"` : ''} ${dir ? `dir="${dir}"` : ''} aria-describedby="co-${name}-err" class="${INPUT_BASE.replace('px-3 ', 'ps-10 pe-3 ')} border-sand-300" />
        </div>`
      : `<input id="co-${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${inputmode ? `inputmode="${inputmode}"` : ''} ${autocomplete ? `autocomplete="${autocomplete}"` : ''} ${dir ? `dir="${dir}"` : ''} aria-describedby="co-${name}-err" class="${INPUT_BASE} border-sand-300" />`;
  return `<div class="${className}">
    <label for="co-${name}" class="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium text-sand-800">
      <span>${esc(label)}${optional ? ' <span class="font-normal text-sand-400">(اختیاری)</span>' : ''}</span>
      ${hint ? `<span class="text-[10px] font-normal text-sand-400">${esc(hint)}</span>` : ''}
    </label>
    ${control}
    <p id="co-${name}-err" data-error-for="${name}" class="mt-1.5 hidden text-[11px] text-danger-600"></p>
  </div>`;
}

function shippingCost(method, subtotal) {
  if (method === 'express') return EXPRESS_SHIPPING;
  if (method === 'pickup') return 0;
  return subtotal >= FREE_SHIPPING ? 0 : STANDARD_SHIPPING;
}

export default {
  render({ root }) {
    // Empty cart → show empty state, or the most recent demo order if there is one.
    const initialLines = cartLines();
    if (!initialLines.length) {
      const last = shop.state.orders[0];
      if (last) {
        renderSuccess(root, last, false);
        return;
      }
      root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 py-8 md:px-6 lg:px-8">
        <div class="rounded-3xl border border-sand-200 bg-white shadow-soft">
          ${emptyState({
            iconName: 'wallet',
            title: 'سبد خرید شما خالی است',
            text: 'برای رفتن به مرحله تسویه حساب، اول چند محصول به سبد اضافه کن.',
            action: button({ label: 'دیدن محصولات', href: '#/products', iconName: 'grid', size: 'lg' }),
          })}
        </div>
      </div>`;
      return;
    }

    const lines = initialLines;
    const subtotal = cartSubtotal();
    const discount = promoDiscount();
    const count = cartCount();
    const last = shop.state.orders[0];
    const pre = last?.customer ?? {};
    const total = () => subtotal - discount + shippingCost(currentShipping(), subtotal);

    function currentShipping() {
      return root.querySelector('input[name="shipping"]:checked')?.value ?? 'standard';
    }
    function currentPayment() {
      return root.querySelector('input[name="payment"]:checked')?.value ?? 'online';
    }

    root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-28 pt-3 md:px-6 md:pt-6 lg:px-8 lg:pb-14">
      <div class="mb-4 flex items-center gap-2">
        <a href="#/cart" class="inline-flex size-10 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft" aria-label="بازگشت به سبد خرید">${icon('arrow-right', 'size-5')}</a>
        <div>
          <h1 class="text-lg font-extrabold text-sand-900 md:text-2xl">تسویه حساب</h1>
          <p class="hidden text-xs text-sand-500 md:block">مرحله نهایی خرید؛ اطلاعات ارسال و پرداخت را کامل کن.</p>
        </div>
      </div>

      <!-- Steps -->
      <ol class="mb-5 flex items-center gap-1.5 text-[11px] font-medium text-sand-400 md:mb-6" aria-label="مراحل سفارش">
        <li class="flex items-center gap-1.5 text-plum-700"><span class="flex size-6 items-center justify-center rounded-full bg-plum-700 text-[10px] font-bold text-white">۱</span> اطلاعات ارسال</li>
        <li class="mx-1 h-px flex-1 bg-sand-200"></li>
        <li class="flex items-center gap-1.5 text-plum-700"><span class="flex size-6 items-center justify-center rounded-full bg-plum-700 text-[10px] font-bold text-white">۲</span> شیوه پرداخت</li>
        <li class="mx-1 h-px flex-1 bg-sand-200"></li>
        <li class="flex items-center gap-1.5"><span class="flex size-6 items-center justify-center rounded-full bg-sand-200 text-[10px] font-bold text-sand-600">۳</span> <span class="hidden sm:inline">تأیید سفارش</span></li>
      </ol>

      <form id="checkout-form" novalidate class="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <div class="min-w-0 space-y-4 md:space-y-5">
          <!-- Receiver -->
          <section class="rounded-3xl border border-sand-200 bg-white p-4 shadow-soft md:p-6">
            <div class="mb-4 flex items-start gap-2.5">
              <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-600">${icon('map-pin', 'size-[18px]')}</span>
              <div>
                <h2 class="text-sm font-bold text-sand-900">اطلاعات گیرنده</h2>
                <p class="mt-0.5 text-[11px] text-sand-500">${last ? 'اطلاعات از سفارش قبلی پر شده؛ در صورت نیاز ویرایش کن.' : 'سفارش به نام و نشانی زیر ارسال می‌شود.'}</p>
              </div>
            </div>
            <div class="grid gap-3.5 sm:grid-cols-2">
              ${fieldBlock({ label: 'نام و نام خانوادگی', name: 'fullName', value: pre.name ?? '', placeholder: 'مثلاً نگار محمدی', iconName: 'user', autocomplete: 'name' })}
              ${fieldBlock({ label: 'شماره موبایل', name: 'mobile', type: 'tel', value: pre.mobile ?? '', placeholder: '۰۹۱۲۳۴۵۶۷۸۹', iconName: 'smartphone', inputmode: 'tel', dir: 'ltr', hint: 'برای هماهنگی ارسال' })}
              ${fieldBlock({ label: 'استان', name: 'province', value: '', placeholder: '', className: '' }).replace(/<input id="co-province"[\s\S]*?\/>/, `<div class="relative"><select id="co-province" name="province" aria-describedby="co-province-err" class="${INPUT_BASE.replace('px-3 ', 'ps-3 pe-10 ')} cursor-pointer appearance-none border-sand-300"><option value="" ${pre.province ? '' : 'selected'} disabled>انتخاب استان</option>${provinces.map((p) => `<option value="${p}" ${pre.province === p ? 'selected' : ''}>${p}</option>`).join('')}</select><span class="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-3 text-sand-400">${icon('chevron-down', 'size-4')}</span></div>`)}
              ${fieldBlock({ label: 'شهر', name: 'city', value: pre.city ?? '', placeholder: 'مثلاً تهران', iconName: 'store', autocomplete: 'address-level2' })}
              <div class="sm:col-span-2">
                ${fieldBlock({ label: 'نشانی کامل پستی', name: 'address', value: pre.address ?? '', placeholder: 'خیابان، کوچه، پلاک، طبقه و واحد', iconName: 'map-pin', autocomplete: 'street-address', rows: 3 })}
              </div>
              ${fieldBlock({ label: 'کد پستی', name: 'postal', value: pre.postal ?? '', placeholder: '۱۰ رقم', iconName: 'inbox', inputmode: 'numeric', dir: 'ltr', optional: true })}
              ${fieldBlock({ label: 'یادداشت برای پیک', name: 'note', value: pre.note ?? '', placeholder: 'مثلاً زنگ واحد خراب است', iconName: 'sms', optional: true })}
            </div>
          </section>

          <!-- Shipping -->
          <section class="rounded-3xl border border-sand-200 bg-white p-4 shadow-soft md:p-6">
            <div class="mb-4 flex items-start gap-2.5">
              <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-600">${icon('truck', 'size-[18px]')}</span>
              <div>
                <h2 class="text-sm font-bold text-sand-900">شیوه ارسال</h2>
                <p class="mt-0.5 text-[11px] text-sand-500">سفارش‌های بالای ${money(FREE_SHIPPING)} با پست پیشتاز رایگان ارسال می‌شوند.</p>
              </div>
            </div>
            <div class="space-y-2.5">
              ${[
                { value: 'standard', title: 'پست پیشتاز', desc: '۲ تا ۴ روز کاری — سراسر کشور', iconName: 'truck', cost: shippingCost('standard', subtotal), tag: subtotal >= FREE_SHIPPING ? 'رایگان' : '' },
                { value: 'express', title: 'ارسال اکسپرس', desc: 'تهران و کرج — تحویل ۲۴ ساعته', iconName: 'clock', cost: EXPRESS_SHIPPING, tag: '' },
                { value: 'pickup', title: 'تحویل حضوری', desc: 'فروشگاه آوینا، تهران — امروز', iconName: 'store', cost: 0, tag: '' },
              ]
                .map(
                  (o) => `<label class="flex cursor-pointer items-center gap-3 rounded-2xl border border-sand-200 bg-white p-3.5 transition hover:border-plum-200 has-[:checked]:border-plum-500 has-[:checked]:bg-plum-50/50 md:p-4">
                    <input type="radio" name="shipping" value="${o.value}" ${o.value === 'standard' ? 'checked' : ''} class="size-4 shrink-0 accent-plum-700" />
                    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-sand-600">${icon(o.iconName, 'size-[18px]')}</span>
                    <span class="min-w-0 flex-1">
                      <span class="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-sand-900">${o.title}${o.tag ? `<span class="rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-bold text-success-700">${o.tag}</span>` : ''}</span>
                      <span class="mt-0.5 block text-[11px] text-sand-500">${o.desc}</span>
                    </span>
                    <span class="shrink-0 text-xs font-bold tabular ${o.cost === 0 ? 'text-success-600' : 'text-sand-800'}">${o.cost === 0 ? 'رایگان' : money(o.cost)}</span>
                  </label>`
                )
                .join('')}
            </div>
          </section>

          <!-- Payment -->
          <section class="rounded-3xl border border-sand-200 bg-white p-4 shadow-soft md:p-6">
            <div class="mb-4 flex items-start gap-2.5">
              <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-600">${icon('credit-card', 'size-[18px]')}</span>
              <div>
                <h2 class="text-sm font-bold text-sand-900">روش پرداخت</h2>
                <p class="mt-0.5 text-[11px] text-sand-500">این یک دموی فرانت‌اند است؛ هیچ پرداخت واقعی انجام نمی‌شود.</p>
              </div>
            </div>
            <div class="grid gap-2.5 sm:grid-cols-2">
              <label class="flex cursor-pointer items-start gap-3 rounded-2xl border border-sand-200 bg-white p-3.5 transition hover:border-plum-200 has-[:checked]:border-plum-500 has-[:checked]:bg-plum-50/50 md:p-4">
                <input type="radio" name="payment" value="online" checked class="mt-1 size-4 shrink-0 accent-plum-700" />
                <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-plum-50 text-plum-600">${icon('credit-card', 'size-[18px]')}</span>
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-sand-900">پرداخت آنلاین <span class="rounded-full bg-warning-50 px-2 py-0.5 text-[10px] font-bold text-warning-700">شبیه‌سازی</span></span>
                  <span class="mt-0.5 block text-[11px] leading-5 text-sand-500">انتقال به درگاه شبیه‌سازی‌شده؛ مبلغی از حساب کسر نمی‌شود.</span>
                </span>
              </label>
              <label class="flex cursor-pointer items-start gap-3 rounded-2xl border border-sand-200 bg-white p-3.5 transition hover:border-plum-200 has-[:checked]:border-plum-500 has-[:checked]:bg-plum-50/50 md:p-4">
                <input type="radio" name="payment" value="cash" class="mt-1 size-4 shrink-0 accent-plum-700" />
                <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-sand-600">${icon('banknote', 'size-[18px]')}</span>
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-sand-900">پرداخت در محل</span>
                  <span class="mt-0.5 block text-[11px] leading-5 text-sand-500">پرداخت نقدی یا کارت‌خوان هنگام تحویل سفارش.</span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <!-- Summary -->
        <aside class="mt-4 space-y-4 lg:sticky lg:top-24 lg:mt-0">
          <section class="rounded-3xl border border-sand-200 bg-white p-4 shadow-card md:p-5" aria-label="خلاصه سفارش">
            <div class="mb-3 flex items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-sm font-bold text-sand-900">${icon('receipt', 'size-4 text-plum-600')} سفارش شما <span class="text-xs font-medium text-sand-400">(${faNum(count)} کالا)</span></h2>
              <a href="#/cart" class="text-[11px] font-medium text-plum-700 hover:underline">ویرایش سبد</a>
            </div>

            <ul class="max-h-56 space-y-2.5 overflow-y-auto pe-1">
              ${lines
                .map(
                  ({ product, variant, qty, lineTotal }) => `<li class="flex items-center gap-2.5">
                    ${productImage(product, { className: 'size-12 shrink-0 rounded-lg border border-sand-100', imgClass: 'p-1' })}
                    <div class="min-w-0 flex-1">
                      <div class="truncate text-xs font-medium text-sand-900">${esc(product.name)}</div>
                      <div class="truncate text-[10px] text-sand-500">${variant ? `${esc(variant)} · ` : ''}${faNum(qty)} عدد</div>
                    </div>
                    <div class="shrink-0 text-xs font-bold tabular text-sand-800">${money(lineTotal).replace(' تومان', '')}<span class="text-[9px] font-medium text-sand-400"> تومان</span></div>
                  </li>`
                )
                .join('')}
            </ul>

            <dl class="mt-4 space-y-2.5 border-t border-dashed border-sand-200 pt-3.5 text-[13px]">
              <div class="flex items-center justify-between gap-2"><dt class="text-sand-500">جمع کالاها</dt><dd class="tabular font-medium text-sand-900">${money(subtotal)}</dd></div>
              ${discount > 0 ? `<div class="flex items-center justify-between gap-2"><dt class="flex items-center gap-1.5 text-blush-600">${icon('percent', 'size-3.5')} تخفیف ${esc(shop.state.promo?.code ?? '')}</dt><dd class="tabular font-semibold text-blush-600">− ${money(discount)}</dd></div>` : ''}
              <div class="flex items-center justify-between gap-2"><dt class="text-sand-500">هزینه ارسال</dt><dd class="tabular font-medium text-sand-900" data-sum-shipping>—</dd></div>
              <div class="flex items-center justify-between gap-2 border-t border-sand-200 pt-3"><dt class="text-sm font-bold text-sand-900">مبلغ قابل پرداخت</dt><dd class="text-base font-extrabold tabular text-plum-800" data-sum-total>—</dd></div>
            </dl>
            ${discount === 0 && shop.state.promo && promoHint() ? `<p class="mt-3 rounded-lg bg-warning-50 px-3 py-2 text-[11px] leading-5 text-warning-700">${esc(promoHint())}</p>` : ''}

            <button type="submit" class="mt-4 hidden h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-plum-700 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99] disabled:opacity-60 lg:inline-flex">
              ${icon('shield', 'size-4')} ثبت سفارش نمایشی
            </button>
            <p class="mt-3 hidden items-center justify-center gap-1.5 text-[11px] text-sand-400 lg:flex">${icon('info', 'size-3.5')} پرداخت واقعی انجام نمی‌شود؛ سفارش فقط در همین مرورگر ذخیره می‌شود.</p>
          </section>

          <p class="rounded-2xl bg-plum-50/70 px-4 py-3 text-[11px] leading-5 text-plum-800">${icon('shield', 'size-3.5 -mt-0.5 inline-block')} با ثبت سفارش، شرایط بازگشت ۷ روزه کالا را می‌پذیری. سفارش‌ها در این دمو به هیچ سروری ارسال نمی‌شوند.</p>
        </aside>
      </form>

      <!-- Sticky submit (mobile / tablet) -->
      <div class="shop-sticky-bar fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div class="flex items-center gap-3">
          <div class="min-w-0">
            <div class="text-[10px] text-sand-500" data-sum-pay-label>پرداخت آنلاین (شبیه‌سازی)</div>
            <div class="truncate text-base font-extrabold tabular text-plum-800" data-sticky-total>—</div>
          </div>
          <button type="button" data-action="place-order" class="inline-flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-700 px-4 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800 active:scale-[0.99] disabled:opacity-60">
            ${icon('shield', 'size-4')} ثبت سفارش
          </button>
        </div>
      </div>
    </div>`;

    const scope = root.firstElementChild;
    const form = scope.querySelector('#checkout-form');
    const submitBtns = scope.querySelectorAll('[type="submit"], [data-action="place-order"]');

    function updateSummary() {
      const ship = shippingCost(currentShipping(), subtotal);
      const sum = subtotal - discount + ship;
      const shippingEl = scope.querySelector('[data-sum-shipping]');
      if (shippingEl) {
        shippingEl.textContent = ship === 0 ? 'رایگان' : money(ship);
        shippingEl.classList.toggle('text-success-600', ship === 0);
      }
      scope.querySelectorAll('[data-sum-total]').forEach((el) => (el.textContent = money(sum)));
      scope.querySelectorAll('[data-sticky-total]').forEach((el) => (el.textContent = money(sum)));
      const label = scope.querySelector('[data-sum-pay-label]');
      if (label) label.textContent = currentPayment() === 'cash' ? 'پرداخت در محل' : 'پرداخت آنلاین (شبیه‌سازی)';
    }
    updateSummary();

    form.addEventListener('change', (e) => {
      if (e.target instanceof HTMLInputElement && (e.target.name === 'shipping' || e.target.name === 'payment')) updateSummary();
    });

    /* ── Validation ── */
    const setError = (name, msg) => {
      const input = form.elements.namedItem(name);
      const box = scope.querySelector(`[data-error-for="${name}"]`);
      if (input && input instanceof HTMLElement) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (box) {
        box.textContent = msg ?? '';
        box.classList.toggle('hidden', !msg);
      }
    };

    function validate(data) {
      const errors = [];
      const add = (name, msg) => {
        errors.push(name);
        setError(name, msg);
      };
      ['fullName', 'mobile', 'province', 'city', 'address', 'postal'].forEach((n) => setError(n, ''));

      const name = String(data.get('fullName') ?? '').trim();
      const mobile = normalizeMobile(data.get('mobile') ?? '');
      const province = String(data.get('province') ?? '');
      const city = String(data.get('city') ?? '').trim();
      const address = String(data.get('address') ?? '').trim();
      const postal = toEn(String(data.get('postal') ?? '')).replace(/\D/g, '');

      if (name.length < 3) add('fullName', 'نام و نام خانوادگی را کامل وارد کنید.');
      if (!isValidMobile(mobile)) add('mobile', 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      if (!province) add('province', 'استان را انتخاب کنید.');
      if (city.length < 2) add('city', 'نام شهر را وارد کنید.');
      if (address.length < 10) add('address', 'نشانی را کامل‌تر وارد کنید (حداقل ۱۰ نویسه).');
      if (postal && postal.length !== 10) add('postal', 'کد پستی باید ۱۰ رقم باشد.');

      return { errors, values: { name, mobile, province, city, address, postal, note: String(data.get('note') ?? '').trim() } };
    }

    let submitting = false;
    async function submitOrder() {
      if (submitting) return;
      const data = new FormData(form);
      const { errors, values } = validate(data);
      if (errors.length) {
        const first = form.elements.namedItem(errors[0]);
        if (first instanceof HTMLElement) {
          first.scrollIntoView({ behavior: 'smooth', block: 'center' });
          first.focus({ preventScroll: true });
        }
        toast(errors.length === 1 ? 'یک مورد در فرم نیاز به اصلاح دارد.' : `${faNum(errors.length)} مورد در فرم نیاز به اصلاح دارد.`, 'error', { duration: 2600 });
        return;
      }

      submitting = true;
      submitBtns.forEach((b) => (b.disabled = true));
      const original = scope.querySelector('[data-action="place-order"]');
      if (original) original.innerHTML = `${icon('clock', 'size-4')} در حال ثبت…`;
      await new Promise((r) => setTimeout(r, 650));

      const shipMethod = currentShipping();
      const payMethod = currentPayment();
      const ship = shippingCost(shipMethod, subtotal);
      const number = `AV-۱۴۰۵-${faDigits(1000 + Math.floor(Math.random() * 9000))}`;
      const order = {
        number,
        date: new Date().toISOString(),
        items: lines.map(({ product, variant, qty, price: unit }) => ({ id: product.id, slug: product.slug, name: product.name, variant, qty, price: product.price })),
        count,
        subtotal,
        discount,
        promoCode: discount > 0 ? shop.state.promo?.code ?? '' : '',
        shipping: ship,
        total: subtotal - discount + ship,
        shippingMethod: shipMethod,
        shippingLabel: SHIPPING_LABEL[shipMethod],
        paymentMethod: payMethod,
        paymentLabel: PAYMENT_LABEL[payMethod],
        customer: values,
      };
      shop.placeOrder(order);
      renderSuccess(root, order, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitOrder();
    });
    scope.querySelector('[data-action="place-order"]')?.addEventListener('click', submitOrder);
    // Live-clear an error once the user edits or picks that field.
    const clearFieldError = (e) => {
      const name = e.target instanceof HTMLElement ? e.target.getAttribute('name') : null;
      if (name && e.target.getAttribute('aria-invalid') === 'true') setError(name, '');
    };
    form.addEventListener('input', clearFieldError);
    form.addEventListener('change', clearFieldError);
  },
};

/* ───────── Order confirmation ───────── */

function renderSuccess(root, order, fresh) {
  const itemCount = order.items.reduce((n, i) => n + i.qty, 0);
  const dateText = formatDate(order.date);
  root.innerHTML = `<div class="mx-auto max-w-2xl px-4 pb-16 pt-8 md:px-6 md:pt-12">
    <div class="text-center">
      <span class="relative mx-auto flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-plum-700 to-blush-500 text-white shadow-pop">
        <span class="absolute inset-0 animate-ping rounded-full bg-blush-400/20"></span>
        ${icon('check', 'size-9')}
      </span>
      <p class="mt-5 text-[11px] font-bold tracking-wide text-blush-600">سفارش نمایشی</p>
      <h1 class="mt-1 text-2xl font-extrabold text-sand-900 md:text-3xl">${fresh ? 'سفارش شما ثبت شد!' : 'آخرین سفارش شما'}</h1>
      <p class="mx-auto mt-2 max-w-md text-[13px] leading-6 text-sand-500">${fresh ? 'از خرید شما سپاسگزاریم. این فقط یک شبیه‌سازی است؛ اطلاعاتی به سرور ارسال نشد و کالایی ارسال نمی‌شود.' : 'سبد خرید فعلی خالی است. این خلاصه آخرین سفارش نمایشی شماست.'}</p>
    </div>

    <section class="mt-7 overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-card">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sand-100 bg-sand-50/60 px-4 py-3.5 md:px-5">
        <div>
          <div class="text-[10px] text-sand-500">شماره سفارش</div>
          <div class="text-sm font-extrabold tracking-wide text-sand-900">${esc(order.number)}</div>
        </div>
        <div class="text-end">
          <div class="text-[10px] text-sand-500">تاریخ ثبت</div>
          <div class="text-xs font-medium text-sand-700">${esc(dateText)}</div>
        </div>
      </div>

      <div class="px-4 py-4 md:px-5">
        <ul class="space-y-3">
          ${order.items
            .map((it) => {
              const p = productById(it.id);
              return `<li class="flex items-center gap-3">
                ${p ? productImage(p, { className: 'size-12 shrink-0 rounded-lg border border-sand-100', imgClass: 'p-1' }) : '<span class="size-12 shrink-0 rounded-lg bg-sand-100"></span>'}
                <div class="min-w-0 flex-1">
                  <div class="truncate text-xs font-semibold text-sand-900">${esc(it.name)}</div>
                  <div class="truncate text-[10px] text-sand-500">${it.variant ? `${esc(it.variant)} · ` : ''}${faNum(it.qty)} عدد · ${money(it.price)}</div>
                </div>
                <div class="shrink-0 text-xs font-bold tabular text-sand-800">${money(it.price * it.qty).replace(' تومان', '')}<span class="text-[9px] font-medium text-sand-400"> تومان</span></div>
              </li>`;
            })
            .join('')}
        </ul>
      </div>

      <dl class="space-y-2.5 border-t border-sand-100 px-4 py-4 text-[13px] md:px-5">
        <div class="flex items-center justify-between gap-2"><dt class="text-sand-500">جمع کالاها (${faNum(itemCount)} عدد)</dt><dd class="tabular font-medium text-sand-900">${money(order.subtotal)}</dd></div>
        ${order.discount > 0 ? `<div class="flex items-center justify-between gap-2"><dt class="flex items-center gap-1.5 text-blush-600">${icon('percent', 'size-3.5')} تخفیف ${esc(order.promoCode)}</dt><dd class="tabular font-semibold text-blush-600">− ${money(order.discount)}</dd></div>` : ''}
        <div class="flex items-center justify-between gap-2"><dt class="text-sand-500">هزینه ارسال (${esc(order.shippingLabel)})</dt><dd class="tabular font-medium ${order.shipping === 0 ? 'text-success-600' : 'text-sand-900'}">${order.shipping === 0 ? 'رایگان' : money(order.shipping)}</dd></div>
        <div class="flex items-center justify-between gap-2 border-t border-sand-200 pt-3"><dt class="text-sm font-bold text-sand-900">مبلغ کل</dt><dd class="text-base font-extrabold tabular text-plum-800">${money(order.total)}</dd></div>
      </dl>

      <div class="grid gap-3 border-t border-sand-100 bg-sand-50/40 px-4 py-4 text-xs md:grid-cols-2 md:px-5">
        <div class="flex items-start gap-2">
          ${icon(order.paymentMethod === 'cash' ? 'banknote' : 'credit-card', 'size-4 mt-0.5 text-plum-600')}
          <div>
            <div class="font-semibold text-sand-800">${esc(order.paymentLabel)}</div>
            <div class="mt-0.5 text-[11px] leading-5 text-sand-500">${order.paymentMethod === 'cash' ? 'مبلغ هنگام تحویل دریافت می‌شود.' : 'پرداخت شبیه‌سازی شد؛ مبلغی از حساب شما کسر نشده است.'}</div>
          </div>
        </div>
        <div class="flex items-start gap-2">
          ${icon('map-pin', 'size-4 mt-0.5 text-plum-600')}
          <div class="min-w-0">
            <div class="font-semibold text-sand-800">${esc(order.customer.name)} — ${esc(order.customer.province)}، ${esc(order.customer.city)}</div>
            <div class="mt-0.5 text-[11px] leading-5 text-sand-500">${esc(order.customer.address)}${order.customer.postal ? ` — کد پستی ${esc(order.customer.postal)}` : ''}</div>
            <div class="mt-0.5 text-[11px] text-sand-500" dir="ltr">${esc(order.customer.mobile)}</div>
          </div>
        </div>
      </div>
    </section>

    <div class="mt-5 rounded-2xl bg-info-50 px-4 py-3 text-xs leading-6 text-info-700">${icon('info', 'size-4 -mt-0.5 inline-block')} این نسخه دموی فرانت‌اند است؛ سفارش‌ها فقط در حافظه مرورگر (localStorage) ذخیره می‌شوند و هیچ پیامکی ارسال نمی‌شود.</div>

    <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
      <a href="#/products" class="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-plum-700 px-7 text-sm font-bold text-white shadow-soft transition hover:bg-plum-800">${icon('grid', 'size-4')} ادامه خرید</a>
      <a href="#/" class="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-sand-300 bg-white px-7 text-sm font-semibold text-sand-800 transition hover:border-plum-300 hover:text-plum-800">${icon('home', 'size-4')} بازگشت به فروشگاه</a>
    </div>
  </div>`;
}
