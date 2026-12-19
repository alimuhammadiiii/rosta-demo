// Reusable dialogs for stock changes used by products, inventory and purchases pages.

import { button } from './primitives.js';
import { field, select } from './form.js';
import { productRow } from './product.js';
import { datePickerField, bindJalaliPicker, pickerValue } from './datepicker.js';
import { openModal, toast } from './overlay.js';
import { on } from '../core/dom.js';
import { num, toNumber, normalizeMobile, isValidMobile } from '../core/format.js';
import { adjustStock, saveCustomer } from '../core/actions.js';
import { brandById } from '../data/catalog.js';

/** Opens the "adjust stock" dialog for a product. */
export function openAdjustStock(store, product) {
  const m = openModal({
    title: 'تعدیل موجودی',
    size: 'xs',
    body: `<form class="space-y-4" data-adjust-form>
      <div class="overflow-hidden rounded-xl border border-sand-200">${productRow(product, { brandName: brandById(product.brandId)?.nameFa })}</div>
      ${select({
        label: 'نوع تغییر',
        name: 'kind',
        value: 'in',
        options: [
          { value: 'in', label: 'افزایش (خرید، مرجوعی، اصلاح شمارش)' },
          { value: 'out', label: 'کاهش (شکسته، مصرف ویترین، خطا)' },
        ],
      })}
      ${field({ label: 'تعداد', name: 'qty', value: '۱', inputmode: 'numeric', required: true, attrs: 'data-autofocus' })}
      ${field({ label: 'دلیل (اختیاری)', name: 'note', placeholder: 'مثلاً: کالای آسیب‌دیده' })}
    </form>`,
    footer: `${button({ label: 'انصراف', variant: 'outline', action: 'layer-close' })}${button({ label: 'ثبت تغییر', action: 'adjust-save', iconName: 'check' })}`,
  });
  on(m.wrap, 'click', '[data-action="adjust-save"]', () => {
    const form = m.body.querySelector('[data-adjust-form]');
    const qty = Math.round(toNumber(form.qty.value));
    if (!qty) return toast('تعداد معتبر وارد کنید', 'warning');
    const dir = form.kind.value === 'out' ? -1 : 1;
    const note = form.note.value.trim();
    adjustStock(store, { productId: product.id, delta: dir * qty, note: note || (dir > 0 ? 'افزایش دستی موجودی' : 'کاهش دستی موجودی') });
    m.close();
    toast(dir > 0 ? `${num(qty)} عدد به موجودی اضافه شد` : `${num(qty)} عدد از موجودی کم شد`, 'success');
  });
  return m;
}

/** Add / edit customer dialog. `customer` is null when adding. */
export function openCustomerForm(store, customer = null) {
  const m = openModal({
    title: customer ? 'ویرایش مشتری' : 'مشتری جدید',
    size: 'sm',
    body: `<form class="space-y-4" data-customer-form novalidate>
      ${field({ label: 'نام و نام خانوادگی', name: 'name', value: customer?.name ?? '', required: true, attrs: 'data-autofocus' })}
      ${field({ label: 'شماره موبایل', name: 'mobile', value: customer ? num(customer.mobile) : '', placeholder: '۰۹۱۲ ۳۴۵ ۶۷۸۹', inputmode: 'tel', required: true, hint: 'با پیش‌شماره ۰۹ و ۱۱ رقم' })}
      ${select({ label: 'جنسیت', name: 'gender', value: customer?.gender ?? 'f', options: [{ value: 'f', label: 'زن' }, { value: 'm', label: 'مرد' }] })}
      ${datePickerField({ label: 'تاریخ تولد (اختیاری)', name: 'birthDate', value: customer?.birthDate ?? null, hint: 'برای ارسال پیامک تبریک تولد' })}
      ${field({ label: 'توضیحات (اختیاری)', name: 'note', value: customer?.note ?? '' })}
    </form>`,
    footer: `${button({ label: 'انصراف', variant: 'outline', action: 'layer-close' })}${button({ label: customer ? 'ذخیره تغییرات' : 'افزودن مشتری', action: 'customer-save', iconName: 'check' })}`,
  });
  bindJalaliPicker(m.body);
  on(m.wrap, 'click', '[data-action="customer-save"]', () => {
    const f = m.body.querySelector('[data-customer-form]');
    const name = f.name.value.trim();
    const mobile = normalizeMobile(f.mobile.value);
    if (name.length < 3) return toast('نام مشتری را کامل وارد کنید', 'warning');
    if (!isValidMobile(mobile)) return toast('شماره موبایل معتبر نیست (۰۹xxxxxxxxx)', 'warning');
    if (store.get().customers.some((c) => normalizeMobile(c.mobile) === mobile && c.id !== customer?.id)) return toast('این شماره قبلاً ثبت شده است', 'warning');
    const birth = pickerValue(m.body, 'birthDate');
    saveCustomer(store, {
      ...(customer ?? { weight: 1, inactiveSince: null }),
      name,
      mobile,
      gender: f.gender.value,
      birthDate: birth ? birth.toISOString() : null,
      note: f.note.value.trim(),
    });
    m.close();
    toast(customer ? 'تغییرات مشتری ذخیره شد' : 'مشتری جدید اضافه شد', 'success');
  });
  return m;
}
