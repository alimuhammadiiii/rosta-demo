// Decorative barcode rendering (SVG) + copy helper.

/** Pseudo-barcode generated from the digits — deterministic per product. */
export function barcodeSvg(value, className = 'h-14 w-full') {
  const digits = String(value ?? '').replace(/\D/g, '');
  const unit = 2;
  const gap = 2;
  const h = 100;
  let x = 0;
  let rects = '';
  const bar = (w) => {
    rects += `<rect x="${x}" y="0" width="${w}" height="${h}"/>`;
    x += w + gap;
  };
  bar(unit);
  bar(unit * 3);
  for (const d of digits) {
    const n = Number(d) + 3;
    for (let b = 3; b >= 0; b--) bar((n >> b) & 1 ? unit * 3 : unit);
  }
  bar(unit * 3);
  bar(unit);
  const w = x - gap;
  return `<svg class="${className}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">${rects}</svg>`;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
