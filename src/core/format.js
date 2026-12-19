// Formatting helpers for the Persian UI: Persian digits, Toman amounts, Iranian mobile numbers.

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

/** Latin digits → Persian digits (display only). */
export function toFa(value) {
  return String(value ?? '').replace(/\d/g, (d) => FA[Number(d)]);
}

/** Persian / Arabic-Indic digits → Latin digits (for calculations and search). */
export function toEn(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, (d) => FA.indexOf(d))
    .replace(/[٠-٩]/g, (d) => AR.indexOf(d));
}

const intFmt = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 });
const decFmt = new Intl.NumberFormat('fa-IR', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

/** Integer with Persian digits and thousands separators. */
export const num = (n) => intFmt.format(Math.round(Number(n) || 0));

/** Decimals (max 1) with Persian digits. */
export const dec = (n) => decFmt.format(Number(n) || 0);

/** Full amount: ۱٬۲۹۰٬۰۰۰ تومان */
export function money(n) {
  return `${num(n)} تومان`;
}

/** Compact amount: ۱٫۳ میلیون تومان / ۲۵۰ هزار تومان */
export function moneyShort(n) {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  if (a >= 1e9) return `${dec(v / 1e9)} میلیارد تومان`;
  if (a >= 1e6) return `${dec(v / 1e6)} میلیون تومان`;
  if (a >= 1e3) return `${num(v / 1e3)} هزار تومان`;
  return `${num(v)} تومان`;
}

/** Amount without the currency word (for inputs and compact tables). */
export const amount = (n) => num(n);

/** ۱۲٫۵٪ */
export const percent = (n, withDecimals = false) => `${(withDecimals ? dec : num)(n)}٪`;

export const normalizeMobile = (v) => toEn(v).replace(/\D/g, '');
export const isValidMobile = (v) => /^09\d{9}$/.test(normalizeMobile(v));

/** ۰۹۱۲ ۳۴۵ ۶۷۸۹ */
export function formatMobile(v) {
  const d = normalizeMobile(v);
  const p = toFa(d);
  if (d.length <= 4) return p;
  if (d.length <= 7) return `${p.slice(0, 4)} ${p.slice(4)}`;
  return `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7, 11)}`;
}

/** Land line: ۰۲۱-۸۸۷۷۴۴۵۵ stays readable. */
export const formatPhone = (v) => toFa(String(v ?? ''));

/** Normalises text for search: Latin digits, Persian characters, no short vowels. */
export function normalizeSearch(s) {
  return toEn(s ?? '')
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670\u200c\u200f\u200e]/g, '')
    .trim();
}

export function matchesSearch(query, ...fields) {
  const q = normalizeSearch(query);
  if (!q) return true;
  return fields.some((f) => normalizeSearch(f).includes(q));
}

/** First letters of the first and last word: «مریم رضایی» → «م ر» */
export function initials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1);
}

export const sum = (arr, fn = (x) => x) => arr.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function truncate(text, max = 40) {
  const s = String(text ?? '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export const toNumber = (v) => {
  const n = Number(toEn(String(v ?? '').replace(/[٬,.]/g, '')));
  return Number.isFinite(n) ? n : 0;
};

/** Compact amount without the currency word: ۲٫۳ میلیون */
export function compactAmount(n) {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  if (a >= 1e9) return `${dec(v / 1e9)} میلیارد`;
  if (a >= 1e6) return `${dec(v / 1e6)} میلیون`;
  if (a >= 1e3) return `${num(v / 1e3)} هزار`;
  return num(v);
}

/** «۱۲ دقیقه پیش» / «۳ ساعت پیش» / «۲ روز پیش» */
export function timeAgo(iso, now = new Date()) {
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'اکنون';
  if (mins < 60) return `${toFa(mins)} دقیقه پیش`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${toFa(hours)} ساعت پیش`;
  return `${toFa(Math.round(hours / 24))} روز پیش`;
}

/* ───────── Numbers in Persian words (receipts) ───────── */
const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = [
  [1e9, 'میلیارد'],
  [1e6, 'میلیون'],
  [1e3, 'هزار'],
];

function threeDigits(n) {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  let s = '';
  if (h) s += HUNDREDS[h];
  if (t === 1) s += ` ${TEENS[o]}`;
  else {
    if (t) s += ` ${TENS[t]}`;
    if (o) s += ` ${ONES[o]}`;
  }
  return s.trim();
}

/** 1234567 → «یک میلیون و دویست و سی و چهار هزار و پانصد و شصت و هفت» */
export function toWords(value) {
  const n = Math.round(Math.abs(Number(value) || 0));
  if (n === 0) return 'صفر';
  const parts = [];
  let rest = n;
  for (const [scale, name] of SCALES) {
    const count = Math.floor(rest / scale);
    if (count) parts.push(`${threeDigits(count)} ${name}`);
    rest %= scale;
  }
  if (rest) parts.push(threeDigits(rest));
  return parts.join(' و ');
}
