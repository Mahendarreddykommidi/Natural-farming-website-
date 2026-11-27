export type UserRole = 'customer' | 'farmer' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
  createdAt?: string;
}

export interface Farmer {
  id: string;
  userId: string;
  farmName: string;
  farmerName: string;
  location: string;
  state: string;
  experienceYears: number;
  description: string;
  farmingPractices: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  avatarUrl: string;
  isDemo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
}

export interface ProductVariant {
  variantName: string;
  weight: string;
  price: number;
  originalPrice?: number;
  stockQuantity: number;
}

export interface Product {
  id: string;
  farmerId: string;
  farmerUserId: string;
  farmerName: string;
  farmerLocation: string;
  categoryId: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  unit: string;
  stockQuantity: number;
  images: string[];
  variants: ProductVariant[];
  farmingMethod: string;
  origin: string;
  harvestDate?: string;
  packagingDetails?: string;
  storageInstructions?: string;
  nutritionalInfo?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  isFeatured: boolean;
  isVerifiedCertification: boolean;
  certificationLabel?: string;
  rating: number;
  reviewCount: number;
  popularityScore: number;
  isDemo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  slug: string;
  image: string;
  farmerId: string;
  farmerName: string;
  variantName: string;
  weight: string;
  unitPrice: number;
  quantity: number;
  updatedAt?: string;
}

export type PaymentMethod = 'razorpay' | 'upi' | 'card' | 'netbanking' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus =
  | 'Order Placed'
  | 'Payment Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  farmerId: string;
  farmerName: string;
  productName: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  image?: string;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface ShippingAddressSnapshot {
  fullName: string;
  phone: string;
  email: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  deliveryInstructions?: string;
}

export interface Order {
  id: string;
  userId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  tax: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  shippingAddress: ShippingAddressSnapshot;
  items: OrderItem[];
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
  timeline: OrderTimelineEntry[];
  farmerIds: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  productId: string;
  rating: number;
  comment: string;
  verifiedPurchase?: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrder: number;
  expiryDate?: string;
  isActive: boolean;
  description?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ShippingRuleConfig {
  flatShippingFee: number;
  remoteAreaSurcharge: number;
  freeShippingThreshold: number;
  taxRatePercent: number;
  codEnabled: boolean;
  codMaxOrderValue: number;
  codHandlingFee: number;
  metroPrefixes: string[];
  remotePrefixes: string[];
  unserviceablePrefixes: string[];
}

export interface HomeBannerConfig {
  headline: string;
  subheadline: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  announcementBar: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  city: string;
  role: string;
  rating: number;
  quote: string;
  avatarUrl: string;
  isDemo?: boolean;
}
