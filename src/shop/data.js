// Storefront mock catalogue.
// The 32 products of the in-store demo are reused, enriched with storefront-only
// presentation data (ratings, short copy, discounts) and joined by 16 beauty
// products in categories the shop did not carry before: perfume, tools, nails, gifts.
// Everything here is display data — no backend, no real stock.

import { products as adminProducts, brands as adminBrands } from '../data/catalog.js';
import { availableImages } from '../data/images.js';

/* ───────── Categories ───────── */

export const categories = [
  { id: 'skincare', name: 'مراقبت پوست', icon: 'droplet', tint: 'from-[#fdf1f4] to-[#fbf7f8]', blurb: 'سرم، کرم و ضدآفتاب' },
  { id: 'makeup', name: 'آرایش صورت و چشم', icon: 'palette', tint: 'from-[#fbeef2] to-[#fdf8f9]', blurb: 'کرم پودر، رژ و ریمل' },
  { id: 'hair', name: 'مراقبت مو', icon: 'scissors', tint: 'from-[#f7eff3] to-[#fbf8fa]', blurb: 'شامپو، ماسک و رنگ مو' },
  { id: 'body', name: 'بهداشت بدن', icon: 'leaf', tint: 'from-[#fdf3f0] to-[#fbf8f7]', blurb: 'شوینده، کرم و دئودورانت' },
  { id: 'perfume', name: 'عطر و ادکلن', icon: 'sparkles', tint: 'from-[#f6edf3] to-[#fbf7fa]', blurb: 'رایحه‌های ماندگار' },
  { id: 'tools', name: 'ابزار آرایشی', icon: 'brush', tint: 'from-[#f2edf5] to-[#faf7fb]', blurb: 'براش، اسفنج و پنس' },
  { id: 'nails', name: 'آرایش ناخن', icon: 'heart', tint: 'from-[#fdeef1] to-[#fcf7f8]', blurb: 'لاک و مراقبت ناخن' },
  { id: 'gift', name: 'ست هدیه', icon: 'gift', tint: 'from-[#faeff3] to-[#fdf8f9]', blurb: 'هدیه‌های آماده' },
];

export const categoryById = (id) => categories.find((c) => c.id === id);

/* ───────── Brands ───────── */

const extraBrands = [
  { id: 'dior', nameFa: 'دیور', nameEn: 'Dior' },
  { id: 'chanel', nameFa: 'شنل', nameEn: 'Chanel' },
  { id: 'lancome', nameFa: 'لانکوم', nameEn: 'Lancôme' },
  { id: 'armaf', nameFa: 'آرمف', nameEn: 'Armaf' },
  { id: 'rasasi', nameFa: 'رساسی', nameEn: 'Rasasi' },
  { id: 'real-techniques', nameFa: 'ریل تکنیکز', nameEn: 'Real Techniques' },
  { id: 'beautyblender', nameFa: 'بیوتی بلندر', nameEn: 'Beautyblender' },
  { id: 'tweezerman', nameFa: 'تویزرمن', nameEn: 'Tweezerman' },
  { id: 'shiseido', nameFa: 'شیسیدو', nameEn: 'Shiseido' },
  { id: 'ecotools', nameFa: 'اکوتولز', nameEn: 'EcoTools' },
  { id: 'essie', nameFa: 'اسی', nameEn: 'Essie' },
  { id: 'opi', nameFa: 'اوپی‌آی', nameEn: 'OPI' },
];

export const brands = [...adminBrands.map((b) => ({ ...b })), ...extraBrands];
export const brandById = (id) => brands.find((b) => b.id === id);

/* ───────── Category copy used by generated descriptions ───────── */

const CATEGORY_COPY = {
  skincare: {
    concern: 'آبرسانی، تقویت سد دفاعی و شفافیت پوست',
    badges: [
      { label: 'بدون پارابن', icon: 'ban' },
      { label: 'مناسب پوست حساس', icon: 'shield' },
      { label: 'تأییدشده توسط متخصص پوست', icon: 'circle-check' },
    ],
    long: 'با فرمولی سبک و جذب سریع، پوست را بدون احساس سنگینی آبرسانی می‌کند. ترکیبات مؤثر آن به تقویت سد دفاعی پوست کمک می‌کند و برای استفاده روزانه زیر آرایش نیز مناسب است.',
    usage: ['صورت را با شوینده ملایم بشویید و با حوله نرم خشک کنید.', 'مقدار کمی از محصول را روی پوست تمیز و خشک بمالید و با حرکت رو به بالا ماساژ دهید.', 'صبح و شب استفاده کنید و در طول روز از ضدآفتان غافل نشوید.'],
  },
  makeup: {
    concern: 'پوشش یکدست، ماندگاری بالا و بافتی سبک',
    badges: [
      { label: 'بافت سبک', icon: 'sparkles' },
      { label: 'ماندگاری بالا', icon: 'clock' },
      { label: 'بدون تست حیوانی', icon: 'heart' },
    ],
    long: 'بافتی نرم و قابل ترکیب دارد که به‌راحتی روی پوست پخش می‌شود و پوششی طبیعی و یکدست می‌سازد. برای استفاده روزانه و مهمانی‌های طولانی طراحی شده است.',
    usage: ['پوست را تمیز و مرطوب کنید و کمی پرایمر بزنید تا آرایش ماندگارتر شود.', 'محصول را به‌آرامی روی پوست پخش کنید و لبه‌ها را محو کنید.', 'در پایان روز با آرایش‌پاک‌کننده ملایم پاک کنید و پوست را مرطوب نگه دارید.'],
  },
  hair: {
    concern: 'ترمیم، آبرسانی و درخشندگی مو',
    badges: [
      { label: 'مناسب موی رنگ‌شده', icon: 'droplet' },
      { label: 'بدون سولفات', icon: 'ban' },
      { label: 'رایحه ملایم', icon: 'sparkles' },
    ],
    long: 'موها را از ریشه تا ساقه تغذیه می‌کند و به کاهش خشکی و موخوره کمک می‌کند. نتیجه، موهایی نرم، درخشان و خوش‌حالت است.',
    usage: ['موها را با شامپو بشویید و آب اضافی را با حوله بگیرید.', 'مقدار مناسب را از ساقه تا نوک موها اعمال کنید و ۳ تا ۵ دقیقه صبر کنید.', 'با آب فراوان آبکشی کنید و در صورت نیاز هر هفته تکرار کنید.'],
  },
  body: {
    concern: 'نرمی، لطافت و مراقبت روزانه پوست بدن',
    badges: [
      { label: 'جذب سریع', icon: 'clock' },
      { label: 'بدون پارابن', icon: 'ban' },
      { label: 'رایحه ملایم', icon: 'sparkles' },
    ],
    long: 'بافتی مخملی دارد که به‌سرعت جذب می‌شود و پوست را نرم و مرطوب نگه می‌دارد. برای استفاده روزانه و بعد از حمام مناسب است.',
    usage: ['پوست را با آب ولرم بشویید و خشک کنید.', 'مقدار مناسب را روی پوست تمیز و خشک ماساژ دهید تا کاملاً جذب شود.', 'برای نتیجه بهتر هر روز و بلافاصله بعد از حمام استفاده کنید.'],
  },
  perfume: {
    concern: 'رایحه‌ای ماندگار برای لحظه‌های خاص',
    badges: [
      { label: 'ادوپرفیوم', icon: 'sparkles' },
      { label: 'ماندگاری ۸+ ساعت', icon: 'clock' },
      { label: 'مناسب چهار فصل', icon: 'sun' },
    ],
    long: 'ترکیبی متعادل از نت‌های آغازین تازه، قلب گلی و پایه‌ای گرم دارد. روی پوست و لباس ماندگاری خوبی دارد و برای استفاده روزانه و شب مناسب است.',
    lead: 'رایحه‌ای ماندگار برای لحظه‌های خاص است.',
    usage: ['روی پوست تمیز و مرطوب اسپری کنید؛ رایحه روی پوست آبرسانی‌شده ماندگارتر است.', 'روی نبض‌ها (مچ، گردن و پشت گوش) از فاصله ۱۵ سانتی‌متر اسپری کنید و به‌جای مالش، بگذارید خشک شود.', 'برای ماندگاری بیشتر، یک لایه بادی‌لوشن بدون بو یا هم‌رایحه قبل از عطر استفاده کنید.'],
  },
  tools: {
    concern: 'دقت، کیفیت و دوام در آرایش روزانه',
    badges: [
      { label: 'قابل شست‌وشو', icon: 'droplet' },
      { label: 'کیفیت حرفه‌ای', icon: 'star' },
      { label: 'ساخته‌شده برای دوام', icon: 'shield' },
    ],
    long: 'با متریال باکیفیت و طراحی ارگونومیک ساخته شده تا نتیجه‌ای یکدست و حرفه‌ای بسازد. بعد از هر بار استفاده با آب و شوینده ملایم تمیز شود.',
    usage: ['قبل از اولین استفاده و بعد از هر بار استفاده، ابزار را با شوینده ملایم بشویید.', 'محصول را با حرکت‌های ملایم و رو به بالا استفاده کنید تا نتیجه‌ای یکدست بگیرید.', 'بگذارید در هوای آزاد خشک شود و آن را دور از رطوبت نگه دارید.'],
  },
  nails: {
    concern: 'رنگی براق با ماندگاری بالا',
    badges: [
      { label: 'خشک‌شوی سریع', icon: 'clock' },
      { label: 'براقیت بالا', icon: 'sparkles' },
      { label: 'بدون فرمالدهید', icon: 'ban' },
    ],
    long: 'فرمولی روان دارد که به‌راحتی روی ناخن پخش می‌شود و رنگ یکدستی می‌سازد. با دو لایه، براقیت و ماندگاری بیشتر می‌شود.',
    usage: ['ناخن‌ها را تمیز کنید، سطح را صاف کنید و یک لایه بیس‌کوت بزنید.', 'یک لایه نازک لاک بزنید و بعد از دو دقیقه لایه دوم را اضافه کنید.', 'با تاپ‌کوت براق تمام کنید و اجازه دهید کاملاً خشک شود.'],
  },
  gift: {
    concern: 'هدیه‌ای کامل برای عاشقان زیبایی',
    badges: [
      { label: 'بسته‌بندی هدیه', icon: 'gift' },
      { label: 'چند محصول', icon: 'box' },
      { label: 'ارزش خرید بالا', icon: 'tag' },
    ],
    long: 'مجموعه‌ای هماهنگ از محصولات پرفروش، در بسته‌بندی آماده هدیه. انتخابی مناسب برای تولد، سالگرد و مناسبت‌های خاص.',
    lead: 'هدیه‌ای کامل برای عاشقان زیبایی است.',
    usage: ['جعبه را باز کنید و محصولات داخل آن را بررسی کنید؛ همه‌گی آماده استفاده هستند.', 'هر محصول را طبق راهنمای روی بسته‌بندی‌اش و به‌ترتیب لایه‌های مراقبتی استفاده کنید.', 'برای هدیه دادن، فقط کارت هدیه را بنویسید و پلمپ بسته‌بندی را تا لحظه هدیه دادن باز نکنید.'],
  },
};

/** Opening sentence of a product description, phrased naturally per category. */
const categoryLead = (copy) => copy.lead ?? `برای ${copy.concern} طراحی شده است.`;

/** Three short "how to use" steps for a category. */
export const usageSteps = (categoryId) => CATEGORY_COPY[categoryId]?.usage ?? CATEGORY_COPY.skincare.usage;

/* ───────── Existing 32 products: storefront presentation layer ───────── */

const CAT_MAP = {
  skincare: 'skincare',
  cleansers: 'skincare',
  'face-makeup': 'makeup',
  'eye-lip': 'makeup',
  hair: 'hair',
  body: 'body',
};

const SHORT = {
  'lrp-anthelios-xl-spf50': 'ضدآفتاب سبک با SPF50+ و محافظت وسیع',
  'lrp-vitamin-c10-serum': 'سرم روشن‌کننده با ویتامین C خالص',
  'lrp-toleriane-dermo-cleanser': 'پاک‌کننده ملایم برای پوست حساس',
  'lrp-redermic-r-eyes': 'کرم دور چشم ضدچین‌وچروک با رتینول',
  'cerave-moisturizing-cream': 'مرطوب‌کننده غنی با سرامید برای پوست خشک',
  'cerave-foaming-cleanser': 'شوینده کف‌کننده برای پوست چرب و مختلط',
  'cerave-eye-repair-cream': 'کرم دور چشم با هیالورونیک اسید',
  'cerave-moisturizing-lotion': 'لوسیون سبک و آبرسان برای بدن',
  'loreal-color-riche-matte-lipstick': 'رژ لب مات با رنگ غنی و ماندگار',
  'loreal-infallible-foundation': 'کرم پودر ۲۴ ساعته با پوشش طبیعی',
  'loreal-revitalift-serum': 'سرم هیالورونیک اسید ضدچین‌وچروک',
  'loreal-elseve-extraordinary-oil': 'روغن موی مغذی برای درخشندگی',
  'maybelline-sky-high-mascara': 'ریمل حجم‌دهنده با برس انعطاف‌پذیر',
  'maybelline-fit-me-foundation': 'کرم پودر مات با پوشش یکدست',
  'maybelline-eraser-concealer': 'کانسیلر با اپلیکاتور اسفنجی',
  'maybelline-superstay-matte-ink': 'رژ لب مایع مات با ماندگاری بالا',
  'nivea-refreshing-toner': 'تونر شاداب‌کننده با ویتامین E',
  'nivea-soft-cream': 'کرم همه‌کاره با جذب سریع',
  'nivea-hand-cream': 'کرم دست مغذی برای پوست خشک',
  'nivea-daily-essentials-face-wash': 'ژل شوینده صورت با آلوئه‌ورا',
  'garnier-micellar-water': 'آب میسلار پاک‌کننده آرایش و آلودگی',
  'garnier-vitamin-c-serum': 'سرم روشن‌کننده با ویتامین C و نیاسینامید',
  'garnier-fructis-shampoo': 'شامپو تقویت‌کننده مو با عصاره میوه',
  'garnier-hair-food-mask': 'ماسک ۳ کاره مو با رایحه موز',
  'dove-intensive-repair-shampoo': 'شامپو ترمیم‌کننده برای موهای آسیب‌دیده',
  'dove-daily-moisture-shampoo': 'شامپو آبرسان روزانه برای موهای معمولی',
  'dove-body-wash': 'شوینده بدن با کرم مغذی',
  'dove-deodorant': 'اسپری ضدتعریق با محافظت ۴۸ ساعته',
  'schwarzkopf-gliss-kur-shampoo': 'شامپو ترمیم‌کننده برای موهای آسیب',
  'schwarzkopf-gliss-kur-conditioner': 'نرم‌کننده مو با اثر فوری',
  'schwarzkopf-palette-hair-color': 'رنگ موی دائمی با پوشش کامل',
  'schwarzkopf-taft-power-gel': 'ژل مو با ثبات قوی و بدون چسبندگی',
};

const roundPrice = (n) => Math.round(n / 10000) * 10000;

const mapExisting = (p) => {
  const cat = CAT_MAP[p.categoryId] ?? 'skincare';
  const copy = CATEGORY_COPY[cat];
  const brand = adminBrands.find((b) => b.id === p.brandId);
  const disc = p.id % 3 === 0 ? 15 : p.id % 7 === 0 ? 20 : 0;
  const oldPrice = disc ? roundPrice(p.salePrice / (1 - disc / 100)) : null;
  const rating = Math.round((4.2 + ((p.id * 7) % 8) / 10) * 10) / 10;
  return {
    id: `p${p.id}`,
    slug: p.slug,
    name: p.nameFa,
    nameEn: p.nameEn,
    brandId: p.brandId,
    brand: brand?.nameFa ?? '',
    brandEn: brand?.nameEn ?? '',
    categoryId: cat,
    size: p.size,
    price: p.salePrice,
    oldPrice,
    discount: oldPrice ? Math.round(((oldPrice - p.salePrice) / oldPrice) * 100) : 0,
    rating,
    reviews: 14 + ((p.id * 37) % 240),
    sold: 60 + ((p.popularity * 41 + p.id * 13) % 860),
    short: SHORT[p.slug] ?? copy.concern,
    description: `${p.nameFa} از ${brand?.nameFa ?? ''} ${categoryLead(copy)} ${copy.long}`,
    badges: copy.badges,
    variants: p.variants ?? [],
    inStock: p.stock > 0,
    lowStock: p.stock > 0 && p.stock <= 4,
    isNew: [2, 11, 16, 22, 29].includes(p.id),
    bestseller: p.popularity >= 8,
    tint: categoryById(cat)?.tint ?? 'from-[#fbf7f8] to-[#fdfafa]',
  };
};

/* ───────── 16 new storefront-only products ───────── */

const newProducts = [
  {
    slug: 'dior-jadore-edp',
    name: 'ادوپرفیوم ژادور',
    nameEn: "Dior J'adore Eau de Parfum",
    brandId: 'dior',
    categoryId: 'perfume',
    size: '۵۰ میلی‌لیتر',
    price: 8900000,
    oldPrice: 9800000,
    rating: 4.8,
    reviews: 326,
    sold: 412,
    short: 'رایحه گلی و گرم، نماد ظرافت',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'chanel-coco-mademoiselle-edp',
    name: 'ادوپرفیوم کوکو مادمازل',
    nameEn: 'Chanel Coco Mademoiselle Eau de Parfum',
    brandId: 'chanel',
    categoryId: 'perfume',
    size: '۵۰ میلی‌لیتر',
    price: 9450000,
    oldPrice: null,
    rating: 4.9,
    reviews: 288,
    sold: 367,
    short: 'شرقی و مدرن با نت‌های مرکبات و چوب',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'lancome-la-vie-est-belle-edp',
    name: 'ادوپرفیوم لا وی است بل',
    nameEn: 'Lancôme La Vie Est Belle Eau de Parfum',
    brandId: 'lancome',
    categoryId: 'perfume',
    size: '۵۰ میلی‌لیتر',
    price: 7800000,
    oldPrice: 8600000,
    rating: 4.7,
    reviews: 241,
    sold: 298,
    short: 'شیرین، گلی و زنانه با ماندگاری بالا',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'armaf-club-de-nuit-intense',
    name: 'ادوپرفیوم کلاب د نوئیت اینتنس',
    nameEn: 'Armaf Club de Nuit Intense Man',
    brandId: 'armaf',
    categoryId: 'perfume',
    size: '۱۰۵ میلی‌لیتر',
    price: 2450000,
    oldPrice: 2900000,
    rating: 4.6,
    reviews: 512,
    sold: 1040,
    short: 'رایحه مردانه گرم با نت چرم و وانیل',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'rasasi-hawas-edp',
    name: 'ادوپرفیوم هاواس',
    nameEn: 'Rasasi Hawas for Him',
    brandId: 'rasasi',
    categoryId: 'perfume',
    size: '۱۰۰ میلی‌لیتر',
    price: 3150000,
    oldPrice: null,
    rating: 4.5,
    reviews: 198,
    sold: 344,
    short: 'تازه و آبدار با نت سیب و چوب صندل',
    variants: [],
    isNew: false,
    bestseller: false,
  },
  {
    slug: 'real-techniques-miracle-complexion-sponge',
    name: 'اسفنج آرایشی میراکل کامپلکشن',
    nameEn: 'Real Techniques Miracle Complexion Sponge',
    brandId: 'real-techniques',
    categoryId: 'tools',
    size: '۱ عدد',
    price: 420000,
    oldPrice: null,
    rating: 4.6,
    reviews: 176,
    sold: 520,
    short: 'اسفنج چندکاره برای پوشش یکدست',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'beautyblender-original',
    name: 'اسفنج آرایشی اورجینال',
    nameEn: 'Beautyblender Original Makeup Sponge',
    brandId: 'beautyblender',
    categoryId: 'tools',
    size: '۱ عدد',
    price: 780000,
    oldPrice: 890000,
    rating: 4.7,
    reviews: 204,
    sold: 388,
    short: 'اسفنج افسانه‌ای برای فینیش طبیعی',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'tweezerman-slant-tweezers',
    name: 'پنس ابرو اسلنت',
    nameEn: 'Tweezerman Slant Tweezers',
    brandId: 'tweezerman',
    categoryId: 'tools',
    size: '۱ عدد',
    price: 1250000,
    oldPrice: null,
    rating: 4.8,
    reviews: 96,
    sold: 148,
    short: 'دقت بالا با فولاد ضدزنگ',
    variants: [],
    isNew: false,
    bestseller: false,
  },
  {
    slug: 'shiseido-eyelash-curler',
    name: 'فرمژه شیسیدو',
    nameEn: 'Shiseido Eyelash Curler 213',
    brandId: 'shiseido',
    categoryId: 'tools',
    size: '۱ عدد',
    price: 1680000,
    oldPrice: null,
    rating: 4.8,
    reviews: 132,
    sold: 172,
    short: 'فرمژه حرفه‌ای با فرم چشم ایرانی',
    variants: [],
    isNew: false,
    bestseller: false,
  },
  {
    slug: 'ecotools-start-the-day-brush-set',
    name: 'ست براش آرایشی اکوتولز',
    nameEn: 'EcoTools Start the Day Brush Set',
    brandId: 'ecotools',
    categoryId: 'tools',
    size: '۵ عدد',
    price: 950000,
    oldPrice: 1150000,
    rating: 4.5,
    reviews: 84,
    sold: 210,
    short: 'پنج براش ضروری با موی مصنوعی نرم',
    variants: [],
    isNew: true,
    bestseller: false,
  },
  {
    slug: 'essie-ballet-slippers',
    name: 'لاک ناخن باله اسلیپرز',
    nameEn: 'Essie Nail Polish Ballet Slippers',
    brandId: 'essie',
    categoryId: 'nails',
    size: '۱۳٫۵ میلی‌لیتر',
    price: 480000,
    oldPrice: null,
    rating: 4.7,
    reviews: 164,
    sold: 460,
    short: 'صورتی پودری کلاسیک و همیشه‌محبوب',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'opi-bubble-bath',
    name: 'لاک ناخن بابِل بث',
    nameEn: 'OPI Nail Lacquer Bubble Bath',
    brandId: 'opi',
    categoryId: 'nails',
    size: '۱۵ میلی‌لیتر',
    price: 620000,
    oldPrice: 720000,
    rating: 4.6,
    reviews: 142,
    sold: 356,
    short: 'نودی صورتی با فینیش براق',
    variants: [],
    isNew: false,
    bestseller: false,
  },
  {
    slug: 'maybelline-color-show-nail-polish',
    name: 'لاک ناخن کالر شو',
    nameEn: 'Maybelline Color Show Nail Polish',
    brandId: 'maybelline',
    categoryId: 'nails',
    size: '۷ میلی‌لیتر',
    price: 210000,
    oldPrice: null,
    rating: 4.3,
    reviews: 118,
    sold: 680,
    short: 'رنگ‌های جسور با خشک‌شوی سریع',
    variants: ['صورتی ۱۰۱', 'قرمز ۲۲۰', 'نود ۳۳۰'],
    isNew: false,
    bestseller: false,
  },
  {
    slug: 'loreal-revitalift-gift-set',
    name: 'ست هدیه مراقبت پوست روویتالیفت',
    nameEn: "L'Oréal Paris Revitalift Gift Set",
    brandId: 'loreal',
    categoryId: 'gift',
    size: '۳ محصول',
    price: 1890000,
    oldPrice: 2300000,
    rating: 4.6,
    reviews: 76,
    sold: 190,
    short: 'سرم، کرم و کرم دور چشم در یک بسته',
    variants: [],
    isNew: false,
    bestseller: true,
  },
  {
    slug: 'dove-pamper-gift-set',
    name: 'ست هدیه مراقبت داو',
    nameEn: 'Dove Pamper Gift Set',
    brandId: 'dove',
    categoryId: 'gift',
    size: '۳ محصول',
    price: 1250000,
    oldPrice: null,
    rating: 4.4,
    reviews: 58,
    sold: 132,
    short: 'شوینده، لوسیون و دئودورانت',
    variants: [],
    isNew: true,
    bestseller: false,
  },
  {
    slug: 'garnier-hair-food-gift-set',
    name: 'ست مراقبت مو هیر فود',
    nameEn: 'Garnier Fructis Hair Food Gift Set',
    brandId: 'garnier',
    categoryId: 'gift',
    size: '۳ محصول',
    price: 1450000,
    oldPrice: 1700000,
    rating: 4.5,
    reviews: 63,
    sold: 158,
    short: 'شامپو، ماسک و نرم‌کننده موز',
    variants: [],
    isNew: true,
    bestseller: false,
  },
];

const buildNew = (p) => {
  const copy = CATEGORY_COPY[p.categoryId];
  const brand = brandById(p.brandId);
  return {
    id: `n-${p.slug}`,
    ...p,
    brand: brand?.nameFa ?? '',
    brandEn: brand?.nameEn ?? '',
    discount: p.oldPrice ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0,
    description: `${p.name} از ${brand?.nameFa ?? ''} ${categoryLead(copy)} ${copy.long}`,
    badges: copy.badges,
    inStock: true,
    lowStock: p.slug === 'shiseido-eyelash-curler',
    tint: categoryById(p.categoryId)?.tint ?? 'from-[#fbf7f8] to-[#fdfafa]',
  };
};

export const products = [...adminProducts.map(mapExisting), ...newProducts.map(buildNew)];

/* ───────── Helpers ───────── */

export const productBySlug = (slug) => products.find((p) => p.slug === slug);
export const productById = (id) => products.find((p) => p.id === id);

export const brandsOfCategory = (catId) => {
  const ids = new Set(products.filter((p) => p.categoryId === catId).map((p) => p.brandId));
  return brands.filter((b) => ids.has(b.id));
};

export const categoryCount = (catId) => products.filter((p) => p.categoryId === catId).length;

// Images sourced for the storefront-only products. Kept separate from the admin
// registry so the admin demo keeps working unchanged.
export const extraImageSlugs = new Set([
  'dior-jadore-edp',
  'chanel-coco-mademoiselle-edp',
  'lancome-la-vie-est-belle-edp',
  'armaf-club-de-nuit-intense',
  'rasasi-hawas-edp',
  'real-techniques-miracle-complexion-sponge',
  'beautyblender-original',
  'tweezerman-slant-tweezers',
  'shiseido-eyelash-curler',
  'ecotools-start-the-day-brush-set',
  'essie-ballet-slippers',
  'opi-bubble-bath',
  'maybelline-color-show-nail-polish',
  'loreal-revitalift-gift-set',
  'dove-pamper-gift-set',
  'garnier-hair-food-gift-set',
]);

export const hasImage = (slug) => availableImages.has(slug) || extraImageSlugs.has(slug);

/* ───────── Promo codes (mock) ───────── */

export const promoCodes = [
  { code: 'AVINA10', type: 'percent', value: 10, max: 300000, min: 0, label: '۱۰٪ تخفیف روی کل سبد' },
  { code: 'BEAUTY15', type: 'percent', value: 15, max: 500000, min: 1000000, label: '۱۵٪ تخفیف برای خرید بالای ۱ میلیون' },
  { code: 'WELCOME', type: 'fixed', value: 100000, max: 100000, min: 800000, label: '۱۰۰ هزار تومان تخفیف خوش‌آمدگویی' },
];

/* ───────── Reviews (deterministic mock) ───────── */

const REVIEW_NAMES = ['نگار محمدی', 'سارا احمدی', 'مریم رضایی', 'الهام کریمی', 'پریسا موسوی', 'شیما نادری', 'فاطمه حسینی', 'آیدا صادقی'];
const REVIEW_TEXTS = [
  'کیفیتش عالیه، دقیقاً همون چیزی بود که انتظار داشتم. بسته‌بندی هم سالم رسید.',
  'رایحه/بافت خیلی خوبی داره و برای پوست من که حساسه هیچ مشکلی ایجاد نکرد.',
  'ارسال سریع بود و محصول اصل به دستم رسید. حتماً دوباره سفارش می‌دم.',
  'قیمت نسبت به کیفیت منطقیه. استفاده روزانه‌ام شده و راضی‌ام.',
  'بعد از چند بار استفاده تفاوت رو حس کردم. پیشنهاد می‌کنم.',
];

export function reviewsFor(product) {
  const base = product.reviews;
  return Array.from({ length: 3 }, (_, i) => ({
    name: REVIEW_NAMES[(product.slug.length + i * 3) % REVIEW_NAMES.length],
    rating: Math.max(3, Math.round(product.rating) - (i === 2 ? 1 : 0)),
    date: `۱۴۰۵/۰${(i % 9) + 1}/۱${i + 2}`,
    text: REVIEW_TEXTS[(product.slug.length + i) % REVIEW_TEXTS.length],
    helpful: Math.max(2, Math.round(base / (i + 4))),
  }));
}

/* ───────── Iranian provinces for checkout ───────── */

export const provinces = [
  'تهران', 'البرز', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی', 'آذربایجان غربی',
  'خوزستان', 'گیلان', 'مازندران', 'کرمان', 'یزد', 'قم', 'مرکزی', 'همدان', 'کرمانشاه',
  'گلستان', 'سیستان و بلوچستان', 'هرمزگان', 'بوشهر', 'اردبیل', 'زنجان', 'قزوین',
  'لرستان', 'کردستان', 'چهارمحال و بختیاری', 'کهگیلویه و بویراحمد', 'سمنان', 'ایلام',
  'خراسان شمالی', 'خراسان جنوبی',
];
