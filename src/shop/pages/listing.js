// Product listing + search + filters. Used for #/products (with optional ?q) and #/search.
// Filtering and sorting happen in place; the URL query is updated with replaceState.

import { esc } from '../../core/dom.js';
import { num, toFa, toNumber, matchesSearch, moneyShort, normalizeSearch } from '../../core/format.js';
import { icon } from '../../ui/icons.js';
import { openModal, toast } from '../../ui/overlay.js';
import { emptyState } from '../../ui/primitives.js';
import { products, categories, brands, categoryById, brandById, categoryCount } from '../data.js';
import { productCard, breadcrumbs } from '../components.js';

const SORTS = [
  { value: 'popular', label: 'پرفروش‌ترین' },
  { value: 'newest', label: 'جدیدترین' },
  { value: 'price-asc', label: 'ارزان‌ترین' },
  { value: 'price-desc', label: 'گران‌ترین' },
  { value: 'discount', label: 'بیشترین تخفیف' },
  { value: 'rating', label: 'بالاترین امتیاز' },
];

const TRENDING = ['ضدآفتاب', 'سرم ویتامین C', 'رژ لب مات', 'شامپو', 'ادوپرفیوم', 'اسفنج آرایشی', 'کرم دور چشم', 'ست هدیه'];

const SORTERS = {
  popular: (a, b) => b.sold - a.sold,
  newest: (a, b) => Number(b.isNew) - Number(a.isNew) || products.indexOf(a) - products.indexOf(b),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  discount: (a, b) => b.discount - a.discount || b.sold - a.sold,
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
};

function readQuery(query) {
  return {
    q: String(query.q ?? '').trim(),
    // Unknown ids in a shared/stale URL are dropped instead of yielding an empty list.
    cats: String(query.cat ?? '').split(',').filter((id) => categoryById(id)),
    brands: String(query.brand ?? '').split(',').filter((id) => brandById(id)),
    sale: query.sale === '1',
    stock: query.stock === '1',
    rating: Number(query.rating) > 0 ? Number(query.rating) : 0,
    min: Number(query.min) > 0 ? Number(query.min) : 0,
    max: Number(query.max) > 0 ? Number(query.max) : 0,
    sort: SORTS.some((s) => s.value === query.sort) ? query.sort : 'popular',
  };
}

function filterList(state) {
  const q = normalizeSearch(state.q);
  const list = products.filter((p) => {
    if (q && !matchesSearch(q, p.name, p.nameEn, p.brand, p.brandEn, p.short, categoryById(p.categoryId)?.name, categoryById(p.categoryId)?.blurb)) return false;
    if (state.cats.length && !state.cats.includes(p.categoryId)) return false;
    if (state.brands.length && !state.brands.includes(p.brandId)) return false;
    if (state.sale && !(p.oldPrice && p.discount > 0)) return false;
    if (state.stock && !p.inStock) return false;
    if (state.rating && p.rating < state.rating) return false;
    if (state.min && p.price < state.min) return false;
    if (state.max && p.price > state.max) return false;
    return true;
  });
  return list.sort(SORTERS[state.sort] ?? SORTERS.popular);
}

function pageTitle(state, path) {
  if (state.q) return `نتایج «${state.q}»`;
  if (state.cats.length === 1) return categoryById(state.cats[0])?.name ?? 'محصولات';
  if (state.brands.length === 1 && !state.cats.length) return brandById(state.brands[0])?.nameFa ?? 'محصولات';
  if (state.sale && !state.cats.length) return 'پیشنهادهای ویژه';
  if (path === '/search') return 'جست‌وجو';
  return 'همه محصولات';
}

function filterFormHtml(state, idPrefix = 'd') {
  const radio = (value, label) => `<label class="cursor-pointer">
    <input type="radio" name="rating" value="${value}" class="peer sr-only" ${state.rating === Number(value) ? 'checked' : ''} />
    <span class="inline-flex h-9 items-center rounded-full border border-sand-200 bg-white px-3.5 text-xs font-medium text-sand-600 transition peer-checked:border-plum-700 peer-checked:bg-plum-700 peer-checked:text-white">${label}</span>
  </label>`;
  return `<form data-filter-form="${idPrefix}" class="space-y-5" novalidate>
    <fieldset>
      <legend class="mb-2 text-xs font-bold text-sand-900">دسته‌بندی</legend>
      <div class="space-y-0.5">
        ${categories
          .map(
            (c) => `<label class="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13px] text-sand-700 transition hover:bg-sand-50">
              <span class="flex min-w-0 items-center gap-2"><input type="checkbox" name="cat" value="${c.id}" ${state.cats.includes(c.id) ? 'checked' : ''} class="size-4 shrink-0 cursor-pointer accent-plum-700" /><span class="truncate">${esc(c.name)}</span></span>
              <span class="shrink-0 text-[11px] text-sand-400">${num(categoryCount(c.id))}</span>
            </label>`
          )
          .join('')}
      </div>
    </fieldset>
    <fieldset>
      <legend class="mb-2 text-xs font-bold text-sand-900">برند</legend>
      <div class="max-h-44 space-y-0.5 overflow-y-auto pe-1 sm:max-h-52">
        ${brands
          .map(
            (b) => `<label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-sand-700 transition hover:bg-sand-50">
              <input type="checkbox" name="brand" value="${b.id}" ${state.brands.includes(b.id) ? 'checked' : ''} class="size-4 shrink-0 cursor-pointer accent-plum-700" />
              <span class="truncate">${esc(b.nameFa)}</span>
            </label>`
          )
          .join('')}
      </div>
    </fieldset>
    <fieldset>
      <legend class="mb-2 text-xs font-bold text-sand-900">محدوده قیمت <span class="font-normal text-sand-400">(تومان)</span></legend>
      <div class="grid grid-cols-2 gap-2">
        <input name="min" inputmode="numeric" value="${state.min ? num(state.min) : ''}" placeholder="از" aria-label="حداقل قیمت" class="h-10 w-full rounded-lg border border-sand-300 bg-white px-3 text-sm tabular text-sand-900 placeholder:text-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/10 focus:outline-none" />
        <input name="max" inputmode="numeric" value="${state.max ? num(state.max) : ''}" placeholder="تا" aria-label="حداکثر قیمت" class="h-10 w-full rounded-lg border border-sand-300 bg-white px-3 text-sm tabular text-sand-900 placeholder:text-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/10 focus:outline-none" />
      </div>
    </fieldset>
    <fieldset>
      <legend class="mb-2 text-xs font-bold text-sand-900">حداقل امتیاز</legend>
      <div class="flex flex-wrap gap-1.5">
        ${radio('0', 'همه')}${radio('4', '۴ به بالا')}${radio('4.5', '۴٫۵ به بالا')}
      </div>
    </fieldset>
    <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-blush-50/70 px-3.5 py-3 text-[13px] font-medium text-sand-800">
      <span class="flex items-center gap-2">${icon('percent', 'size-4 text-blush-600')} فقط کالاهای تخفیف‌دار</span>
      <input type="checkbox" name="sale" value="1" ${state.sale ? 'checked' : ''} class="size-5 cursor-pointer accent-blush-500" />
    </label>
    <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-success-50/70 px-3.5 py-3 text-[13px] font-medium text-sand-800">
      <span class="flex items-center gap-2">${icon('circle-check', 'size-4 text-success-600')} فقط کالاهای موجود</span>
      <input type="checkbox" name="stock" value="1" ${state.stock ? 'checked' : ''} class="size-5 cursor-pointer accent-success-600" />
    </label>
  </form>`;
}

function readForm(form) {
  const fd = new FormData(form);
  const min = toNumber(fd.get('min'));
  const max = toNumber(fd.get('max'));
  return {
    cats: fd.getAll('cat').map(String),
    brands: fd.getAll('brand').map(String),
    min: min > 0 ? min : 0,
    max: max > 0 ? max : 0,
    rating: Number(fd.get('rating')) || 0,
    sale: fd.get('sale') === '1',
    stock: fd.get('stock') === '1',
  };
}

function activeChips(state) {
  const chips = [];
  if (state.q) chips.push({ key: 'q', label: `جست‌وجو: ${state.q}` });
  state.cats.forEach((id) => chips.push({ key: 'cat', value: id, label: categoryById(id)?.name ?? id }));
  state.brands.forEach((id) => chips.push({ key: 'brand', value: id, label: brandById(id)?.nameFa ?? id }));
  if (state.sale) chips.push({ key: 'sale', label: 'تخفیف‌دار' });
  if (state.stock) chips.push({ key: 'stock', label: 'فقط موجود' });
  if (state.rating) chips.push({ key: 'rating', label: `امتیاز ${toFa(state.rating)} به بالا` });
  if (state.min) chips.push({ key: 'min', label: `از ${moneyShort(state.min)}` });
  if (state.max) chips.push({ key: 'max', label: `تا ${moneyShort(state.max)}` });
  return chips;
}

const filterCount = (s) => s.cats.length + s.brands.length + (s.sale ? 1 : 0) + (s.stock ? 1 : 0) + (s.rating ? 1 : 0) + (s.min || s.max ? 1 : 0);

export default {
  render({ root, query, path }) {
    const state = readQuery(query);
    const title = pageTitle(state, path);
    const isSearch = path === '/search';

    root.innerHTML = `<div class="mx-auto max-w-[1320px] px-4 pb-12 pt-3 md:px-6 md:pt-6 lg:px-8">
      <div class="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-8">

        <!-- Desktop filters -->
        <aside class="hidden lg:block">
          <div class="sticky top-24 max-h-[calc(100dvh-7.5rem)] overflow-y-auto rounded-2xl border border-sand-200 bg-white p-4 shadow-soft">
            <div class="mb-4 flex items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-sm font-bold text-sand-900">${icon('sliders', 'size-4 text-plum-600')} فیلترها</h2>
              <button type="button" data-action="clear-filters" class="cursor-pointer text-[11px] font-medium text-plum-700 hover:text-plum-900">پاک کردن همه</button>
            </div>
            ${filterFormHtml(state, 'd')}
            <button type="button" data-filter-apply="d" class="mt-5 hidden h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-plum-700 text-xs font-semibold text-white transition hover:bg-plum-800">اعمال فیلتر</button>
          </div>
        </aside>

        <div class="min-w-0">
          <!-- Mobile header -->
          <div class="flex items-center gap-2 md:hidden">
            <a href="#/" class="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-sand-200 bg-white text-sand-700 shadow-soft" aria-label="بازگشت به خانه">${icon('arrow-right', 'size-5')}</a>
            <div class="min-w-0 flex-1">
              <h1 class="truncate text-base font-extrabold text-sand-900">${esc(title)}</h1>
              <p class="text-[11px] text-sand-500" data-count></p>
            </div>
          </div>

          <!-- Desktop heading -->
          <div class="hidden md:block">
            ${breadcrumbs([{ label: 'خانه', href: '#/' }, { label: 'دسته‌بندی‌ها', href: '#/categories' }, { label: title }])}
            <div class="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 class="text-2xl font-extrabold text-sand-900">${esc(title)}</h1>
                <p class="mt-1 text-sm text-sand-500" data-count></p>
              </div>
              <label class="flex items-center gap-2 text-xs text-sand-500">مرتب‌سازی:
                <span class="relative">
                  <select data-sort-select aria-label="مرتب‌سازی محصولات" class="h-10 cursor-pointer appearance-none rounded-full border border-sand-200 bg-white pe-9 ps-4 text-xs font-medium text-sand-800 shadow-soft focus:border-plum-500 focus:outline-none">
                    ${SORTS.map((s) => `<option value="${s.value}" ${state.sort === s.value ? 'selected' : ''}>${s.label}</option>`).join('')}
                  </select>
                  <span class="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sand-400">${icon('chevron-down', 'size-3.5')}</span>
                </span>
              </label>
            </div>
          </div>

          <!-- Search + filter button (mobile) / search (desktop) -->
          <div class="mt-3 flex items-center gap-2 md:mt-5">
            <div class="relative min-w-0 flex-1">
              <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-4 text-sand-400">${icon('search', 'size-[18px]')}</span>
              <input data-search-input type="search" value="${esc(state.q)}" placeholder="${isSearch ? 'نام محصول، برند یا دسته…' : 'جست‌وجو در این لیست…'}" aria-label="جست‌وجو در محصولات" autocomplete="off" class="h-12 w-full rounded-full border border-sand-200 bg-white pe-11 ps-11 text-sm text-sand-900 shadow-soft transition placeholder:text-sand-400 focus:border-plum-400 focus:ring-4 focus:ring-plum-500/10 focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
              <button type="button" data-action="clear-search" class="absolute inset-y-0 end-0 hidden w-11 cursor-pointer items-center justify-center text-sand-400 hover:text-sand-700" aria-label="پاک کردن جست‌وجو">${icon('x', 'size-4')}</button>
            </div>
            <button type="button" data-action="open-filters" class="relative inline-flex h-12 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-plum-700 px-4 text-xs font-semibold text-white shadow-soft transition active:scale-95 lg:hidden" aria-label="فیلترها">
              ${icon('sliders', 'size-4')}<span class="hidden min-[380px]:inline">فیلترها</span>
              <span data-filter-count class="absolute -top-1 -end-1 hidden min-w-5 items-center justify-center rounded-full bg-blush-500 px-1 text-[10px] leading-5 font-bold text-white">۰</span>
            </button>
          </div>

          ${isSearch ? `<div data-suggest class="mt-3 flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] text-sand-400">جست‌وجوهای پرطرفدار:</span>
            ${TRENDING.map((t) => `<button type="button" data-suggest-term="${esc(t)}" class="cursor-pointer rounded-full border border-sand-200 bg-white px-2.5 py-1 text-[11px] text-sand-600 transition hover:border-plum-200 hover:text-plum-700">${esc(t)}</button>`).join('')}
          </div>` : ''}

          <!-- Sort chips (mobile) -->
          <div data-sort-chips class="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:hidden"></div>

          <!-- Active filter chips -->
          <div data-active-chips class="mt-3 flex flex-wrap items-center gap-1.5"></div>

          <!-- Results -->
          <div data-results class="mt-4"></div>
        </div>
      </div>
    </div>`;

    const resultsEl = root.querySelector('[data-results]');
    const countEls = root.querySelectorAll('[data-count]');
    const chipsEl = root.querySelector('[data-active-chips]');
    const sortChipsEl = root.querySelector('[data-sort-chips]');
    const filterCountEl = root.querySelector('[data-filter-count]');
    const searchInput = root.querySelector('[data-search-input]');
    const clearSearchBtn = root.querySelector('[data-action="clear-search"]');
    const suggestEl = root.querySelector('[data-suggest]');
    const sidebarForm = root.querySelector('[data-filter-form="d"]');
    const sortSelect = root.querySelector('[data-sort-select]');

    /* ── URL sync ── */
    function pushUrl() {
      const q = {};
      if (state.q) q.q = state.q;
      if (state.cats.length) q.cat = state.cats.join(',');
      if (state.brands.length) q.brand = state.brands.join(',');
      if (state.sale) q.sale = '1';
      if (state.stock) q.stock = '1';
      if (state.rating) q.rating = String(state.rating);
      if (state.min) q.min = String(state.min);
      if (state.max) q.max = String(state.max);
      if (state.sort !== 'popular') q.sort = state.sort;
      const qs = new URLSearchParams(q).toString();
      history.replaceState(null, '', `#${path}${qs ? `?${qs}` : ''}`);
    }

    /* ── Sync form controls from state ── */
    function syncSidebar() {
      if (!sidebarForm) return;
      sidebarForm.querySelectorAll('input[name="cat"]').forEach((i) => (i.checked = state.cats.includes(i.value)));
      sidebarForm.querySelectorAll('input[name="brand"]').forEach((i) => (i.checked = state.brands.includes(i.value)));
      sidebarForm.querySelectorAll('input[name="rating"]').forEach((i) => (i.checked = Number(i.value) === state.rating));
      const min = sidebarForm.querySelector('input[name="min"]');
      const max = sidebarForm.querySelector('input[name="max"]');
      const sale = sidebarForm.querySelector('input[name="sale"]');
      const stock = sidebarForm.querySelector('input[name="stock"]');
      // don't overwrite a field the user is typing in
      if (document.activeElement !== min) min.value = state.min ? num(state.min) : '';
      if (document.activeElement !== max) max.value = state.max ? num(state.max) : '';
      sale.checked = state.sale;
      if (stock) stock.checked = state.stock;
      if (sortSelect) sortSelect.value = state.sort;
    }

    /* ── Render dynamic parts ── */
    function refresh() {
      const list = filterList(state);

      resultsEl.innerHTML = list.length
        ? `<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 xl:grid-cols-4">${list.map((p) => productCard(p)).join('')}</div>
           <p class="mt-8 text-center text-[11px] text-sand-400">${icon('shield', 'size-3.5 -mt-0.5 inline-block')} همه محصولات آوینا اصل و دارای ضمانت بازگشت ۷ روزه هستند.</p>`
        : emptyState({
            iconName: 'search',
            title: 'محصولی با این فیلترها پیدا نشد',
            text: 'عبارت جست‌وجو را کوتاه‌تر کن یا فیلترها را پاک کن تا همه محصولات را ببینی.',
            action: `<button type="button" data-action="clear-filters" class="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-plum-700 px-6 text-sm font-semibold text-white transition hover:bg-plum-800">${icon('refresh', 'size-4')} پاک کردن فیلترها</button>`,
          });

      countEls.forEach((el) => {
        el.textContent = state.q || filterCount(state) ? `${num(list.length)} محصول پیدا شد` : `${num(list.length)} محصول موجود`;
      });

      sortChipsEl.innerHTML = SORTS.map(
        (s) =>
          `<button type="button" data-sort="${s.value}" class="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full px-3.5 text-xs font-medium transition ${state.sort === s.value ? 'bg-plum-800 text-white shadow-soft' : 'border border-sand-200 bg-white text-sand-600 hover:border-plum-200 hover:text-plum-700'}">${s.label}</button>`
      ).join('');

      const chips = activeChips(state);
      chipsEl.innerHTML = chips.length
        ? `${chips
            .map(
              (c) =>
                `<button type="button" data-action="remove-filter" data-key="${c.key}" ${c.value ? `data-value="${esc(c.value)}"` : ''} class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-plum-50 px-3 text-xs font-medium text-plum-800 transition hover:bg-plum-100">${esc(c.label)}${icon('x', 'size-3.5')}</button>`
            )
            .join('')}
           <button type="button" data-action="clear-filters" class="cursor-pointer px-1.5 text-[11px] font-medium text-sand-500 underline-offset-4 hover:text-plum-700 hover:underline">پاک کردن همه</button>`
        : '';

      const fc = filterCount(state);
      if (filterCountEl) {
        filterCountEl.textContent = toFa(fc);
        filterCountEl.classList.toggle('hidden', fc === 0);
        filterCountEl.classList.toggle('inline-flex', fc > 0);
      }

      clearSearchBtn.classList.toggle('hidden', !state.q);
      if (suggestEl) suggestEl.classList.toggle('hidden', !!state.q || fc > 0);
      if (searchInput.value !== state.q && document.activeElement !== searchInput) searchInput.value = state.q;

      syncSidebar();
      pushUrl();
    }

    function setFilters(next) {
      Object.assign(state, next);
      refresh();
    }

    function clearAll() {
      Object.assign(state, { q: '', cats: [], brands: [], sale: false, stock: false, rating: 0, min: 0, max: 0 });
      searchInput.value = '';
      refresh();
    }

    /* ── Search ── */
    let debounce = 0;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounce);
      const value = searchInput.value;
      debounce = setTimeout(() => {
        state.q = value.trim();
        refresh();
      }, 180);
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(debounce);
        state.q = searchInput.value.trim();
        refresh();
        searchInput.blur();
      }
    });

    /* ── Sidebar form: live apply ── */
    let sidebarTimer = 0;
    sidebarForm?.addEventListener('change', () => {
      setFilters(readForm(sidebarForm));
    });
    sidebarForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      setFilters(readForm(sidebarForm));
    });
    sidebarForm?.addEventListener('input', (e) => {
      if (e.target.name !== 'min' && e.target.name !== 'max') return;
      clearTimeout(sidebarTimer);
      sidebarTimer = setTimeout(() => {
        const parsed = readForm(sidebarForm);
        state.min = parsed.min;
        state.max = parsed.max;
        refresh();
      }, 500);
    });

    sortSelect?.addEventListener('change', () => {
      state.sort = sortSelect.value;
      refresh();
    });

    /* ── Delegated clicks (scoped to this render's wrapper, replaced on navigation) ── */
    const scope = root.firstElementChild;
    scope.addEventListener('click', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;

      const sortBtn = t.closest('[data-sort]');
      if (sortBtn) {
        state.sort = sortBtn.dataset.sort;
        refresh();
        return;
      }

      const suggest = t.closest('[data-suggest-term]');
      if (suggest) {
        state.q = suggest.dataset.suggestTerm;
        searchInput.value = state.q;
        refresh();
        resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const remove = t.closest('[data-action="remove-filter"]');
      if (remove) {
        const { key, value } = remove.dataset;
        if (key === 'q') { state.q = ''; searchInput.value = ''; }
        else if (key === 'cat') state.cats = state.cats.filter((x) => x !== value);
        else if (key === 'brand') state.brands = state.brands.filter((x) => x !== value);
        else if (key === 'sale') state.sale = false;
        else if (key === 'stock') state.stock = false;
        else if (key === 'rating') state.rating = 0;
        else if (key === 'min') state.min = 0;
        else if (key === 'max') state.max = 0;
        refresh();
        return;
      }

      if (t.closest('[data-action="clear-search"]')) {
        state.q = '';
        searchInput.value = '';
        refresh();
        searchInput.focus();
        return;
      }

      if (t.closest('[data-action="clear-filters"]')) {
        clearAll();
        return;
      }

      if (t.closest('[data-action="open-filters"]')) {
        openFilters();
        return;
      }

      const applySidebar = t.closest('[data-filter-apply="d"]');
      if (applySidebar) setFilters(readForm(sidebarForm));
    });

    /* ── Mobile filter sheet ── */
    function openFilters() {
      const modal = openModal({
        title: 'فیلتر کردن محصولات',
        size: 'md',
        body: filterFormHtml(state, 'm'),
        footer: `<button type="button" data-sheet-clear class="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-sand-300 bg-white px-4 text-sm font-medium text-sand-700 transition hover:bg-sand-50">پاک کردن</button>
          <button type="button" data-sheet-apply class="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-plum-700 px-5 text-sm font-semibold text-white transition hover:bg-plum-800 sm:flex-none">${icon('check', 'size-4')} اعمال فیلتر</button>`,
        className: 'max-w-md',
      });
      const form = modal.wrap.querySelector('[data-filter-form="m"]');
      modal.wrap.addEventListener('click', (e) => {
        const t = e.target instanceof Element ? e.target : null;
        if (!t) return;
        if (t.closest('[data-sheet-apply]')) {
          setFilters(readForm(form));
          modal.close();
          toast('فیلترها اعمال شد.', 'success', { duration: 1800 });
        } else if (t.closest('[data-sheet-clear]')) {
          form.querySelectorAll('input[type="checkbox"]').forEach((i) => (i.checked = false));
          form.querySelectorAll('input[name="min"], input[name="max"]').forEach((i) => (i.value = ''));
          const all = form.querySelector('input[name="rating"][value="0"]');
          if (all) all.checked = true;
          setFilters({ cats: [], brands: [], sale: false, stock: false, rating: 0, min: 0, max: 0 });
        }
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        setFilters(readForm(form));
        modal.close();
      });
    }

    refresh();
  },
};
