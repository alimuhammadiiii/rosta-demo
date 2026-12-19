// Product photos that ship with the demo (public/images/products/<slug>.jpg).
// Products without an entry fall back to the designed placeholder.

export const BASE_IMAGE_PATH = `${import.meta.env.BASE_URL || './'}images/products/`;

export const availableImages = new Set([
  // La Roche-Posay
  'lrp-anthelios-xl-spf50',
  'lrp-vitamin-c10-serum',
  'lrp-toleriane-dermo-cleanser',
  'lrp-redermic-r-eyes',
  // CeraVe
  'cerave-moisturizing-cream',
  'cerave-foaming-cleanser',
  'cerave-eye-repair-cream',
  'cerave-moisturizing-lotion',
  // L'Oréal Paris
  'loreal-color-riche-matte-lipstick',
  'loreal-infallible-foundation',
  'loreal-revitalift-serum',
  'loreal-elseve-extraordinary-oil',
  // Maybelline New York
  'maybelline-sky-high-mascara',
  'maybelline-fit-me-foundation',
  'maybelline-eraser-concealer',
  'maybelline-superstay-matte-ink',
  // Nivea
  'nivea-refreshing-toner',
  'nivea-soft-cream',
  'nivea-hand-cream',
  'nivea-daily-essentials-face-wash',
  // Garnier
  'garnier-micellar-water',
  'garnier-vitamin-c-serum',
  'garnier-fructis-shampoo',
  'garnier-hair-food-mask',
  // Dove
  'dove-intensive-repair-shampoo',
  'dove-daily-moisture-shampoo',
  'dove-body-wash',
  'dove-deodorant',
  // Schwarzkopf
  'schwarzkopf-gliss-kur-shampoo',
  'schwarzkopf-gliss-kur-conditioner',
  'schwarzkopf-palette-hair-color',
  'schwarzkopf-taft-power-gel',
]);
