import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculateSubtotal,
  canCancelOrder,
  computeDiscountPercent,
  DEFAULT_SHIPPING_CONFIG,
  evaluatePincodeShipping,
  filterAndSortProducts,
  isValidIndianPincode,
  validateAndCalculateCoupon,
} from './commerce';
import type { Coupon, Product } from '../types';

test('PIN code validation rejects invalid codes and accepts valid Indian PINs', () => {
  assert.equal(isValidIndianPincode('560001'), true);
  assert.equal(isValidIndianPincode('012345'), false);
  assert.equal(isValidIndianPincode('56001'), false);
  assert.equal(isValidIndianPincode('56A001'), false);
});

test('Shipping calculation handles metro, remote, free threshold, and unserviceable PINs', () => {
  const metroBelow = evaluatePincodeShipping('560001', 400, DEFAULT_SHIPPING_CONFIG);
  assert.equal(metroBelow.serviceable, true);
  assert.equal(metroBelow.zone, 'metro');
  assert.equal(metroBelow.shippingFee, 60);
  assert.equal(metroBelow.codAvailable, true);

  const remoteBelow = evaluatePincodeShipping('790001', 400, DEFAULT_SHIPPING_CONFIG);
  assert.equal(remoteBelow.serviceable, true);
  assert.equal(remoteBelow.zone, 'remote');
  assert.equal(remoteBelow.shippingFee, 100);
  assert.equal(remoteBelow.codAvailable, false);

  const metroFree = evaluatePincodeShipping('560001', 900, DEFAULT_SHIPPING_CONFIG);
  assert.equal(metroFree.shippingFee, 0);

  const blocked = evaluatePincodeShipping('990001', 500, DEFAULT_SHIPPING_CONFIG);
  assert.equal(blocked.serviceable, false);
});

test('Coupon validation enforces active flag, minimum order, expiry, and cap at subtotal', () => {
  const pctCoupon: Coupon = {
    id: 'c1',
    code: 'HARVEST10',
    discountType: 'percentage',
    discountValue: 10,
    minimumOrder: 500,
    expiryDate: '2027-12-31',
    isActive: true,
  };

  assert.deepEqual(
    validateAndCalculateCoupon(600, pctCoupon, new Date('2026-11-01')),
    { valid: true, discount: 60 }
  );

  const belowMin = validateAndCalculateCoupon(300, pctCoupon, new Date('2026-11-01'));
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.discount, 0);

  const expired = validateAndCalculateCoupon(600, pctCoupon, new Date('2028-01-02'));
  assert.equal(expired.valid, false);

  const bigFixed: Coupon = {
    id: 'c2',
    code: 'BIG',
    discountType: 'fixed',
    discountValue: 1000,
    minimumOrder: 100,
    isActive: true,
  };
  assert.equal(validateAndCalculateCoupon(450, bigFixed).discount, 450);
});

test('Order totals combine subtotal, coupon discount, shipping, and free shipping progress', () => {
  const items = [
    { unitPrice: 250, quantity: 2 },
    { unitPrice: 150, quantity: 1 },
  ];
  assert.equal(calculateSubtotal(items), 650);

  const coupon: Coupon = {
    id: 'c1',
    code: 'HARVEST10',
    discountType: 'percentage',
    discountValue: 10,
    minimumOrder: 500,
    isActive: true,
  };

  const totals = calculateOrderTotals(items, coupon, '560001', DEFAULT_SHIPPING_CONFIG, 'razorpay');
  assert.equal(totals.subtotal, 650);
  assert.equal(totals.discount, 65);
  assert.equal(totals.shippingFee, 60);
  assert.equal(totals.totalAmount, 645);
  assert.equal(totals.freeShippingRemaining, 214);
});

test('Order cancellation is restricted to early statuses', () => {
  assert.equal(canCancelOrder('Order Placed'), true);
  assert.equal(canCancelOrder('Payment Confirmed'), true);
  assert.equal(canCancelOrder('Processing'), true);
  assert.equal(canCancelOrder('Shipped'), false);
  assert.equal(canCancelOrder('Delivered'), false);
});

test('Discount percentage computation handles missing or lower original prices safely', () => {
  assert.equal(computeDiscountPercent(180, 225), 20);
  assert.equal(computeDiscountPercent(180, 180), 0);
  assert.equal(computeDiscountPercent(180, undefined), 0);
});

test('Product filtering and sorting honors approval status, category, stock, search, and price sort', () => {
  const sampleProducts: Product[] = [
    {
      id: 'p1',
      farmerId: 'f1',
      farmerUserId: 'u1',
      farmerName: 'Green Valley Farm',
      farmerLocation: 'Srikakulam',
      categoryId: 'c1',
      categorySlug: 'traditional-millets',
      name: 'Foxtail Millet',
      slug: 'foxtail-millet',
      description: 'Unpolished millet',
      price: 160,
      unit: '1kg',
      stockQuantity: 25,
      images: [],
      variants: [],
      farmingMethod: 'Zero Budget Natural Farming',
      origin: 'Srikakulam, Andhra Pradesh',
      approvalStatus: 'approved',
      isFeatured: true,
      isVerifiedCertification: false,
      rating: 4.8,
      reviewCount: 12,
      popularityScore: 95,
    },
    {
      id: 'p2',
      farmerId: 'f2',
      farmerUserId: 'u2',
      farmerName: 'Hill Spice Grove',
      farmerLocation: 'Wayanad',
      categoryId: 'c2',
      categorySlug: 'natural-spices',
      name: 'Organic Turmeric Powder',
      slug: 'organic-turmeric-powder',
      description: 'Sun-dried turmeric',
      price: 240,
      unit: '500g',
      stockQuantity: 0,
      images: [],
      variants: [],
      farmingMethod: 'Organic Agroforestry',
      origin: 'Wayanad, Kerala',
      approvalStatus: 'approved',
      isFeatured: true,
      isVerifiedCertification: true,
      rating: 4.9,
      reviewCount: 20,
      popularityScore: 99,
    },
    {
      id: 'p3',
      farmerId: 'f1',
      farmerUserId: 'u1',
      farmerName: 'Green Valley Farm',
      farmerLocation: 'Srikakulam',
      categoryId: 'c1',
      categorySlug: 'traditional-millets',
      name: 'Unapproved Millet',
      slug: 'unapproved-millet',
      description: 'Pending approval',
      price: 120,
      unit: '1kg',
      stockQuantity: 10,
      images: [],
      variants: [],
      farmingMethod: 'Zero Budget Natural Farming',
      origin: 'Srikakulam',
      approvalStatus: 'pending',
      isFeatured: false,
      isVerifiedCertification: false,
      rating: 0,
      reviewCount: 0,
      popularityScore: 10,
    },
  ];

  const approvedOnly = filterAndSortProducts(sampleProducts, {});
  assert.equal(approvedOnly.length, 2);

  const inStockAsc = filterAndSortProducts(sampleProducts, { inStockOnly: true, sortBy: 'price-asc' });
  assert.equal(inStockAsc.length, 1);
  assert.equal(inStockAsc[0].id, 'p1');

  const searchTurmeric = filterAndSortProducts(sampleProducts, { search: 'turmeric' });
  assert.equal(searchTurmeric.length, 1);
  assert.equal(searchTurmeric[0].id, 'p2');
});
