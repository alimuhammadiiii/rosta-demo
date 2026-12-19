// Temporary page stub used while a section is being built (replaced by the real page).
import { pageHeader, card, notice } from '../ui/primitives.js';

export const stub =
  (title, subtitle = 'این بخش در مرحله بعدی ساخت تکمیل می‌شود.') =>
  ({ root }) => {
    root.innerHTML = `${pageHeader({ title, subtitle })}${card({ body: notice(`<strong>${title}</strong> در حال ساخت است. ساختار منو، هدر و ناوبری همین حالا قابل بررسی است.`, { tone: 'neutral' }) })}`;
  };
