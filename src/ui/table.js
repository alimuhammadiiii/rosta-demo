// Responsive data table: real <table> from md up, cards on phones.
import { esc } from '../core/dom.js';
import { emptyState } from './primitives.js';
import { icon } from './icons.js';

const HIDDEN = { lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };

/**
 * dataTable({ columns, rows, mobileCard, rowAttrs, empty })
 * columns: [{ title, render(row, i), className, thClassName, hideBelow: 'lg' | 'xl' }]
 * mobileCard(row, i) → HTML for phones; `empty` is shown when there are no rows.
 */
export function dataTable({ columns, rows = [], mobileCard = () => '', rowAttrs = () => '', empty } = {}) {
  const fallback = empty ?? emptyState({ title: 'موردی برای نمایش نیست' });
  const cells = columns.filter((c) => !c.mobileOnly);
  return `<div>
    <div class="hidden overflow-x-auto md:block">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="bg-sand-50 text-xs text-sand-600">
            ${cells.map((c) => `<th scope="col" class="px-4 py-3 text-start font-medium whitespace-nowrap ${HIDDEN[c.hideBelow] ?? ''} ${c.thClassName ?? ''}">${c.title}</th>`).join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-sand-200">
          ${
            rows.length
              ? rows
                  .map(
                    (row, i) =>
                      `<tr ${rowAttrs(row, i)} class="transition-colors hover:bg-sand-50/70">${cells
                        .map((c) => `<td class="px-4 py-3 align-middle ${HIDDEN[c.hideBelow] ?? ''} ${c.className ?? ''}">${c.render ? c.render(row, i) : esc(row[c.key] ?? '')}</td>`)
                        .join('')}</tr>`
                  )
                  .join('')
              : `<tr><td colspan="${cells.length}" class="px-4 py-8">${fallback}</td></tr>`
          }
        </tbody>
      </table>
    </div>
    <div class="divide-y divide-sand-200 md:hidden">${rows.length ? rows.map((row, i) => mobileCard(row, i)).join('') : fallback}</div>
  </div>`;
}

/** Simple definition list used on phones instead of wide tables. The title is the link so
 *  action buttons can live inside the card without nesting interactive elements. */
export function mobileCard({ title, subtitle, badges = '', rows = [], trailing = '', href, attrs = '', iconName }) {
  return `<div ${attrs} class="flex items-start gap-3 px-4 py-3">
    ${iconName ? `<span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-plum-50 text-plum-600">${icon(iconName, 'size-5')}</span>` : ''}
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-2">
        ${href ? `<a href="${href}" class="text-sm font-semibold text-sand-900 hover:text-plum-700">${title}</a>` : `<span class="text-sm font-semibold text-sand-900">${title}</span>`}
        ${badges}
      </div>
      ${subtitle ? `<div class="mt-0.5 text-xs text-sand-500">${subtitle}</div>` : ''}
      ${rows.length ? `<dl class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">${rows.map(([k, v]) => `<div class="flex items-center justify-between gap-2 text-xs"><dt class="text-sand-500">${k}</dt><dd class="font-medium tabular text-sand-800">${v}</dd></div>`).join('')}</dl>` : ''}
    </div>
    ${trailing ? `<div class="flex shrink-0 flex-col items-end gap-2 pt-0.5">${trailing}</div>` : ''}
  </div>`;
}
