import { MenuItem, ShopConfig, SpiceLevel, ToppingOption } from '../types';

const ASSET_BASE = import.meta.env.BASE_URL;

export const HERO_IMAGE = `${ASSET_BASE}src/assets/images/hero_chicken_soup_stall_1796833552696.jpg`;

export const SOUP_IMAGES: Record<string, string> = {
  classic_yakhni: `${ASSET_BASE}src/assets/images/soup_classic_yakhni_1796833552484.jpg`,
  hot_sour: `${ASSET_BASE}src/assets/images/soup_hot_sour_1796833552842.jpg`,
  chicken_corn: `${ASSET_BASE}src/assets/images/soup_chicken_corn_1796833552030.jpg`,
  shahi_special: `${ASSET_BASE}src/assets/images/soup_shahi_special_1796833554667.jpg`,
};

export const SPICE_LEVELS: SpiceLevel[] = ['mild', 'medium', 'hot', 'extra_hot'];

export const TOPPING_OPTIONS: ToppingOption[] = [
  {
    id: 'lemon_coriander',
    pricePkr: 0,
    labelBn: 'তাজা লেবু ও ধনেপাতা',
    labelEn: 'Fresh Lemon & Coriander',
    labelUr: 'تازہ لیموں اور ہرا دھنیا',
  },
  {
    id: 'crispy_papri',
    pricePkr: 20,
    labelBn: 'মচমচে ভাজা পাপড়ি',
    labelEn: 'Crispy Fried Papri',
    labelUr: 'کرسپی تلی ہوئی پاپڑی',
  },
  {
    id: 'sweet_corn_garlic',
    pricePkr: 30,
    labelBn: 'সুইট কর্ন ও ভাজা রসুন',
    labelEn: 'Sweet Corn & Roasted Garlic',
    labelUr: 'سویٹ کارن اور بھنا لہسن',
  },
  {
    id: 'boiled_egg',
    pricePkr: 40,
    labelBn: 'সেদ্ধ ডিম (১টি)',
    labelEn: 'Soft Boiled Egg',
    labelUr: 'ابلا ہوا انڈا',
  },
  {
    id: 'extra_chicken',
    pricePkr: 80,
    labelBn: 'অতিরিক্ত শ্রেডেড চিকেন',
    labelEn: 'Extra Shredded Chicken',
    labelUr: 'اضافی ریشہ چکن',
  },
];

export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    id: 'classic-yakhni',
    pricePkr: 120,
    imageKey: 'classic_yakhni',
    servingSize: '',
    available: true,
    nameBn: 'ক্লাসিক দেশি চিকেন ইয়াখনি',
    nameEn: 'Classic Desi Chicken Yakhni',
    nameUr: 'کلاسک دیسی چکن یخنی',
    descriptionBn: 'হাড় ও দেশি মসলায় ধীরে জ্বাল দেওয়া সোনালি চিকেন ব্রথ, সাথে কালো গোলমরিচ।',
    descriptionEn: 'Slow-simmered golden bone broth with tender shredded chicken and freshly cracked black pepper.',
    descriptionUr: 'ہڈیوں اور دیسی مصالحوں میں ہلکی آنچ پر پکی سنہری یخنی، کالی مرچ اور ریشہ چکن کے ساتھ۔',
  },
  {
    id: 'hot-sour-street',
    pricePkr: 150,
    imageKey: 'hot_sour',
    servingSize: '',
    available: true,
    nameBn: 'হট অ্যান্ড সাওয়ার লাহোরি সুপ',
    nameEn: 'Hot & Sour Lahori Street Soup',
    nameUr: 'ہاٹ اینڈ سار لاہوری سوپ',
    descriptionBn: 'চিলি অয়েল, ভিনেগার, কাঁচামরিচ এবং শ্রেডেড চিকেনের ঝাল-টক স্ট্রিট স্টাইল সুপ।',
    descriptionEn: 'Tangy street-cart broth infused with chili oil, crushed green chilies, soy, and pulled chicken.',
    descriptionUr: 'چلی آئل، سرکہ، کٹی ہری مرچ اور ریشہ چکن کے ساتھ چٹپٹا لاہوری اسٹریٹ سوپ۔',
  },
  {
    id: 'chicken-corn-velvet',
    pricePkr: 180,
    imageKey: 'chicken_corn',
    servingSize: '',
    available: true,
    nameBn: 'চিকেন সুইট কর্ন সুপ',
    nameEn: 'Velvet Chicken Corn Soup',
    nameUr: 'چکن سویٹ کارن سوپ',
    descriptionBn: 'মিষ্টি ভুট্টার দানা, ডিমের সিল্কি ড্রপ ও কোমল চিকেন কুচি দিয়ে ঘন সোনালি সুপ।',
    descriptionEn: 'Rich velvety chicken broth folded with sweet corn kernels, silky egg ribbons, and chili vinegar.',
    descriptionUr: 'میٹھے مکئی کے دانوں، انڈے کی ریشمی تہہ اور چکن کے ساتھ گاڑھا سنہری سوپ۔',
  },
  {
    id: 'shahi-egg-papri-bowl',
    pricePkr: 220,
    imageKey: 'shahi_special',
    servingSize: '',
    available: true,
    nameBn: 'শাহী ডিম ও পাপড়ি স্পেশাল বাটি',
    nameEn: 'Shahi Egg & Papri Special Bowl',
    nameUr: 'شاہی انڈا اور پاپڑی اسپیشل پیالہ',
    descriptionBn: 'পুরো সেদ্ধ ডিম, মচমচে পাপড়ি, ভাজা রসুন ও দ্বিগুণ চিকেনসহ আমাদের সিগনেচার বাটি।',
    descriptionEn: 'Our loaded signature bowl topped with halved boiled egg, crispy papri, toasted garlic, and double chicken.',
    descriptionUr: 'ابلا ہوا انڈا، کرسپی پاپڑی، بھنا لہسن اور ڈبل چکن کے ساتھ ہمارا خاص پیالہ۔',
  },
];

export const DEFAULT_SHOP_CONFIG: ShopConfig = {
  isOpen: true,
  showLiveOrderBoard: true,
  heroImageUrl: '',
  stallName: 'গরম গরম চিকেন সুপ',
  city: 'Lahore',
  landmark: 'Liberty Market Chowk, Gulberg III, Lahore',
  landmarkBn: 'লিবার্টি মার্কেট চক, গুলবার্গ ৩, লাহোর',
  landmarkUr: 'لبرٹی مارکیٹ چوک، گلبرگ تھری، لاہور',
  lat: 31.5105,
  lng: 74.3435,
  easypaisaNumber: '0345-8429104',
  easypaisaTitle: 'Garom Garom Soup Cart',
  jazzcashNumber: '0301-7654321',
  jazzcashTitle: 'Garom Garom Soup Cart',
};

export const PK_STREET_PRESETS = [
  {
    id: 'lahore-liberty',
    city: 'Lahore',
    landmark: 'Liberty Market Chowk, Gulberg III, Lahore',
    landmarkBn: 'লিবার্টি মার্কেট চক, গুলবার্গ ৩, লাহোর',
    landmarkUr: 'لبرٹی مارکیٹ چوک، گلبرگ تھری، لاہور',
    lat: 31.5105,
    lng: 74.3435,
  },
  {
    id: 'lahore-anarkali',
    city: 'Lahore',
    landmark: 'Anarkali Food Street Corner, Lahore',
    landmarkBn: 'আনারকলি ফুড স্ট্রিট কর্নার, লাহোর',
    landmarkUr: 'انارکلی فوڈ اسٹریٹ کارنر، لاہور',
    lat: 31.5681,
    lng: 74.3106,
  },
  {
    id: 'karachi-burns',
    city: 'Karachi',
    landmark: 'Burns Road Food Street, Saddar, Karachi',
    landmarkBn: 'বার্নস রোড ফুড স্ট্রিট, সদর, করাচি',
    landmarkUr: 'برنس روڈ فوڈ اسٹریٹ، صدر، کراچی',
    lat: 24.8568,
    lng: 67.0156,
  },
  {
    id: 'islamabad-f7',
    city: 'Islamabad',
    landmark: 'Jinnah Super Market (F-7 Markaz), Islamabad',
    landmarkBn: 'জিন্নাহ সুপার মার্কেট (এফ-৭ মারকাজ), ইসলামাবাদ',
    landmarkUr: 'جناح سپر مارکیٹ (ایف سیون مرکز)، اسلام آباد',
    lat: 33.7215,
    lng: 73.0561,
  },
];
