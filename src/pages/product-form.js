// Product form: create (#/products/new) and edit (#/products/:id/edit).

import { pageHeader, button, badge, card, notice, iconTile } from '../ui/primitives.js';
import { field, select, formGrid } from '../ui/form.js';
import { datePickerField, bindJalaliPicker, pickerValue } from '../ui/datepicker.js';
import { productImage, placeholderImage } from '../ui/product.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/overlay.js';
import { esc, on, bindActions } from '../core/dom.js';
import { num, toFa, toNumber, percent, uid } from '../core/format.js';
import { brands, categories, brandById, categoryById, ean13 } from '../data/catalog.js';
import { availableImages } from '../data/images.js';
import { saveProduct } from '../core/actions.js';
import { navigate } from '../core/router.js';
import { BASE_IMAGE_PATH } from '../data/images.js';
import { formatDate } from '../core/jalali.js';

const NUM = { inputmode: 'numeric', attrs: 'data-number' };

function setError(input, message) {
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  input.classList.toggle('border-danger-500', !!message);
  input.classList.toggle('border-sand-300', !message);
  let p = input.parentElement.querySelector('[data-error]');
  if (!p) {
    p = document.createElement('p');
    p.dataset.error = '';
    p.className = 'mt-1.5 text-xs text-danger-600';
    input.parentElement.appendChild(p);
  }
  p.textContent = message ?? '';
  return !!message;
}

function readImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 480;
        const ratio = Math.min(1, size / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(null);
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default {
  render({ store, root, params }) {
    const editId = params.id ? Number(params.id) : null;
    const existing = editId ? store.get().products.find((p) => p.id === editId) : null;
    if (editId && !existing) {
      root.innerHTML = `<div class="py-20 text-center text-sm text-sand-500">محصول موردنظر پیدا نشد. <a href="#/products" class="font-medium text-plum-700">بازگشت به محصولات</a></div>`;
      return {};
    }
    const isNew = !existing;
    const draft = {
      variants: existing?.variants ? [...existing.variants] : [],
      qty: existing?.variantStock ? { ...existing.variantStock } : {},
      imageSlug: existing?.imageSlug ?? (existing ? existing.slug : null),
      imageData: existing?.imageData ?? null,
    };

    root.innerHTML = `${pageHeader({
      title: isNew ? 'محصول جدید' : 'ویرایش محصول',
      subtitle: isNew ? 'اطلاعات پایه، قیمت، موجودی و تصویر محصول را وارد کنید' : existing.nameFa,
      back: isNew ? '#/products' : `#/products/${existing.id}`,
      actions: `${button({ label: 'انصراف', variant: 'outline', href: isNew ? '#/products' : `#/products/${existing.id}` })}${button({ label: isNew ? 'افزودن محصول' : 'ذخیره تغییرات', iconName: 'check', type: 'submit', attrs: 'form="product-form"' })}`,
    })}
    <form id="product-form" class="grid grid-cols-1 gap-4 lg:grid-cols-3" novalidate>
      <div class="space-y-4 lg:col-span-2">
        ${card({
          title: 'اطلاعات پایه',
          iconName: 'package',
          body: formGrid(`
            ${field({ label: 'نام محصول', name: 'nameFa', value: existing?.nameFa ?? '', placeholder: 'مثلاً سرم ویتامین C ده درصد', required: true, attrs: 'data-autofocus' })}
            ${field({ label: 'نام لاتین (اختیاری)', name: 'nameEn', value: existing?.nameEn ?? '', dir: 'ltr', placeholder: 'Vitamin C Serum' })}
            ${select({ label: 'برند', name: 'brandId', value: existing?.brandId ?? '', required: true, placeholder: 'انتخاب برند', options: brands.map((b) => ({ value: b.id, label: b.nameFa })) })}
            ${select({ label: 'دسته‌بندی', name: 'categoryId', value: existing?.categoryId ?? '', required: true, placeholder: 'انتخاب دسته', options: categories.map((c) => ({ value: c.id, label: c.name })) })}
            ${field({ label: 'حجم / وزن', name: 'size', value: existing?.size ?? '', placeholder: 'مثلاً ۳۰ میلی‌لیتر' })}
            ${field({ label: 'واحد شمارش', name: 'unit', value: existing?.unit ?? 'عدد' })}
            <div class="md:col-span-2">${field({ label: 'بارکد', name: 'barcode', value: existing?.barcode ?? '', dir: 'ltr', placeholder: '۱۳ رقم', attrs: 'data-number-keep', iconName: 'barcode' })}
              <button type="button" data-action="gen-barcode" class="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-plum-700 hover:text-plum-800">${icon('plus', 'size-3.5')}ساخت بارکد خودکار</button></div>
          `),
        })}
        ${card({
          title: 'قیمت‌گذاری',
          iconName: 'banknote',
          body: `${formGrid(`
            ${field({ label: 'قیمت خرید (تومان)', name: 'purchasePrice', value: existing ? num(existing.purchasePrice) : '', placeholder: '۰', required: true, ...NUM })}
            ${field({ label: 'قیمت فروش (تومان)', name: 'salePrice', value: existing ? num(existing.salePrice) : '', placeholder: '۰', required: true, ...NUM })}
          `)}
          <div class="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-sand-50 p-3 text-center" data-margin>
            ${['سود هر واحد', 'حاشیه سود', 'نسبت به خرید'].map((l, i) => `<div><div class="text-xs text-sand-500">${l}</div><div class="mt-1 text-sm font-bold tabular text-sand-900" data-margin-${i}>—</div></div>`).join('')}
          </div>`,
        })}
        ${card({
          title: 'موجودی و تاریخ انقضا',
          iconName: 'archive',
          body: `<div data-stock-fields>${formGrid(`
            <div data-stock-main>${field({ label: 'تعداد موجودی', name: 'stock', value: existing ? num(existing.stock) : '۰', required: true, ...NUM })}</div>
            ${field({ label: 'حداقل موجودی (هشدار)', name: 'minStock', value: existing ? num(existing.minStock) : '۵', required: true, ...NUM })}
            ${datePickerField({ label: 'تاریخ انقضا (شمسی)', name: 'expiry', value: existing?.expiry ?? null, hint: 'برای دریافت هشدار نزدیک انقضا' })}
            <div class="self-end pb-0.5 text-xs leading-5 text-sand-500" data-expiry-hint></div>
          `)}</div>
          <div class="mt-4 border-t border-sand-100 pt-4">
            <div class="mb-2 flex items-center justify-between"><span class="text-sm font-semibold text-sand-900">تنوع محصول</span><span class="text-xs text-sand-500">رنگ، سایز، مدل…</span></div>
            <div class="flex flex-wrap items-center gap-2" data-variants></div>
            <div class="mt-2 flex gap-2">
              <input type="text" name="variantInput" placeholder="مثلاً قرمز کلاسیک" class="h-11 flex-1 rounded-lg border border-sand-300 bg-white px-3 text-sm focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none" />
              ${button({ label: 'افزودن', variant: 'secondary', action: 'add-variant', iconName: 'plus' })}
            </div>
          </div>`,
        })}
      </div>
      <div class="space-y-4">
        ${card({
          title: 'تصویر محصول',
          iconName: 'image',
          body: `<div class="relative mx-auto flex aspect-square w-full max-w-56 items-center justify-center overflow-hidden rounded-xl border border-sand-200 bg-white" data-preview>
              <img alt="پیش‌نمایش" class="size-full object-contain p-2" />
              ${draft.imageData ? `<button type="button" data-action="remove-image" class="absolute top-2 start-2 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-sand-700 shadow-soft hover:bg-white" aria-label="حذف تصویر">${icon('x', 'size-4')}</button>` : ''}
            </div>
            <label class="mt-3 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-sand-300 text-sm font-medium text-sand-700 transition hover:border-plum-400 hover:bg-plum-50/50 hover:text-plum-700">
              ${icon('download', 'size-[18px]')}بارگذاری عکس از دستگاه<input type="file" accept="image/*" class="hidden" data-upload />
            </label>
            <div class="mt-4"><div class="mb-2 text-xs font-semibold text-sand-500">انتخاب از کتابخانه تصاویر</div>
              <div class="grid grid-cols-4 gap-2" data-library>${[...availableImages]
                .map((slug) => `<button type="button" data-img="${slug}" aria-pressed="${draft.imageSlug === slug}" class="aspect-square overflow-hidden rounded-lg border bg-white transition cursor-pointer ${draft.imageSlug === slug ? 'border-plum-700 ring-2 ring-plum-500/25' : 'border-sand-200 hover:border-plum-300'}"><img src="${BASE_IMAGE_PATH}${slug}.jpg" alt="" loading="lazy" class="size-full object-contain p-1" /></button>`)
                .join('')}</div>
            </div>`,
        })}
        ${card({ title: 'خلاصه', iconName: 'info', body: '<dl class="divide-y divide-sand-100 text-sm" data-summary></dl>' })}
      </div>
    </form>`;

    const form = root.querySelector('#product-form');
    bindJalaliPicker(form, { onChange: () => updateSummary() });

    /* ── live helpers ── */
    const q = (name) => form.querySelector(`[name="${name}"]`);
    const moneyFmt = (v) => `${num(v)} تومان`;

    const updateMargin = () => {
      const purchase = toNumber(q('purchasePrice').value);
      const sale = toNumber(q('salePrice').value);
      const box = form.querySelector('[data-margin]');
      const cells = box.querySelectorAll('[data-margin-0],[data-margin-1],[data-margin-2]');
      if (sale > 0 && purchase >= 0) {
        cells[0].textContent = moneyFmt(Math.max(0, sale - purchase));
        cells[1].textContent = percent(((sale - purchase) / sale) * 100, true);
        cells[2].textContent = purchase ? `+${percent(((sale - purchase) / purchase) * 100, true)}` : '—';
      } else [...cells].forEach((c) => (c.textContent = '—'));
    };

    const updateExpiryHint = () => {
      const value = pickerValue(form, 'expiry');
      const hint = form.querySelector('[data-expiry-hint]');
      if (!value) return (hint.textContent = '');
      const days = Math.round((value.getTime() - Date.now()) / 86400000);
      hint.innerHTML = days < 0 ? badge('تاریخ گذشته است', 'danger') : days <= 90 ? badge(`${num(days)} روز مانده`, 'warning') : badge(`${num(days)} روز مانده`, 'success');
    };

    const totalStock = () => (draft.variants.length ? draft.variants.reduce((a, v) => a + (toNumber(draft.qty[v]) || 0), 0) : toNumber(q('stock')?.value ?? 0));

    const renderVariants = () => {
      const host = form.querySelector('[data-variants]');
      const main = form.querySelector('[data-stock-main]');
      if (!draft.variants.length) {
        host.innerHTML = '<span class="text-xs text-sand-500">تنوعی تعریف نشده است؛ موجودی برای کل محصول ثبت می‌شود.</span>';
        main?.classList.remove('hidden');
        return;
      }
      main?.classList.add('hidden');
      host.innerHTML = draft.variants
        .map(
          (v, i) => `<div class="flex items-center gap-2 rounded-lg border border-sand-200 bg-white p-2 ps-3">
            <span class="text-sm font-medium text-sand-900">${esc(v)}</span>
            <span class="text-xs text-sand-400">موجودی</span>
            <input type="text" inputmode="numeric" value="${toFa(draft.qty[v] ?? 0)}" data-vq="${i}" class="h-9 w-20 rounded-md border border-sand-300 px-2 text-center text-sm tabular focus:border-plum-500 focus:ring-2 focus:ring-plum-500/15 focus:outline-none" />
            <button type="button" data-action="remove-variant" data-index="${i}" class="flex size-8 cursor-pointer items-center justify-center rounded-full text-sand-400 hover:bg-danger-50 hover:text-danger-600" aria-label="حذف تنوع">${icon('x', 'size-4')}</button>
          </div>`
        )
        .join('');
    };

    const updatePreview = () => {
      const img = form.querySelector('[data-preview] img');
      img.src = draft.imageData || (draft.imageSlug ? productImage({ slug: draft.imageSlug }) : placeholderImage());
      form.querySelectorAll('[data-img]').forEach((b) => {
        const on = !draft.imageData && b.dataset.img === draft.imageSlug;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('border-plum-700', on);
        b.classList.toggle('ring-2', on);
        b.classList.toggle('ring-plum-500/25', on);
        b.classList.toggle('border-sand-200', !on);
      });
    };

    const updateSummary = () => {
      const dl = form.querySelector('[data-summary]');
      const row = (k, v) => `<div class="flex items-center justify-between gap-3 py-2"><dt class="text-sand-500">${k}</dt><dd class="min-w-0 truncate text-end font-medium text-sand-900">${v ?? '—'}</dd></div>`;
      const sale = toNumber(q('salePrice').value);
      dl.innerHTML =
        row('نام', esc(q('nameFa').value) || '—') +
        row('برند', esc(brandById(q('brandId').value)?.nameFa)) +
        row('دسته', esc(categoryById(q('categoryId').value)?.name)) +
        row('قیمت فروش', sale ? moneyFmt(sale) : '—') +
        row('موجودی', `${num(totalStock())} ${esc(q('unit').value || 'عدد')}`) +
        row('تنوع', draft.variants.length ? `${num(draft.variants.length)} گزینه` : 'ندارد') +
        row('انقضا', pickerValue(form, 'expiry') ? formatDate(pickerValue(form, 'expiry')) : '—');
      updateExpiryHint();
    };

    /* ── events ── */
    form.addEventListener('input', (e) => {
      if (e.target.matches('[name="purchasePrice"],[name="salePrice"]')) updateMargin();
      if (e.target.matches('[name="nameFa"],[name="brandId"],[name="categoryId"],[name="unit"],[name="stock"]')) updateSummary();
      if (e.target.matches('[data-vq]')) {
        const i = Number(e.target.dataset.vq);
        draft.qty[draft.variants[i]] = Math.max(0, Math.round(toNumber(e.target.value)));
        updateSummary();
      }
      if (e.target.hasAttribute('aria-invalid')) setError(e.target, '');
    });
    form.addEventListener('change', (e) => {
      if (e.target.matches('select')) updateSummary();
      if (e.target.matches('[data-upload]')) {
        const file = e.target.files?.[0];
        if (!file) return;
        readImage(file).then((data) => {
          if (!data) return toast('خواندن تصویر ممکن نشد', 'error');
          draft.imageData = data;
          updatePreview();
          toast('تصویر محصول ثبت شد', 'success');
        });
      }
    });
    form.addEventListener('focusout', (e) => {
      if (e.target.matches('[data-number]') && toNumber(e.target.value) > 0) e.target.value = num(toNumber(e.target.value));
      updateMargin();
    });

    on(form, 'click', '[data-img]', (e, t) => {
      draft.imageSlug = t.dataset.img;
      draft.imageData = null;
      updatePreview();
    });
    on(form, 'keydown', '[name="variantInput"]', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addVariant();
      }
    });
    const addVariant = () => {
      const input = q('variantInput');
      const name = input.value.trim();
      if (!name) return;
      if (draft.variants.includes(name)) return toast('این تنوع قبلاً اضافه شده است', 'warning');
      draft.variants.push(name);
      draft.qty[name] = draft.qty[name] ?? 0;
      input.value = '';
      renderVariants();
      updateSummary();
    };

    const unbind = bindActions(document.getElementById('app'), {
      'add-variant': addVariant,
      'remove-variant': (e, t) => {
        const i = Number(t.dataset.index);
        draft.variants.splice(i, 1);
        renderVariants();
        updateSummary();
      },
      'remove-image': () => {
        draft.imageData = null;
        draft.imageSlug = null;
        updatePreview();
      },
      'gen-barcode': () => {
        const body = `626${String(Math.floor(100000000 + Math.random() * 899999999)).slice(0, 9)}`;
        q('barcode').value = ean13(body);
        toast('بارکد جدید ساخته شد', 'success');
      },
    });

    /* ── submit ── */
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let bad = false;
      const check = (input, ok, msg) => {
        const has = setError(input, ok ? '' : msg);
        if (has) bad = true;
      };
      const purchase = toNumber(q('purchasePrice').value);
      const sale = toNumber(q('salePrice').value);
      check(q('nameFa'), q('nameFa').value.trim().length >= 2, 'نام محصول را وارد کنید');
      check(q('brandId'), !!q('brandId').value, 'برند را انتخاب کنید');
      check(q('categoryId'), !!q('categoryId').value, 'دسته‌بندی را انتخاب کنید');
      check(q('salePrice'), sale > 0, 'قیمت فروش را وارد کنید');
      check(q('purchasePrice'), purchase >= 0 && purchase <= sale, purchase > sale ? 'قیمت خرید بیشتر از قیمت فروش است' : 'قیمت خرید را وارد کنید');
      check(q('minStock'), toNumber(q('minStock').value) >= 0, 'مقدار معتبر وارد کنید');
      const barcode = q('barcode').value.trim();
      if (barcode) {
        const dup = store.get().products.find((p) => p.barcode === barcode && p.id !== editId);
        check(q('barcode'), !dup, 'این بارکد قبلاً برای محصول دیگری ثبت شده است');
      }
      if (bad) {
        form.querySelector('[aria-invalid="true"]')?.focus();
        form.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return toast('لطفاً خطاهای فرم را برطرف کنید', 'warning');
      }

      const stock = totalStock();
      const variantStock = draft.variants.length ? Object.fromEntries(draft.variants.map((v) => [v, toNumber(draft.qty[v]) || 0])) : null;
      const brand = brandById(q('brandId').value);
      const data = {
        ...(existing ?? {}),
        nameFa: q('nameFa').value.trim(),
        nameEn: q('nameEn').value.trim(),
        brandId: q('brandId').value,
        categoryId: q('categoryId').value,
        size: q('size').value.trim(),
        unit: q('unit').value.trim() || 'عدد',
        barcode,
        purchasePrice: purchase,
        salePrice: sale,
        minStock: Math.max(0, toNumber(q('minStock').value)),
        stock,
        expiry: pickerValue(form, 'expiry')?.toISOString() ?? null,
        variants: [...draft.variants],
        variantStock,
        imageSlug: draft.imageSlug,
        imageData: draft.imageData,
        slug: existing?.slug ?? (draft.imageSlug && !draft.imageData ? draft.imageSlug : `custom-${uid('p')}`),
        supplierId: existing?.supplierId ?? brand?.supplierId ?? null,
        popularity: existing?.popularity ?? 3,
      };
      const saved = saveProduct(store, data);
      toast(isNew ? 'محصول جدید اضافه شد' : 'تغییرات محصول ذخیره شد', 'success');
      navigate(`#/products/${saved.id}`);
    });

    renderVariants();
    updateMargin();
    updatePreview();
    updateSummary();
    return { cleanup: unbind };
  },
};
