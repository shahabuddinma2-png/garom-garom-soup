export type Lang = 'bn' | 'en' | 'ur';

export type SpiceLevel = 'mild' | 'medium' | 'hot' | 'extra_hot';

export type PaymentMethod = 'easypaisa' | 'jazzcash' | 'cash_at_cart';

export type OrderStatusValue = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface ToppingOption {
  id: string;
  pricePkr: number;
  labelBn: string;
  labelEn: string;
  labelUr: string;
}

export interface MenuItem {
  id: string;
  nameBn: string;
  nameEn: string;
  nameUr: string;
  descriptionBn: string;
  descriptionEn: string;
  descriptionUr: string;
  pricePkr: number;
  imageKey: string;
  imageUrl?: string;
  servingSize: string;
  available: boolean;
}

export interface ShopConfig {
  isOpen: boolean;
  showLiveOrderBoard: boolean;
  heroImageUrl?: string;
  stallName: string;
  city: string;
  landmark: string;
  landmarkBn: string;
  landmarkUr: string;
  lat: number;
  lng: number;
  easypaisaNumber: string;
  easypaisaTitle: string;
  jazzcashNumber: string;
  jazzcashTitle: string;
}

export interface CartItem {
  cartId: string;
  menuItem: MenuItem;
  qty: number;
  spiceLevel: SpiceLevel;
  toppingIds: string[];
  unitTotalPkr: number;
}

export interface OrderItemPayload {
  menuId: string;
  name: string;
  qty: number;
  unitPricePkr: number;
  spiceLevel: string;
  toppings: string[];
  lineTotalPkr: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  receiptPin?: string;
  customerName: string;
  customerPhone: string;
  deliveryNote: string;
  items: OrderItemPayload[];
  paymentMethod: PaymentMethod;
  paymentReference: string;
  totalPkr: number;
  status: OrderStatusValue;
  createdAtMs?: number;
}

export interface OrderStatusDoc {
  id?: string;
  orderCode: string;
  status: OrderStatusValue;
  totalPkr: number;
  createdAtMs?: number;
}

export interface CustomerReceipt {
  orderId: string;
  orderCode: string;
  receiptPin: string;
  shopName: string;
  shopLandmark: string;
  customerName: string;
  customerPhone: string;
  deliveryNote: string;
  items: OrderItemPayload[];
  paymentMethod: PaymentMethod;
  paymentReference: string;
  totalPkr: number;
  createdAtIso: string;
}
