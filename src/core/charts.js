// Lightweight hand-made SVG charts (no chart library): line/area, bars and donut.
// Each chart renders into a `position: relative` host, is responsive (ResizeObserver)
// and shows a tooltip on hover / touch. Containers are LTR so time flows left → right;
// text inside the tooltip stays RTL.

import { esc } from './dom.js';
import { num } from './format.js';

export const CHART_COLORS = {
  plum: '#6d2c56',
  plumLight: '#c27a9e',
  blush: '#e37c93',
  blushLight: '#efa3b3',
  sand: '#8c8188',
  sandLight: '#dcd2d7',
  success: '#1f8a5b',
  warning: '#c47d0a',
  danger: '#d63a52',
  info: '#2e6fb8',
};

export const DONUT_PALETTE = ['#6d2c56', '#c27a9e', '#e37c93', '#efa3b3', '#b3a8ae', '#8c8188'];

let uid = 0;

function niceMax(values) {
  const max = Math.max(1, ...values.filter(Number.isFinite));
  const mag = 10 ** Math.floor(Math.log10(max));
  const norm = max / mag;
  const nice = norm <= 1 ? 1 : norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 3 ? 3 : norm <= 5 ? 5 : norm <= 8 ? 8 : 10;
  return nice * mag;
}

function smoothPath(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0].x},${pts[0].y}` : '';
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

function setupHost(host, height) {
  host.innerHTML = `<div class="relative w-full" style="height:${height}px" dir="ltr">
    <svg class="block overflow-visible" role="img"></svg>
    <div class="pointer-events-none absolute z-10 hidden rounded-lg bg-sand-900 px-3 py-2 text-xs leading-5 text-white whitespace-nowrap shadow-pop" data-tip dir="rtl"></div>
  </div>`;
  const wrap = host.firstElementChild;
  return { wrap, svg: wrap.querySelector('svg'), tip: wrap.querySelector('[data-tip]') };
}

function placeTip(tip, wrap, x, y) {
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;
  const W = wrap.clientWidth;
  const left = Math.max(0, Math.min(x - tw / 2, W - tw));
  const top = y - th - 12 >= 0 ? y - th - 12 : y + 14;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

function observe(el, fn) {
  let frame = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fn);
  });
  ro.observe(el);
  return () => ro.disconnect();
}

const nearestIndex = (xs, px) => {
  let best = 0;
  let dist = Infinity;
  xs.forEach((x, i) => {
    const d = Math.abs(x - px);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return best;
};

/* ───────── Line / area chart ───────── */

/**
 * lineChart(host, { data: [{ label, value }], compare?: [{ label, value }], formatValue, formatAxis, height })
 */
export function lineChart(host, { data, compare, formatValue = num, formatAxis = formatValue, seriesLabel = '', compareLabel = '', height = 220 }) {
  const id = `lc${++uid}`;
  const pad = { top: 14, bottom: 28, start: 8, end: 54 };
  const { wrap, svg, tip } = setupHost(host, height);
  let points = [];
  let cmpPoints = [];
  let maxY = 0;
  let innerH = 0;
  let maxLabels = 6;
  let width = 0;

  function render() {
    width = wrap.clientWidth || 320;
    const H = height;
    const innerW = width - pad.start - pad.end;
    innerH = H - pad.top - pad.bottom;
    maxY = niceMax([...data.map((d) => d.value), ...(compare ? compare.map((d) => d.value) : [])]);
    const x = (i) => pad.start + (data.length > 1 ? (i * innerW) / (data.length - 1) : innerW / 2);
    const y = (v) => pad.top + innerH - (v / maxY) * innerH;
    points = data.map((d, i) => ({ x: x(i), y: y(d.value), d }));
    cmpPoints = (compare ?? []).map((d, i) => ({ x: x(i), y: y(d.value), d }));

    maxLabels = width < 420 ? 4 : width < 760 ? 6 : width < 1100 ? 8 : 12;
    const every = Math.max(1, Math.ceil(data.length / maxLabels));
    const xLabels = data
      .map((d, i) => (((i % every === 0 && width - pad.end - x(i) > 24) || i === data.length - 1) ? `<text x="${x(i).toFixed(1)}" y="${H - 7}" text-anchor="middle" class="fill-sand-500 text-[11px]">${esc(d.label)}</text>` : ''))
      .join('');
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ v: maxY * t, y: pad.top + innerH - t * innerH }));
    const baseY = pad.top + innerH;
    const line = smoothPath(points);
    const area = points.length ? `${line} L${points[points.length - 1].x.toFixed(1)},${baseY} L${points[0].x.toFixed(1)},${baseY} Z` : '';
    const cmpLine = smoothPath(cmpPoints);

    svg.setAttribute('viewBox', `0 0 ${width} ${H}`);
    svg.setAttribute('width', width);
    svg.setAttribute('height', H);
    svg.innerHTML = `
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${CHART_COLORS.plum}" stop-opacity="0.18"/><stop offset="100%" stop-color="${CHART_COLORS.plum}" stop-opacity="0"/></linearGradient>
      </defs>
      ${ticks.map((t) => `<line x1="${pad.start}" x2="${width - pad.end}" y1="${t.y.toFixed(1)}" y2="${t.y.toFixed(1)}" stroke="#ece5e8" ${t.v ? 'stroke-dasharray="3 5"' : ''}/><text x="${width - pad.end + 8}" y="${(t.y + 4).toFixed(1)}" class="fill-sand-500 text-[11px]">${esc(formatAxis(t.v))}</text>`).join('')}
      <path d="${area}" fill="url(#${id})"/>
      ${cmpLine ? `<path d="${cmpLine}" fill="none" stroke="${CHART_COLORS.blush}" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>` : ''}
      <path d="${line}" fill="none" stroke="${CHART_COLORS.plum}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${xLabels}
      <g class="hidden" data-hover>
        <line y1="${pad.top}" y2="${baseY}" stroke="#8c8188" stroke-dasharray="3 3"/>
        ${cmpLine ? `<circle data-dot2 r="4" fill="#fff" stroke="${CHART_COLORS.blush}" stroke-width="2"/>` : ''}
        <circle data-dot r="5" fill="#fff" stroke="${CHART_COLORS.plum}" stroke-width="2.5"/>
      </g>
      <rect data-capture x="0" y="0" width="${width}" height="${H}" fill="transparent" class="touch-none"/>`;
  }

  function show(i) {
    const p = points[i];
    if (!p) return;
    const g = svg.querySelector('[data-hover]');
    g.classList.remove('hidden');
    g.querySelector('line').setAttribute('x1', p.x);
    g.querySelector('line').setAttribute('x2', p.x);
    const dot = g.querySelector('[data-dot]');
    dot.setAttribute('cx', p.x);
    dot.setAttribute('cy', p.y);
    const dot2 = g.querySelector('[data-dot2]');
    if (dot2 && cmpPoints[i]) {
      dot2.setAttribute('cx', cmpPoints[i].x);
      dot2.setAttribute('cy', cmpPoints[i].y);
    }
    tip.innerHTML = `<div class="font-semibold">${esc(p.d.label)}</div><div class="flex items-center gap-1.5"><span class="size-2 rounded-full" style="background:${CHART_COLORS.plum}"></span>${seriesLabel ? `${esc(seriesLabel)}: ` : ''}${formatValue(p.d.value)}</div>${cmpPoints[i] ? `<div class="flex items-center gap-1.5 text-sand-200"><span class="size-2 rounded-full" style="background:${CHART_COLORS.blush}"></span>${esc(compareLabel)}: ${formatValue(cmpPoints[i].d.value)}</div>` : ''}`;
    tip.classList.remove('hidden');
    placeTip(tip, wrap, p.x, p.y);
  }

  function hide() {
    svg.querySelector('[data-hover]')?.classList.add('hidden');
    tip.classList.add('hidden');
  }

  const onMove = (e) => {
    const rect = svg.getBoundingClientRect();
    show(nearestIndex(points.map((p) => p.x), e.clientX - rect.left));
  };
  svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerdown', onMove);
  svg.addEventListener('pointerleave', hide);

  render();
  const destroy = observe(wrap, () => {
    const wasHidden = tip.classList.contains('hidden');
    render();
    if (!wasHidden) hide();
  });
  return () => {
    destroy();
    svg.removeEventListener('pointermove', onMove);
    svg.removeEventListener('pointerdown', onMove);
    svg.removeEventListener('pointerleave', hide);
  };
}

/* ───────── Bar chart ───────── */

/**
 * barChart(host, { data: [{ label, value, color? }], formatValue, formatAxis, height, highlight?: index[] })
 */
export function barChart(host, { data, formatValue = num, formatAxis = formatValue, height = 220, highlight = [], color = CHART_COLORS.plum }) {
  const { wrap, svg, tip } = setupHost(host, height);
  const pad = { top: 14, bottom: 28, start: 8, end: 54 };
  let bars = [];
  let width = 0;

  function render() {
    width = wrap.clientWidth || 320;
    const innerW = width - pad.start - pad.end;
    const innerH = height - pad.top - pad.bottom;
    const maxY = niceMax(data.map((d) => d.value));
    const step = innerW / Math.max(1, data.length);
    const bw = Math.max(4, Math.min(34, step * 0.62));
    bars = data.map((d, i) => {
      const h = Math.max(d.value > 0 ? 2 : 0, (d.value / maxY) * innerH);
      const x = pad.start + i * step + (step - bw) / 2;
      return { x, y: pad.top + innerH - h, w: bw, h, d };
    });
    const maxLabels = width < 420 ? 4 : width < 760 ? 6 : width < 1100 ? 9 : 12;
    const every = Math.max(1, Math.ceil(data.length / maxLabels));
    const xLabels = data
      .map((d, i) => (((i % every === 0 && width - pad.end - (bars[i].x + bw / 2) > 20) || i === data.length - 1) ? `<text x="${(bars[i].x + bw / 2).toFixed(1)}" y="${height - 7}" text-anchor="middle" class="fill-sand-500 text-[11px]">${esc(d.label)}</text>` : ''))
      .join('');
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ v: maxY * t, y: pad.top + innerH - t * innerH }));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.innerHTML = `
      ${ticks.map((t) => `<line x1="${pad.start}" x2="${width - pad.end}" y1="${t.y.toFixed(1)}" y2="${t.y.toFixed(1)}" stroke="#ece5e8" ${t.v ? 'stroke-dasharray="3 5"' : ''}/><text x="${width - pad.end + 8}" y="${(t.y + 4).toFixed(1)}" class="fill-sand-500 text-[11px]">${esc(formatAxis(t.v))}</text>`).join('')}
      ${bars.map((b, i) => `<rect data-bar="${i}" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" rx="${Math.min(6, bw / 2).toFixed(1)}" fill="${b.d.color ?? (highlight.includes(i) ? CHART_COLORS.blush : color)} class="transition-opacity duration-150"/>`).join('')}
      ${xLabels}
      <rect data-capture x="0" y="0" width="${width}" height="${height}" fill="transparent" class="touch-none"/>`;
  }

  let current = -1;
  function show(i) {
    const b = bars[i];
    if (!b) return;
    svg.querySelectorAll('[data-bar]').forEach((r) => r.classList.toggle('opacity-40', current !== -1 && +r.dataset.bar !== i));
    current = i;
    tip.innerHTML = `<div class="font-semibold">${esc(b.d.label)}</div><div>${formatValue(b.d.value)}</div>`;
    tip.classList.remove('hidden');
    placeTip(tip, wrap, b.x + b.w / 2, b.y);
  }
  function hide() {
    current = -1;
    svg.querySelectorAll('[data-bar]').forEach((r) => r.classList.remove('opacity-40'));
    tip.classList.add('hidden');
  }
  const onMove = (e) => {
    const rect = svg.getBoundingClientRect();
    show(nearestIndex(bars.map((b) => b.x + b.w / 2), e.clientX - rect.left));
  };
  svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerdown', onMove);
  svg.addEventListener('pointerleave', hide);

  render();
  const destroy = observe(wrap, () => {
    const wasHidden = tip.classList.contains('hidden');
    render();
    if (!wasHidden) hide();
  });
  return () => {
    destroy();
    svg.removeEventListener('pointermove', onMove);
    svg.removeEventListener('pointerdown', onMove);
    svg.removeEventListener('pointerleave', hide);
  };
}

/* ───────── Donut ───────── */

/** donutChart(host, { data: [{ label, value, color? }], size, thickness, centerTitle, centerValue, formatValue }) */
export function donutChart(host, { data, size = 168, thickness = 22, centerTitle = '', centerValue = '', formatValue = num, legend = true }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const segments = data.map((d, i) => {
    const frac = d.value / total;
    const seg = `<circle data-seg="${i}" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${d.color ?? DONUT_PALETTE[i % DONUT_PALETTE.length]}" stroke-width="${thickness}" stroke-dasharray="${(frac * circumference - 2).toFixed(2)} ${(circumference - frac * circumference + 2).toFixed(2)}" stroke-dashoffset="${(-offset * circumference + circumference / 4).toFixed(2)}" stroke-linecap="butt" class="cursor-pointer transition-opacity duration-150"/>`;
    offset += frac;
    return seg;
  });
  host.innerHTML = `<div class="@container"><div class="flex flex-col items-center gap-5 @md:flex-row @md:items-center" dir="rtl">
    <div class="relative shrink-0" style="width:${size}px;height:${size}px" dir="ltr">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${segments}</svg>
      <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" dir="rtl">
        <div class="text-[11px] text-sand-500">${esc(centerTitle)}</div>
        <div class="text-lg leading-7 font-bold tabular text-sand-900">${centerValue}</div>
      </div>
    </div>
    ${
      legend
        ? `<ul class="w-full min-w-0 flex-1 space-y-2" data-legend>${data
            .map(
              (d, i) =>
                `<li data-legend-item="${i}" class="flex items-center gap-2.5 text-sm transition-opacity"><span class="size-2.5 shrink-0 rounded-full" style="background:${d.color ?? DONUT_PALETTE[i % DONUT_PALETTE.length]}"></span><span class="min-w-0 flex-1 truncate text-sand-700">${esc(d.label)}</span><span class="tabular font-semibold text-sand-900">${formatValue(d.value)}</span><span class="w-12 text-end text-xs tabular text-sand-500">${num((d.value / total) * 100)}٪</span></li>`
            )
            .join('')}</ul>`
        : ''
    }
  </div></div>`;
  const focus = (i) => {
    host.querySelectorAll('[data-seg]').forEach((s) => s.classList.toggle('opacity-30', i !== -1 && +s.dataset.seg !== i));
    host.querySelectorAll('[data-legend-item]').forEach((s) => s.classList.toggle('opacity-40', i !== -1 && +s.dataset.legendItem !== i));
  };
  const onOver = (e) => {
    const seg = e.target.closest('[data-seg]');
    const item = e.target.closest('[data-legend-item]');
    focus(seg ? +seg.dataset.seg : item ? +item.dataset.legendItem : -1);
  };
  const onLeave = () => focus(-1);
  host.addEventListener('pointerover', onOver);
  host.addEventListener('pointerleave', onLeave);
  return () => {
    host.removeEventListener('pointerover', onOver);
    host.removeEventListener('pointerleave', onLeave);
  };
}

/* ───────── Horizontal bars (pure HTML) ───────── */

/** rankingBars(host, [{ label, value, sub?, href?, color? }]) */
export function rankingBars(items, { formatValue = num, max } = {}) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  const tag = (href, inner) => (href ? `<a href="${href}" class="block transition hover:bg-sand-50">${inner}</a>` : `<div>${inner}</div>`);
  return items
    .map((it, i) => {
      const inner = `<div class="flex items-center gap-3 px-2 py-2">
        <span class="w-5 shrink-0 text-center text-xs tabular text-sand-400">${num(i + 1)}</span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-3"><span class="truncate text-sm font-medium text-sand-800">${esc(it.label)}</span><span class="shrink-0 text-sm font-semibold tabular text-sand-900">${formatValue(it.value)}</span></div>
          <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sand-100"><div class="h-full rounded-full transition-[width] duration-500" style="width:${Math.max(3, (it.value / top) * 100)}%;background:${it.color ?? CHART_COLORS.plum}"></div></div>
          ${it.sub ? `<div class="mt-1 text-xs text-sand-500">${esc(it.sub)}</div>` : ''}
        </div>
      </div>`;
      return tag(it.href, inner);
    })
    .join('');
}
