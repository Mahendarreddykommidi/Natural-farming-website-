import type {
  CartItem,
  Coupon,
  OrderStatus,
  Product,
  ShippingRuleConfig,
} from '../types';

export const DEFAULT_SHIPPING_CONFIG: ShippingRuleConfig = {
  flatShippingFee: 60,
  remoteAreaSurcharge: 40,
  freeShippingThreshold: 799,
  taxRatePercent: 0,
  codEnabled: true,
  codMaxOrderValue: 5000,
  codHandlingFee: 0,
  metroPrefixes: ['11', '40', '50', '56', '60', '70'],
  remotePrefixes: ['17', '18', '19', '78', '79'],
  unserviceablePrefixes: ['00', '99'],
};

export interface PincodeEstimateResult {
  valid: boolean;
  serviceable: boolean;
  zone: 'metro' | 'standard' | 'remote' | 'unserviceable';
  shippingFee: number;
  codAvailable: boolean;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  message: string;
}

export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode.trim());
}

export function evaluatePincodeShipping(
  pincode: string,
  subtotalAfterDiscount: number,
  config: ShippingRuleConfig = DEFAULT_SHIPPING_CONFIG,
  paymentMethod: string = 'razorpay'
): PincodeEstimateResult {
  const clean = pincode.trim();
  if (!isValidIndianPincode(clean)) {
    return {
      valid: false,
      serviceable: false,
      zone: 'unserviceable',
      shippingFee: config.flatShippingFee,
      codAvailable: false,
      estimatedDaysMin: 0,
      estimatedDaysMax: 0,
      message: 'Enter a valid 6-digit Indian PIN code (cannot start with 0).',
    };
  }

  const prefix2 = clean.slice(0, 2);
  if (config.unserviceablePrefixes.includes(prefix2)) {
    return {
      valid: true,
      serviceable: false,
      zone: 'unserviceable',
      shippingFee: 0,
      codAvailable: false,
      estimatedDaysMin: 0,
      estimatedDaysMax: 0,
      message: `Delivery is currently unavailable for PIN ${clean}.`,
    };
  }

  const isMetro = config.metroPrefixes.includes(prefix2);
  const isRemote = config.remotePrefixes.includes(prefix2);
  const zone: PincodeEstimateResult['zone'] = isMetro
    ? 'metro'
    : isRemote
    ? 'remote'
    : 'standard';

  const qualifiesFree = subtotalAfterDiscount >= config.freeShippingThreshold && subtotalAfterDiscount > 0;
  let baseShipping = qualifiesFree ? 0 : config.flatShippingFee + (isRemote ? config.remoteAreaSurcharge : 0);

  const codAvailable =
    config.codEnabled &&
    !isRemote &&
    subtotalAfterDiscount <= config.codMaxOrderValue;

  if (paymentMethod === 'cod' && codAvailable) {
    baseShipping += config.codHandlingFee;
  }

  const estimatedDaysMin = isMetro ? 2 : isRemote ? 5 : 3;
  const estimatedDaysMax = isMetro ? 3 : isRemote ? 7 : 5;

  return {
    valid: true,
    serviceable: true,
    zone,
    shippingFee: Math.max(0, Math.round(baseShipping)),
    codAvailable,
    estimatedDaysMin,
    estimatedDaysMax,
    message: qualifiesFree
      ? `Free farm-direct shipping unlocked (${estimatedDaysMin}–${estimatedDaysMax} business days based on zone config).`
      : `Estimated transit: ${estimatedDaysMin}–${estimatedDaysMax} business days based on configured ${zone} zone.`,
  };
}

export function calculateSubtotal(items: Pick<CartItem, 'unitPrice' | 'quantity'>[]): number {
  return items.reduce((sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(0, item.quantity), 0);
}

export function validateAndCalculateCoupon(
  subtotal: number,
  coupon: Coupon | null | undefined,
  nowDate: Date = new Date()
): { valid: boolean; discount: number; reason?: string } {
  if (!coupon) {
    return { valid: false, discount: 0, reason: 'Coupon code not found.' };
  }
  if (!coupon.isActive) {
    return { valid: false, discount: 0, reason: 'This coupon is currently inactive.' };
  }
  if (coupon.expiryDate) {
    const expiry = new Date(coupon.expiryDate);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < nowDate.getTime()) {
      return { valid: false, discount: 0, reason: 'This coupon has expired.' };
    }
  }
  if (subtotal < coupon.minimumOrder) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of ₹${coupon.minimumOrder} required for ${coupon.code}.`,
    };
  }

  const rawDiscount =
    coupon.discountType === 'percentage'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  const discount = Math.min(subtotal, Math.max(0, Math.round(rawDiscount)));
  return { valid: true, discount };
}

export interface OrderTotalsBreakdown {
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  totalAmount: number;
  freeShippingRemaining: number;
  freeShippingProgressPercent: number;
}

export function calculateOrderTotals(
  items: Pick<CartItem, 'unitPrice' | 'quantity'>[],
  coupon: Coupon | null | undefined,
  pincode: string,
  config: ShippingRuleConfig = DEFAULT_SHIPPING_CONFIG,
  paymentMethod: string = 'razorpay',
  nowDate: Date = new Date()
): OrderTotalsBreakdown {
  const subtotal = Math.round(calculateSubtotal(items));
  const couponResult = coupon ? validateAndCalculateCoupon(subtotal, coupon, nowDate) : { valid: false, discount: 0 };
  const discount = couponResult.valid ? couponResult.discount : 0;
  const netSubtotal = Math.max(0, subtotal - discount);

  let shippingFee = 0;
  if (netSubtotal > 0) {
    if (isValidIndianPincode(pincode)) {
      const est = evaluatePincodeShipping(pincode, netSubtotal, config, paymentMethod);
      shippingFee = est.shippingFee;
    } else {
      shippingFee = netSubtotal >= config.freeShippingThreshold ? 0 : config.flatShippingFee;
      if (paymentMethod === 'cod' && config.codEnabled) {
        shippingFee += config.codHandlingFee;
      }
    }
  }

  const tax = Math.round((netSubtotal * Math.max(0, config.taxRatePercent)) / 100);
  const totalAmount = Math.max(0, netSubtotal + shippingFee + tax);
  const freeShippingRemaining = Math.max(0, config.freeShippingThreshold - netSubtotal);
  const freeShippingProgressPercent =
    config.freeShippingThreshold > 0
      ? Math.min(100, Math.round((netSubtotal / config.freeShippingThreshold) * 100))
      : 100;

  return {
    subtotal,
    discount,
    shippingFee,
    tax,
    totalAmount,
    freeShippingRemaining,
    freeShippingProgressPercent,
  };
}

export function canCancelOrder(status: OrderStatus): boolean {
  return status === 'Order Placed' || status === 'Payment Confirmed' || status === 'Processing';
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function computeDiscountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price || originalPrice <= 0) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export interface ProductFilterOptions {
  search?: string;
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  farmerOrLocation?: string;
  farmingMethod?: string;
  inStockOnly?: boolean;
  sortBy?: 'popularity' | 'price-asc' | 'price-desc' | 'newest';
}

export function filterAndSortProducts(products: Product[], filters: ProductFilterOptions): Product[] {
  const query = (filters.search || '').trim().toLowerCase();
  const farmerLoc = (filters.farmerOrLocation || '').trim().toLowerCase();
  const method = (filters.farmingMethod || '').trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (p.approvalStatus !== 'approved') return false;
    if (query) {
      const hay = `${p.name} ${p.description} ${p.farmerName} ${p.origin} ${p.categorySlug}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (filters.categorySlug && filters.categorySlug !== 'all' && p.categorySlug !== filters.categorySlug) {
      return false;
    }
    if (typeof filters.minPrice === 'number' && p.price < filters.minPrice) return false;
    if (typeof filters.maxPrice === 'number' && p.price > filters.maxPrice) return false;
    if (farmerLoc && farmerLoc !== 'all') {
      const hay = `${p.farmerName} ${p.farmerLocation} ${p.origin}`.toLowerCase();
      if (!hay.includes(farmerLoc)) return false;
    }
    if (method && method !== 'all' && p.farmingMethod.toLowerCase() !== method) {
      return false;
    }
    if (filters.inStockOnly && p.stockQuantity <= 0) return false;
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'newest':
      sorted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      break;
    case 'popularity':
    default:
      sorted.sort((a, b) => (b.popularityScore || 0) - (a.popularityScore || 0));
      break;
  }

  return sorted;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
