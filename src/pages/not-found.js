// 404 page
import { emptyState, button } from '../ui/primitives.js';

export default {
  render({ root }) {
    root.innerHTML = emptyState({
      iconName: 'search',
      title: 'صفحه‌ای که دنبالش بودید پیدا نشد',
      text: 'آدرس وارد‌شده وجود ندارد یا تغییر کرده است.',
      className: 'py-20',
      action: button({ label: 'بازگشت به داشبورد', href: '#/', iconName: 'dashboard' }),
    });
  },
};
