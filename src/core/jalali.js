// Jalali (Solar Hijri) calendar utilities.
// Conversion follows the well known 33-year cycle algorithm (as used by jalaali-js, MIT).
// All Date objects are local time at midnight.

import { toFa } from './format.js';

export const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
// Indexed by Date.getDay(): 0 = Sunday … 6 = Saturday
export const WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
export const WEEKDAYS_SHORT = ['یک', 'دو', 'سه', 'چهار', 'پنج', 'جمعه', 'شنبه'];

const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;

function jalCal(jy) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jm;
  let jump = 0;
  let leap;
  let leapG;
  let march;
  let n;
  let i;

  if (jy < jp || jy >= breaks[bl - 1]) throw new Error(`Invalid Jalaali year ${jy}`);

  for (i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;

  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let jd;
  let jm;
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

/** Gregorian Date → { jy, jm, jd } */
export function toJalaali(date) {
  return d2j(g2d(date.getFullYear(), date.getMonth() + 1, date.getDate()));
}

/** Jalali y/m/d → local Date (or null when the day does not exist in that month). */
export function toGregorianDate(jy, jm, jd) {
  const len = jalaaliMonthLength(jy, jm);
  if (jd > len) return null;
  const r = jalCal(jy);
  const jdn = g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  const g = d2g(jdn);
  return new Date(g.gy, g.gm - 1, g.gd);
}

export const isLeapJalaaliYear = (jy) => jalCal(jy).leap === 0;

export function jalaaliMonthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaaliYear(jy) ? 30 : 29;
}

export const pad2 = (n) => toFa(String(n).padStart(2, '0'));

/* ───────── Date helpers (local time) ───────── */

const toDate = (d) => (d instanceof Date ? d : new Date(d));

export const startOfDay = (d) => {
  const x = toDate(d);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate());
};
export const addDays = (d, n) => {
  const x = toDate(d);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() + n);
};
export const sameDay = (a, b) => {
  const x = toDate(a);
  const y = toDate(b);
  return !!a && !!b && x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
};

/** Whole days from a to b (positive when b is later). */
export const diffDays = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / 86400000);

export const daysFromToday = (d, now = new Date()) => diffDays(now, d);

export const parseDate = (iso) => (iso ? new Date(iso) : null);

/* ───────── Formatting ───────── */

/** ۲۹ آذر ۱۴۰۵ — options: { weekday } → شنبه ۲۹ آذر ۱۴۰۵, { year: false } → ۲۹ آذر */
export function formatDate(d, { weekday = false, year = true } = {}) {
  if (!d) return '—';
  const date = toDate(d);
  const { jy, jm, jd } = toJalaali(date);
  const core = `${toFa(jd)} ${MONTHS[jm - 1]}${year ? ` ${toFa(jy)}` : ''}`;
  return weekday ? `${WEEKDAYS[date.getDay()]} ${core}` : core;
}

/** ۱۴۰۵/۰۹/۲۹ */
export function formatDateISO(d) {
  if (!d) return '';
  const { jy, jm, jd } = toJalaali(toDate(d));
  return `${toFa(jy)}/${pad2(jm)}/${pad2(jd)}`;
}

const timeFmt = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** ۱۴:۳۵ */
export const formatTime = (d) => (d ? timeFmt.format(toDate(d)) : '');

/** ۲۹ آذر ۱۴۰۵، ۱۴:۳۵ */
export const formatDateTime = (d) => (d ? `${formatDate(d)}، ${formatTime(d)}` : '—');

/** امروز / دیروز / سه‌شنبه / ۲۹ آذر */
export function relativeDay(d, now = new Date()) {
  const date = toDate(d);
  const n = daysFromToday(date, now);
  if (n === 0) return 'امروز';
  if (n === 1) return 'فردا';
  if (n === -1) return 'دیروز';
  if (n > 1 && n <= 6) return `${WEEKDAYS[date.getDay()]} (${toFa(n)} روز دیگر)`;
  if (n < -1 && n >= -6) return WEEKDAYS[date.getDay()];
  if (n < 0 && n > -30) return `${toFa(-n)} روز پیش`;
  return formatDate(date);
}

export const monthLabel = (jy, jm) => `${MONTHS[jm - 1]} ${toFa(jy)}`;

/** «۱۴۰۵/۰۹/۲۹» (Persian or Latin digits, any of / - . space) → Date | null */
export function parseJalaliDate(input) {
  const m = String(input ?? '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .trim()
    .match(/^(\d{4})[/\-. ]?(\d{1,2})[/\-. ]?(\d{1,2})$/);
  if (!m) return null;
  const jy = +m[1];
  const jm = +m[2];
  const jd = +m[3];
  if (jm < 1 || jm > 12 || jd < 1) return null;
  return toGregorianDate(jy, jm, jd);
}

export const weekdayName = (d) => WEEKDAYS[toDate(d).getDay()];
export const weekdayShort = (d) => WEEKDAYS_SHORT[toDate(d).getDay()];
