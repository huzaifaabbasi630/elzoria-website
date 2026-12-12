import automaticRoyalBlue from '../assets/images/watch_automatic_royal_blue_1796571286091.jpg';
import champagneVintage from '../assets/images/watch_vintage_champagne_1796570540214.jpg';
import coupleSet from '../assets/images/watch_couple_set_1796570538660.jpg';
import crimsonSports from '../assets/images/watch_sports_crimson_1796570540249.jpg';
import emeraldDress from '../assets/images/watch_emerald_dress_1796570032337.jpg';
import goldChronograph from '../assets/images/watch_gold_chronograph_1796570031587.jpg';
import heroWatch from '../assets/images/hero_watch_atelier_1796570031591.jpg';
import kidsEmerald from '../assets/images/watch_kids_emerald_1796570538309.jpg';
import lifestyleBanner from '../assets/images/lifestyle_wear_your_time_1796570541563.jpg';
import ladiesEmeraldGold from '../assets/images/ladies_emerald_gold_1796573016081.jpg';
import navyRomanDress from '../assets/images/watch_navy_roman_dress_1796571282949.jpg';
import obsidianSkeleton from '../assets/images/watch_obsidian_skeleton_1796570032770.jpg';
import pandaChronograph from '../assets/images/panda_dial_chrono_1796573016263.jpg';
import roseGoldMoonphase from '../assets/images/watch_rosegold_moonphase_1796571284105.jpg';
import retroDigital from '../assets/images/watch_retro_digital_1796570539687.jpg';
import silverBauhaus from '../assets/images/silver_bauhaus_dress_1796573016786.jpg';
import steelRetroDigital from '../assets/images/watch_steel_retro_digital_1796571285605.jpg';
import steelSports from '../assets/images/watch_steel_sports_1796570031370.jpg';
import titaniumFieldDiver from '../assets/images/titanium_field_diver_1796573017494.jpg';
import twoToneExecutive from '../assets/images/watch_twotone_executive_1796571284649.jpg';
import womensRoseGold from '../assets/images/watch_womens_rosegold_1796570031568.jpg';
import collectorCoffret from '../assets/images/watch_collector_coffret_1796571285493.jpg';
import kidsNavy from '../assets/images/kids_navy_analog_1796573017582.jpg';
import coupleSteelGold from '../assets/images/couple_steel_gold_1796573016487.jpg';
import { CustomerReview, StoreSettings, WatchProduct } from '../types/watch';

export const FALLBACK_WATCH_PHOTO = heroWatch;
export const SECONDARY_FALLBACK_PHOTO = automaticRoyalBlue;
export const HERO_POSTER_IMAGE = heroWatch;
export const LIFESTYLE_BANNER_IMAGE = lifestyleBanner;

export const DEFAULT_CATEGORIES = [
  { id: 'automatic', name: 'Automatic', slug: 'Automatic', subtitle: 'Mechanical heritage', image: automaticRoyalBlue, order: 1 },
  { id: 'chronograph', name: 'Chronograph', slug: 'Chronograph', subtitle: 'Precision in motion', image: goldChronograph, order: 2 },
  { id: 'dress', name: 'Dress', slug: 'Dress', subtitle: 'Timeless refinement', image: navyRomanDress, order: 3 },
  { id: 'sports', name: 'Sports', slug: 'Sports', subtitle: 'Built for every day', image: steelSports, order: 4 },
  { id: 'digital', name: 'Digital', slug: 'Digital', subtitle: 'Retro meets modern', image: retroDigital, order: 5 },
  { id: 'womens', name: "Women's", slug: "Women's", subtitle: 'An elegant statement', image: womensRoseGold, order: 6 },
  { id: 'couple', name: 'Couple', slug: 'Couple', subtitle: 'Time, shared together', image: coupleSet, order: 7 },
  { id: 'kids', name: 'Kids', slug: 'Kids', subtitle: 'Little timekeepers', image: kidsEmerald, order: 8 },
  { id: 'vintage', name: 'Vintage', slug: 'Vintage', subtitle: 'Inspired by the past', image: champagneVintage, order: 9 },
  { id: 'executive', name: 'Executive', slug: 'Executive', subtitle: 'Polished essentials', image: twoToneExecutive, order: 10 },
  { id: 'collector', name: 'Collector', slug: 'Collector', subtitle: 'Made to be treasured', image: collectorCoffret, order: 11 },
  { id: 'field-diver', name: 'Field & Diver', slug: 'Field & Diver', subtitle: 'Ready for adventure', image: titaniumFieldDiver, order: 12 },
];

function starterProduct(
  id: string,
  name: string,
  category: string,
  series: string,
  price: number,
  image: string,
  movement: string,
  strap: string,
  badge?: string
): WatchProduct {
  return {
    id,
    name,
    category,
    series,
    price,
    salePrice: null,
    description: `${name} pairs considered detailing with dependable everyday wear.`,
    badge: badge ?? null,
    inStock: true,
    visible: true,
    featured: false,
    images: [image],
    specs: {
      caseSize: '40 mm',
      movement,
      crystal: 'Mineral Crystal',
      waterResistance: '50 Meters',
      strap,
    },
  };
}

export const DEFAULT_PRODUCTS: WatchProduct[] = [
  starterProduct('elz-automatic-obsidian', 'Obsidian Skeleton Automatic', 'Automatic', 'Atelier', 48900, obsidianSkeleton, 'Automatic', 'Stainless steel', 'Bestseller'),
  starterProduct('elz-automatic-royal', 'Royal Blue Automatic', 'Automatic', 'Heritage', 42500, automaticRoyalBlue, 'Automatic', 'Stainless steel', 'Automatic'),
  starterProduct('elz-chronograph-gold', 'Gold Heritage Chronograph', 'Chronograph', 'Heritage', 32900, goldChronograph, 'Japanese Quartz Chronograph', 'Stainless steel', 'Popular'),
  starterProduct('elz-chronograph-panda', 'Panda Dial Chronograph', 'Chronograph', 'Racing', 34900, pandaChronograph, 'Japanese Quartz Chronograph', 'Stainless steel'),
  starterProduct('elz-dress-navy', 'Navy Roman Dress Watch', 'Dress', 'Classic', 24900, navyRomanDress, 'Japanese Quartz', 'Leather'),
  starterProduct('elz-dress-emerald', 'Emerald Dress Watch', 'Dress', 'Classic', 26900, emeraldDress, 'Japanese Quartz', 'Leather'),
  starterProduct('elz-dress-bauhaus', 'Silver Bauhaus Dress Watch', 'Dress', 'Modern Classic', 28900, silverBauhaus, 'Japanese Quartz', 'Leather'),
  starterProduct('elz-sports-steel', 'Steel Sports Watch', 'Sports', 'Sport', 29900, steelSports, 'Japanese Quartz', 'Stainless steel'),
  starterProduct('elz-sports-crimson', 'Crimson Sports Chronograph', 'Sports', 'Sport', 31900, crimsonSports, 'Japanese Quartz Chronograph', 'Silicone'),
  starterProduct('elz-field-titanium', 'Titanium Field Diver', 'Field & Diver', 'Expedition', 55900, titaniumFieldDiver, 'Automatic', 'Titanium'),
  starterProduct('elz-digital-retro', 'Retro Digital Classic', 'Digital', 'Retro', 12900, retroDigital, 'Digital Quartz', 'Resin'),
  starterProduct('elz-digital-steel', 'Steel Retro Digital', 'Digital', 'Retro', 15900, steelRetroDigital, 'Digital Quartz', 'Stainless steel'),
  starterProduct('elz-womens-rosegold', "Women's Rose Gold Watch", "Women's", 'Élan', 27900, womensRoseGold, 'Japanese Quartz', 'Rose gold-tone steel'),
  starterProduct('elz-womens-emerald', 'Ladies Emerald Gold', "Women's", 'Élan', 29900, ladiesEmeraldGold, 'Japanese Quartz', 'Gold-tone steel'),
  starterProduct('elz-womens-moonphase', 'Rose Gold Moonphase', "Women's", 'Celestial', 35900, roseGoldMoonphase, 'Japanese Quartz', 'Rose gold-tone steel'),
  starterProduct('elz-vintage-champagne', 'Vintage Champagne Dial', 'Vintage', 'Heritage', 26900, champagneVintage, 'Japanese Quartz', 'Leather'),
  starterProduct('elz-executive-twotone', 'Two-Tone Executive', 'Executive', 'Executive', 31900, twoToneExecutive, 'Japanese Quartz', 'Two-tone stainless steel'),
  starterProduct('elz-couple-gift', 'Classic Couple Set', 'Couple', 'Together', 49900, coupleSet, 'Japanese Quartz', 'Stainless steel', 'Gift Set'),
  starterProduct('elz-kids-emerald', 'Emerald Kids Watch', 'Kids', 'Young Explorers', 9900, kidsEmerald, 'Japanese Quartz', 'Silicone'),
  starterProduct('elz-collector-coffret', 'Collector Coffret Set', 'Collector', 'Atelier', 69900, collectorCoffret, 'Automatic', 'Stainless steel', 'Collector'),
];

DEFAULT_PRODUCTS.slice(0, 6).forEach((product) => {
  product.featured = true;
});

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'ELZORIA',
  heroTagline: 'Timeless watches, thoughtfully chosen.',
  heroVideoUrl: '',
  whatsappNumber: '',
  phoneNumber: '',
  instagramUrl: '',
  facebookUrl: '',
  saleEnabled: false,
  saleMessage: '',
  saleEndIso: '',
};

export const CUSTOMER_REVIEWS: CustomerReview[] = [];

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function getEffectivePrice(product: WatchProduct): number {
  return product.salePrice != null && product.salePrice > 0
    ? product.salePrice
    : product.price;
}

export function normalizeWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0092')) return digits.slice(2);
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits;
}

export function triggerExternalUrl(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function whatsappUrl(phone: string, message: string): string {
  const digits = normalizeWhatsAppDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppUrl(
  product: WatchProduct,
  phone: string
): string {
  return whatsappUrl(
    phone,
    `Assalam-o-Alaikum, I would like to know more about ${product.name} (${formatPKR(
      getEffectivePrice(product)
    )}).`
  );
}

interface OrderWhatsAppDetails {
  orderNumber: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  items: Array<{ product: WatchProduct; quantity: number }>;
  total: number;
  whatsappNumber: string;
}

export function buildOrderWhatsAppUrl(order: OrderWhatsAppDetails): string {
  const lines = [
    `Assalam-o-Alaikum ELZORIA, I have placed order ${order.orderNumber}.`,
    `Name: ${order.fullName}`,
    `Phone: ${order.phone}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
    'Items:',
    ...order.items.map(
      ({ product, quantity }) =>
        `- ${product.name} x${quantity} (${formatPKR(
          getEffectivePrice(product) * quantity
        )})`
    ),
    `Total: ${formatPKR(order.total)}`,
  ];
  if (order.notes.trim()) lines.push(`Notes: ${order.notes.trim()}`);
  return whatsappUrl(order.whatsappNumber, lines.join('\n'));
}
