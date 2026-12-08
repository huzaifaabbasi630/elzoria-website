export type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name-asc' | 'newest';

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface ProductSpecs {
  caseSize: string;
  movement: string;
  crystal: string;
  waterResistance: string;
  strap: string;
}

export interface WatchProduct {
  id: string;
  name: string;
  category: string;
  series?: string;
  price: number;
  salePrice?: number | null;
  description: string;
  badge?: string | null;
  inStock: boolean;
  visible: boolean;
  featured: boolean;
  images: string[];
  specs: ProductSpecs;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  subtitle?: string;
  image: string;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItemLine {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  items: OrderItemLine[];
  total: number;
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSettings {
  storeName: string;
  heroTagline: string;
  heroVideoUrl: string;
  whatsappNumber: string;
  phoneNumber: string;
  instagramUrl: string;
  facebookUrl: string;
  saleEnabled: boolean;
  saleMessage: string;
  saleEndIso: string;
  updatedAt?: unknown;
}

export interface CartItem {
  product: WatchProduct;
  quantity: number;
}

export interface CustomerReview {
  id: string;
  name: string;
  city: string;
  watchPurchased: string;
  rating: number;
  comment: string;
  date: string;
}
