// Form controls: inputs, selects, textareas, checkboxes and switches.
// All controls are 44px tall on mobile for comfortable touch targets.

import { icon } from './icons.js';
import { esc } from '../core/dom.js';

export const INPUT_BASE =
  'h-11 w-full rounded-lg border bg-white px-3 text-sm text-sand-900 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] transition placeholder:text-sand-400 hover:border-sand-400 focus:border-plum-500 focus:ring-4 focus:ring-plum-500/15 focus:outline-none read-only:bg-sand-50 read-only:text-sand-600 disabled:bg-sand-100 disabled:text-sand-500 aria-[invalid=true]:border-danger-500 aria-[invalid=true]:focus:ring-danger-500/15';

const FIELD_LABEL = 'mb-1.5 block text-sm font-medium text-sand-800';

function describedBy(id, hint, error) {
  return hint || error ? `aria-describedby="${id}-msg"` : '';
}

/**
 * field({ label, name, value, type, placeholder, hint, error, required, iconName, dir, inputmode, attrs, readonly })
 * When `label` is omitted only the input is rendered (for inline toolbars).
 */
export function field({
  label,
  name,
  id,
  value = '',
  type = 'text',
  placeholder = '',
  hint,
  error,
  required = false,
  iconName,
  dir,
  inputmode,
  autocomplete,
  attrs = '',
  readonly = false,
  className = '',
  step,
  min,
  max,
} = {}) {
  const fid = id ?? name;
  const control = `<input
    id="${esc(fid)}"
    name="${esc(name ?? '')}"
    type="${type}"
    value="${esc(value)}"
    placeholder="${esc(placeholder)}"
    ${required ? 'required' : ''}
    ${readonly ? 'readonly' : ''}
    ${dir ? `dir="${dir}"` : ''}
    ${inputmode ? `inputmode="${inputmode}"` : ''}
    ${autocomplete ? `autocomplete="${autocomplete}"` : ''}
    ${step != null ? `step="${step}"` : ''}
    ${min != null ? `min="${min}"` : ''}
    ${max != null ? `max="${max}"` : ''}
    ${error ? 'aria-invalid="true"' : ''}
    ${describedBy(fid, hint, error)}
    ${attrs}
    class="${INPUT_BASE} ${error ? 'border-danger-500' : 'border-sand-300'} ${className}" />`;

  const wrapped = iconName
    ? `<div class="relative">
        <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-sand-400">${icon(iconName, 'size-[18px]')}</span>
        ${control.replace('px-3 ', 'ps-10 pe-3 ')}
      </div>`
    : control;

  if (!label) {
    return `<div>${wrapped}${error ? `<p id="${fid}-msg" class="mt-1.5 text-xs text-danger-600">${esc(error)}</p>` : ''}</div>`;
  }
  return `<div>
    <label for="${esc(fid)}" class="${FIELD_LABEL}">${esc(label)}${required ? ' <span class="text-danger-500">*</span>' : ''}</label>
    ${wrapped}
    ${error ? `<p id="${fid}-msg" class="mt-1.5 text-xs text-danger-600">${esc(error)}</p>` : hint ? `<p id="${fid}-msg" class="mt-1.5 text-xs text-sand-500">${esc(hint)}</p>` : ''}
  </div>`;
}

/** Native select with a custom chevron — opens the platform picker on mobile. */
export function select({ label, name, id, value = '', options = [], placeholder, hint, error, required = false, attrs = '', className = '' } = {}) {
  const fid = id ?? name;
  const control = `<div class="relative">
    <select id="${esc(fid)}" name="${esc(name ?? '')}" ${required ? 'required' : ''} ${error ? 'aria-invalid="true"' : ''} ${describedBy(fid, hint, error)} ${attrs} class="${INPUT_BASE.replace('px-3 ', 'ps-3 pe-10 ')} appearance-none cursor-pointer ${error ? 'border-danger-500' : 'border-sand-300'} ${className}">
      ${placeholder ? `<option value="" ${value === '' ? 'selected' : ''} disabled>${esc(placeholder)}</option>` : ''}
      ${options
        .map((o) => {
          const v = typeof o === 'object' ? o.value : o;
          const l = typeof o === 'object' ? o.label : o;
          return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`;
        })
        .join('')}
    </select>
    <span class="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-3 text-sand-400">${icon('chevron-down', 'size-4')}</span>
  </div>`;
  if (!label) return control;
  return `<div>
    <label for="${esc(fid)}" class="${FIELD_LABEL}">${esc(label)}${required ? ' <span class="text-danger-500">*</span>' : ''}</label>
    ${control}
    ${error ? `<p class="mt-1.5 text-xs text-danger-600">${esc(error)}</p>` : hint ? `<p class="mt-1.5 text-xs text-sand-500">${esc(hint)}</p>` : ''}
  </div>`;
}

export function textarea({ label, name, id, value = '', placeholder, rows = 3, hint, error, required = false, attrs = '', className = '' } = {}) {
  const fid = id ?? name;
  const control = `<textarea id="${esc(fid)}" name="${esc(name ?? '')}" rows="${rows}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''} ${error ? 'aria-invalid="true"' : ''} ${attrs} class="${INPUT_BASE.replace('h-11 ', 'py-2.5 ')} resize-y ${error ? 'border-danger-500' : 'border-sand-300'} ${className}">${esc(value)}</textarea>`;
  if (!label) return control;
  return `<div>
    <label for="${esc(fid)}" class="${FIELD_LABEL}">${esc(label)}${required ? ' <span class="text-danger-500">*</span>' : ''}</label>
    ${control}
    ${error ? `<p class="mt-1.5 text-xs text-danger-600">${esc(error)}</p>` : hint ? `<p class="mt-1.5 text-xs text-sand-500">${esc(hint)}</p>` : ''}
  </div>`;
}

export function checkbox({ label, name, value = '1', checked = false, attrs = '', hint } = {}) {
  return `<label class="flex cursor-pointer items-start gap-3 py-1">
    <input type="checkbox" name="${esc(name ?? '')}" value="${esc(value)}" ${checked ? 'checked' : ''} ${attrs} class="mt-1 size-5 shrink-0 cursor-pointer rounded accent-plum-700" />
    <span class="min-w-0 text-sm leading-6 text-sand-800">${label}${hint ? `<span class="block text-xs text-sand-500">${hint}</span>` : ''}</span>
  </label>`;
}

export function toggleSwitch({ label, name, checked = false, attrs = '', hint } = {}) {
  return `<label class="flex cursor-pointer items-center justify-between gap-4 py-2">
    <span class="min-w-0 text-sm font-medium text-sand-800">${label}${hint ? `<span class="block text-xs font-normal text-sand-500">${hint}</span>` : ''}</span>
    <button type="button" role="switch" name="${esc(name ?? '')}" aria-checked="${checked}" ${attrs} data-action="toggle-switch" class="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${checked ? 'bg-plum-700' : 'bg-sand-300'}">
      <span class="absolute start-0.5 size-6 rounded-full bg-white shadow-soft transition-transform ${checked ? 'translate-x-[-20px]' : ''}"></span>
    </button>
  </label>`;
}

/** Search input with icon and a clear button. */
export function searchInput({ name = 'q', value = '', placeholder = 'جست‌وجو…', attrs = '', id, className = '', iconName = 'search' } = {}) {
  const fid = id ?? name;
  return `<div class="relative ${className}">
    <span class="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-sand-400">${icon(iconName, 'size-[18px]')}</span>
    <input id="${esc(fid)}" type="search" name="${esc(name)}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" ${attrs} class="${INPUT_BASE.replace('px-3 ', 'ps-10 pe-10 ')} border-sand-300 [&::-webkit-search-cancel-button]:hidden" />
    <button type="button" data-action="clear-search" aria-label="پاک کردن" class="absolute inset-y-0 end-0 flex w-11 cursor-pointer items-center justify-center text-sand-400 hover:text-sand-700 ${value ? '' : 'hidden'}">${icon('x', 'size-4')}</button>
  </div>`;
}

/** Two fields side by side on all screens (stacked only below 360px). */
export const fieldRow = (html, className = 'grid grid-cols-2 gap-3') => `<div class="${className}">${html}</div>`;

export const formGrid = (html, className = 'grid grid-cols-1 gap-4 md:grid-cols-2') => `<div class="${className}">${html}</div>`;
