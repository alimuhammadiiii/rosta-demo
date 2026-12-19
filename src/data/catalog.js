// Static reference data for the demo: categories, brands, suppliers and the product catalogue.
// Everything here is fictional display data. Stock, expiry, sales and purchases are generated
// relative to "today" in seed.js so the demo always looks fresh.

export const categories = [
  { id: 'skincare', name: 'مراقبت پوست', icon: 'sparkles' },
  { id: 'cleansers', name: 'شوینده و پاک‌کننده', icon: 'droplet' },
  { id: 'face-makeup', name: 'آرایش صورت', icon: 'palette' },
  { id: 'eye-lip', name: 'آرایش چشم و لب', icon: 'eye' },
  { id: 'hair', name: 'مراقبت مو', icon: 'scissors' },
  { id: 'body', name: 'بهداشت بدن', icon: 'heart' },
];

export const brands = [
  { id: 'laroche-posay', nameFa: 'لا روش پوزه', nameEn: 'La Roche-Posay', country: 'فرانسه', supplierId: 2 },
  { id: 'cerave', nameFa: 'سراوه', nameEn: 'CeraVe', country: 'آمریکا', supplierId: 2 },
  { id: 'loreal', nameFa: 'لورال پاریس', nameEn: "L'Oréal Paris", country: 'فرانسه', supplierId: 1 },
  { id: 'maybelline', nameFa: 'میبلین نیویورک', nameEn: 'Maybelline New York', country: 'آمریکا', supplierId: 1 },
  { id: 'nivea', nameFa: 'نیوا', nameEn: 'Nivea', country: 'آلمان', supplierId: 3 },
  { id: 'garnier', nameFa: 'گارنیه', nameEn: 'Garnier', country: 'فرانسه', supplierId: 4 },
  { id: 'dove', nameFa: 'داو', nameEn: 'Dove', country: 'بریتانیا', supplierId: 3 },
  { id: 'schwarzkopf', nameFa: 'شوارتسکوف', nameEn: 'Schwarzkopf', country: 'آلمان', supplierId: 5 },
];

export const suppliers = [
  {
    id: 1,
    name: 'آرایشی و بهداشتی رز سپید',
    contact: 'مریم کاظمی',
    mobile: '09123456789',
    phone: '021-88774455',
    address: 'تهران، خیابان ولیعصر، مرکز عرضه لوازم آرایشی، پلاک ۴۲',
    paymentTerm: 'اعتبار ۳۰ روزه',
    leadDays: 10,
  },
  {
    id: 2,
    name: 'پخش پوستان نوین',
    contact: 'امیر رضایی',
    mobile: '09356781234',
    phone: '021-88663322',
    address: 'تهران، بازار آوین، طبقه سوم، واحد ۳۱۲',
    paymentTerm: 'نقدی',
    leadDays: 7,
  },
  {
    id: 3,
    name: 'بهداشت خانواده گستر',
    contact: 'زهرا احمدی',
    mobile: '09194567812',
    phone: '021-44556677',
    address: 'کرج، شهرک صنعتی سیمین دشت، خیابان دوازدهم',
    paymentTerm: 'چک یک‌ماهه',
    leadDays: 14,
  },
  {
    id: 4,
    name: 'زیبایی رامش',
    contact: 'حسین موسوی',
    mobile: '09336998877',
    phone: '021-33445566',
    address: 'تهران، خیابان جمهوری، پاساژ مروارید، واحد ۲۰۵',
    paymentTerm: 'نقدی',
    leadDays: 5,
  },
  {
    id: 5,
    name: 'پخش مو و زیبایی آریا',
    contact: 'سارا نادری',
    mobile: '09127894563',
    phone: '021-77889900',
    address: 'تهران، فلکه دوم صادقیه، مرکز خرید گلستان، واحد ۱۸',
    paymentTerm: 'اعتبار دو هفته‌ای',
    leadDays: 8,
  },
];

/** Computes a valid EAN-13 check digit for a 12 digit body. */
export function ean13(body) {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  return body + String((10 - (sum % 10)) % 10);
}

/**
 * Product templates.
 * stock / expiryOffsetDays are relative to the moment the demo data is seeded.
 * popularity (1-10) drives how fast an item sells and is used to seed history.
 */
export const products = [
  // La Roche-Posay
  { id: 1, slug: 'lrp-anthelios-xl-spf50', nameFa: 'ضدآفتاب آنت هلیوس XL SPF50+', nameEn: 'La Roche-Posay Anthelios XL SPF50+', brandId: 'laroche-posay', categoryId: 'skincare', size: '۵۰ میلی‌لیتر', barcode: ean13('333787241083'), purchasePrice: 920000, salePrice: 1290000, minStock: 8, stock: 14, expiryOffsetDays: 210, popularity: 9, variants: [] },
  { id: 2, slug: 'lrp-vitamin-c10-serum', nameFa: 'سرم ویتامین C ده درصد', nameEn: 'La Roche-Posay Pure Vitamin C10 Serum', brandId: 'laroche-posay', categoryId: 'skincare', size: '۳۰ میلی‌لیتر', barcode: ean13('333787561029'), purchasePrice: 1050000, salePrice: 1450000, minStock: 6, stock: 9, expiryOffsetDays: 150, popularity: 7, variants: [] },
  { id: 3, slug: 'lrp-toleriane-dermo-cleanser', nameFa: 'شوینده صورت تولریان درموکلنزر', nameEn: 'La Roche-Posay Toleriane Dermo-Cleanser', brandId: 'laroche-posay', categoryId: 'cleansers', size: '۲۰۰ میلی‌لیتر', barcode: ean13('333787013395'), purchasePrice: 620000, salePrice: 890000, minStock: 10, stock: 22, expiryOffsetDays: 300, popularity: 5, variants: [] },
  { id: 4, slug: 'lrp-redermic-r-eyes', nameFa: 'کرم دور چشم ریدرمیک R', nameEn: 'La Roche-Posay Redermic R Eyes', brandId: 'laroche-posay', categoryId: 'skincare', size: '۱۵ میلی‌لیتر', barcode: ean13('333787242019'), purchasePrice: 840000, salePrice: 1180000, minStock: 5, stock: 4, expiryOffsetDays: 120, popularity: 4, variants: [] },

  // CeraVe
  { id: 5, slug: 'cerave-moisturizing-cream', nameFa: 'کرم مرطوب‌کننده صورت و بدن', nameEn: 'CeraVe Moisturizing Cream', brandId: 'cerave', categoryId: 'skincare', size: '۳۴۰ گرم', barcode: ean13('333787555922'), purchasePrice: 980000, salePrice: 1390000, minStock: 8, stock: 18, expiryOffsetDays: 260, popularity: 8, variants: [] },
  { id: 6, slug: 'cerave-foaming-cleanser', nameFa: 'شوینده کف‌کننده صورت', nameEn: 'CeraVe Foaming Facial Cleanser', brandId: 'cerave', categoryId: 'cleansers', size: '۲۳۶ میلی‌لیتر', barcode: ean13('333787555847'), purchasePrice: 530000, salePrice: 760000, minStock: 8, stock: 0, expiryOffsetDays: 240, popularity: 8, variants: [] },
  { id: 7, slug: 'cerave-eye-repair-cream', nameFa: 'کرم دور چشم ترمیم‌کننده', nameEn: 'CeraVe Eye Repair Cream', brandId: 'cerave', categoryId: 'skincare', size: '۱۴ میلی‌لیتر', barcode: ean13('333787555731'), purchasePrice: 770000, salePrice: 1090000, minStock: 5, stock: 11, expiryOffsetDays: 95, popularity: 4, variants: [] },
  { id: 8, slug: 'cerave-moisturizing-lotion', nameFa: 'لوسیون مرطوب‌کننده بدن', nameEn: 'CeraVe Moisturizing Lotion', brandId: 'cerave', categoryId: 'body', size: '۲۳۶ میلی‌لیتر', barcode: ean13('333787555762'), purchasePrice: 690000, salePrice: 980000, minStock: 6, stock: 15, expiryOffsetDays: 200, popularity: 5, variants: [] },

  // L'Oréal Paris
  { id: 9, slug: 'loreal-color-riche-matte-lipstick', nameFa: 'رژ لب کالور ریش مات', nameEn: "L'Oréal Paris Color Riche Matte Lipstick", brandId: 'loreal', categoryId: 'eye-lip', size: '۳٫۶ گرم', barcode: ean13('360552331184'), purchasePrice: 790000, salePrice: 1150000, minStock: 6, stock: 16, expiryOffsetDays: 400, popularity: 7, variants: ['قرمز کلاسیک ۳۷۷', 'صورتی ملایم ۱۰۳', 'ماو ۳۶۵', 'هلویی نود ۲۰۸'] },
  { id: 10, slug: 'loreal-infallible-foundation', nameFa: 'کرم پودر اینفالبل ۲۴ ساعته', nameEn: "L'Oréal Paris Infallible 24H Fresh Wear Foundation", brandId: 'loreal', categoryId: 'face-makeup', size: '۳۰ میلی‌لیتر', barcode: ean13('360552394017'), purchasePrice: 960000, salePrice: 1390000, minStock: 6, stock: 13, expiryOffsetDays: 420, popularity: 6, variants: ['۲۰ عاج', '۳۰ رزی', '۴۰ طلایی', '۲۲۰ برنزه'] },
  { id: 11, slug: 'loreal-revitalift-serum', nameFa: 'سرم هیالورونیک اسید روویتالیفت', nameEn: "L'Oréal Paris Revitalift Derm Intensives Hyaluronic Acid Serum", brandId: 'loreal', categoryId: 'skincare', size: '۳۰ میلی‌لیتر', barcode: ean13('360552402781'), purchasePrice: 860000, salePrice: 1250000, minStock: 5, stock: 8, expiryOffsetDays: 160, popularity: 6, variants: [] },
  { id: 12, slug: 'loreal-elseve-extraordinary-oil', nameFa: 'روغن مو السو اکسترا اردینری', nameEn: "L'Oréal Paris Elseve Extraordinary Oil", brandId: 'loreal', categoryId: 'hair', size: '۱۰۰ میلی‌لیتر', barcode: ean13('360552086643'), purchasePrice: 450000, salePrice: 690000, minStock: 6, stock: 2, expiryOffsetDays: 25, popularity: 5, variants: [] },

  // Maybelline New York
  { id: 13, slug: 'maybelline-sky-high-mascara', nameFa: 'ریمل اسکای های', nameEn: 'Maybelline New York Sky High Mascara', brandId: 'maybelline', categoryId: 'eye-lip', size: '۷ میلی‌لیتر', barcode: ean13('360554167412'), purchasePrice: 580000, salePrice: 890000, minStock: 8, stock: 21, expiryOffsetDays: 330, popularity: 9, variants: ['مشکی', 'مشکی واترپروف'] },
  { id: 14, slug: 'maybelline-fit-me-foundation', nameFa: 'کرم پودر فیت می مات و پورلس', nameEn: 'Maybelline New York Fit Me Matte + Poreless Foundation', brandId: 'maybelline', categoryId: 'face-makeup', size: '۳۰ میلی‌لیتر', barcode: ean13('360554022237'), purchasePrice: 510000, salePrice: 790000, minStock: 8, stock: 19, expiryOffsetDays: 380, popularity: 8, variants: ['۱۰۵ نید', '۱۲۰ کلاسیک ایوری', '۲۲۰ نچرال بیژ', '۳۱۰ ساندی بیژ'] },
  { id: 15, slug: 'maybelline-eraser-concealer', nameFa: 'کانسیلر اینستنت آنتیایج ایسر', nameEn: 'Maybelline New York Instant Anti-Age Eraser Concealer', brandId: 'maybelline', categoryId: 'face-makeup', size: '۶ میلی‌لیتر', barcode: ean13('360554075957'), purchasePrice: 390000, salePrice: 620000, minStock: 6, stock: 12, expiryOffsetDays: 300, popularity: 6, variants: ['۱۵۰ نچرال', '۱۶۰ فیر'] },
  { id: 16, slug: 'maybelline-superstay-matte-ink', nameFa: 'رژ لب مات سوپراستی مات اینک', nameEn: 'Maybelline New York SuperStay Matte Ink', brandId: 'maybelline', categoryId: 'eye-lip', size: '۵ میلی‌لیتر', barcode: ean13('360554088917'), purchasePrice: 480000, salePrice: 760000, minStock: 8, stock: 24, expiryOffsetDays: 350, popularity: 8, variants: ['۲۰ پیونیر', '۷۰ آمازون', '۱۳۰ سلف‌استارتر', '۸۰ راسر', '۱۱۰ لِویتِیتور'] },

  // Nivea
  { id: 17, slug: 'nivea-refreshing-toner', nameFa: 'تونر شاداب‌کننده صورت', nameEn: 'Nivea Refreshing Toner', brandId: 'nivea', categoryId: 'skincare', size: '۲۰۰ میلی‌لیتر', barcode: ean13('400580811194'), purchasePrice: 210000, salePrice: 340000, minStock: 10, stock: 26, expiryOffsetDays: 280, popularity: 4, variants: [] },
  { id: 18, slug: 'nivea-soft-cream', nameFa: 'کرم نیوا سافت', nameEn: 'Nivea Soft Moisturizing Cream', brandId: 'nivea', categoryId: 'body', size: '۲۰۰ میلی‌لیتر', barcode: ean13('400580883730'), purchasePrice: 240000, salePrice: 390000, minStock: 12, stock: 31, expiryOffsetDays: 310, popularity: 7, variants: [] },
  { id: 19, slug: 'nivea-hand-cream', nameFa: 'کرم دست نیوا', nameEn: 'Nivea Hand Cream', brandId: 'nivea', categoryId: 'body', size: '۱۰۰ میلی‌لیتر', barcode: ean13('400580882559'), purchasePrice: 175000, salePrice: 290000, minStock: 12, stock: 27, expiryOffsetDays: 290, popularity: 6, variants: [] },
  { id: 20, slug: 'nivea-daily-essentials-face-wash', nameFa: 'شوینده صورت دیلی اسنشالز', nameEn: 'Nivea Daily Essentials Facial Wash', brandId: 'nivea', categoryId: 'cleansers', size: '۱۵۰ میلی‌لیتر', barcode: ean13('400580813678'), purchasePrice: 260000, salePrice: 420000, minStock: 10, stock: 5, expiryOffsetDays: 12, popularity: 6, variants: [] },

  // Garnier
  { id: 21, slug: 'garnier-micellar-water', nameFa: 'آب میسلار پاک‌کننده صورت', nameEn: 'Garnier SkinActive Micellar Cleansing Water', brandId: 'garnier', categoryId: 'cleansers', size: '۱۲۵ میلی‌لیتر', barcode: ean13('360054036501'), purchasePrice: 230000, salePrice: 380000, minStock: 12, stock: 35, expiryOffsetDays: 270, popularity: 9, variants: [] },
  { id: 22, slug: 'garnier-vitamin-c-serum', nameFa: 'سرم ویتامین C روشن‌کننده', nameEn: 'Garnier SkinActive Vitamin C Serum', brandId: 'garnier', categoryId: 'skincare', size: '۳۰ میلی‌لیتر', barcode: ean13('360054132474'), purchasePrice: 470000, salePrice: 720000, minStock: 6, stock: 17, expiryOffsetDays: 180, popularity: 7, variants: [] },
  { id: 23, slug: 'garnier-fructis-shampoo', nameFa: 'شامپو فروکتیس هیر فود', nameEn: 'Garnier Fructis Hair Food Shampoo', brandId: 'garnier', categoryId: 'hair', size: '۳۵۰ میلی‌لیتر', barcode: ean13('360054138875'), purchasePrice: 310000, salePrice: 480000, minStock: 10, stock: 23, expiryOffsetDays: 340, popularity: 6, variants: [] },
  { id: 24, slug: 'garnier-hair-food-mask', nameFa: 'ماسک مو هیر فود موز', nameEn: 'Garnier Fructis Hair Food Banana Hair Mask', brandId: 'garnier', categoryId: 'hair', size: '۳۹۰ میلی‌لیتر', barcode: ean13('360054138943'), purchasePrice: 400000, salePrice: 620000, minStock: 6, stock: 3, expiryOffsetDays: -4, popularity: 5, variants: [] },

  // Dove
  { id: 25, slug: 'dove-intensive-repair-shampoo', nameFa: 'شامپو داو اینتنسیو ریپر', nameEn: 'Dove Intensive Repair Shampoo', brandId: 'dove', categoryId: 'hair', size: '۴۰۰ میلی‌لیتر', barcode: ean13('871044731527'), purchasePrice: 295000, salePrice: 460000, minStock: 10, stock: 29, expiryOffsetDays: 300, popularity: 7, variants: [] },
  { id: 26, slug: 'dove-daily-moisture-shampoo', nameFa: 'شامپو داو دیلی مویچر', nameEn: 'Dove Daily Moisture Shampoo', brandId: 'dove', categoryId: 'hair', size: '۷۰۰ میلی‌لیتر', barcode: ean13('871044745862'), purchasePrice: 440000, salePrice: 690000, minStock: 8, stock: 14, expiryOffsetDays: 280, popularity: 6, variants: [] },
  { id: 27, slug: 'dove-body-wash', nameFa: 'شوینده بدن دیپلی نوریشینگ', nameEn: 'Dove Body Wash Deeply Nourishing', brandId: 'dove', categoryId: 'body', size: '۵۰۰ میلی‌لیتر', barcode: ean13('871044712632'), purchasePrice: 330000, salePrice: 520000, minStock: 8, stock: 20, expiryOffsetDays: 260, popularity: 5, variants: [] },
  { id: 28, slug: 'dove-deodorant', nameFa: 'دئودورانت اسپری بادی‌دئو', nameEn: 'Dove Deodorant Body Spray', brandId: 'dove', categoryId: 'body', size: '۱۵۰ میلی‌لیتر', barcode: ean13('871044701987'), purchasePrice: 250000, salePrice: 410000, minStock: 12, stock: 33, expiryOffsetDays: 150, popularity: 6, variants: ['اورجینال ۴۸ ساعته', 'پودر نرم ۴۸ ساعته'] },

  // Schwarzkopf
  { id: 29, slug: 'schwarzkopf-gliss-kur-shampoo', nameFa: 'شامپو گلیس کور ریپیر شات', nameEn: 'Schwarzkopf Gliss Kur Repair Shot Shampoo', brandId: 'schwarzkopf', categoryId: 'hair', size: '۲۵۰ میلی‌لیتر', barcode: ean13('401200091356'), purchasePrice: 270000, salePrice: 430000, minStock: 10, stock: 25, expiryOffsetDays: 240, popularity: 6, variants: [] },
  { id: 30, slug: 'schwarzkopf-gliss-kur-conditioner', nameFa: 'نرم‌کننده مو گلیس کور ریپیر شات', nameEn: 'Schwarzkopf Gliss Kur Repair Shot Conditioner', brandId: 'schwarzkopf', categoryId: 'hair', size: '۲۰۰ میلی‌لیتر', barcode: ean13('401200091424'), purchasePrice: 255000, salePrice: 410000, minStock: 8, stock: 16, expiryOffsetDays: 240, popularity: 5, variants: [] },
  { id: 31, slug: 'schwarzkopf-palette-hair-color', nameFa: 'رنگ مو پالت اینتنسیو کالر', nameEn: 'Schwarzkopf Palette Intensive Color Cream', brandId: 'schwarzkopf', categoryId: 'hair', size: '۱۰۰ میلی‌لیتر', barcode: ean13('401200100297'), purchasePrice: 330000, salePrice: 520000, minStock: 8, stock: 18, expiryOffsetDays: 200, popularity: 5, variants: ['۴-۰ مشکی', '۵-۰ قهوه‌ای تیره', '۶-۰ قهوه‌ای روشن', '۸-۰ بلوند روشن'] },
  { id: 32, slug: 'schwarzkopf-taft-power-gel', nameFa: 'ژل مو تافت پاور', nameEn: 'Schwarzkopf Taft Power Styling Gel', brandId: 'schwarzkopf', categoryId: 'hair', size: '۱۵۰ میلی‌لیتر', barcode: ean13('401200096184'), purchasePrice: 190000, salePrice: 310000, minStock: 8, stock: 2, expiryOffsetDays: -20, popularity: 4, variants: [] },
];

export const brandById = (id) => brands.find((b) => b.id === id);
export const categoryById = (id) => categories.find((c) => c.id === id);
export const supplierById = (id) => suppliers.find((s) => s.id === id);
