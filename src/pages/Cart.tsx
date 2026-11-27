import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { SafeImage } from '../components/common/SafeImage';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { calculateOrderTotals, formatINR } from '../utils/commerce';

export default function Cart() {
  const {
    cart,
    products,
    coupons,
    appliedCoupon,
    shippingConfig,
    updateCartQuantity,
    updateCartVariant,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
  } = useStore();
  const { showToast } = useToast();

  const [couponInput, setCouponInput] = useState('');
  const totals = calculateOrderTotals(cart, appliedCoupon, '', shippingConfig);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCouponCode(couponInput, totals.subtotal);
    showToast(res.message, res.ok ? 'success' : 'error');
    if (res.ok) setCouponInput('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEOHead
        title="Shopping Cart – NatureRoots"
        description="Review your farm-fresh basket, select pack weights, apply harvest coupons, and proceed to secure checkout."
      />

      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24] mb-8">
        Your Harvest Cart
      </h1>

      {cart.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#252A24]/10 p-14 text-center max-w-2xl mx-auto">
          <ShoppingBag className="w-12 h-12 text-[#245C3A]/40 mx-auto mb-4" />
          <h2 className="font-display text-2xl font-semibold text-[#252A24]">Your cart is empty</h2>
          <p className="text-sm text-[#252A24]/70 mt-2 mb-6">
            Add freshly harvested vegetables, traditional millets, or cold-pressed oils to get
            started.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
          >
            Continue Shopping
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-[#F2EFE2] rounded-xl border border-[#252A24]/10 p-4">
              <p className="text-xs font-medium text-[#252A24] mb-2">
                {totals.freeShippingRemaining > 0
                  ? `Add ${formatINR(totals.freeShippingRemaining)} more to qualify for free farm-direct shipping (threshold ${formatINR(shippingConfig.freeShippingThreshold)}).`
                  : 'Your order qualifies for free farm-direct shipping.'}
              </p>
              <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#245C3A] transition-all duration-300"
                  style={{ width: `${totals.freeShippingProgressPercent}%` }}
                />
              </div>
            </div>

            {cart.map((item) => {
              const catalogProduct = products.find((p) => p.id === item.productId);
              const variants = catalogProduct?.variants || [];
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#252A24]/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-full sm:w-28 aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden bg-[#F2EFE2] shrink-0"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-display text-lg font-semibold text-[#252A24] hover:text-[#245C3A]"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-[#252A24]/60 mt-0.5">
                          Grown by {item.farmerName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1.5 text-[#252A24]/45 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#252A24]/10">
                      <div className="flex flex-wrap items-center gap-3">
                        {variants.length > 1 ? (
                          <select
                            aria-label={`Select weight for ${item.productName}`}
                            value={item.variantName}
                            onChange={(e) => {
                              const nextVar = variants.find((v) => v.variantName === e.target.value);
                              if (nextVar) updateCartVariant(item.id, nextVar);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-xs font-medium"
                          >
                            {variants.map((vr) => (
                              <option key={vr.variantName} value={vr.variantName}>
                                {vr.variantName} ({formatINR(vr.price)})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-[#252A24]/70">{item.variantName}</span>
                        )}

                        <div className="inline-flex items-center border border-[#252A24]/15 rounded-lg">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            aria-label={`Decrease ${item.productName} quantity`}
                            className="p-1.5 hover:bg-[#FAF8F0]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            aria-label={`Increase ${item.productName} quantity`}
                            className="p-1.5 hover:bg-[#FAF8F0]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-base font-bold text-[#252A24]">
                          {formatINR(item.unitPrice * item.quantity)}
                        </p>
                        <p className="text-xs text-[#252A24]/55">
                          {formatINR(item.unitPrice)} each
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245C3A] hover:underline pt-2"
            >
              &larr; Continue Shopping
            </Link>
          </div>

          {/* Order Summary & Coupons */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#252A24]">Order Summary</h2>

            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label htmlFor="cart-coupon" className="text-xs font-semibold text-[#252A24]/80 block">
                Have a Coupon Code?
              </label>
              <div className="flex gap-2">
                <input
                  id="cart-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="HARVEST10"
                  className="flex-1 px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm uppercase font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg border border-[#245C3A] text-sm font-semibold text-[#245C3A] hover:bg-[#245C3A] hover:text-white transition-colors"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon ? (
                <div className="flex items-center justify-between text-xs text-[#245C3A] bg-[#FAF8F0] px-3 py-2 rounded-lg">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Tag className="w-3.5 h-3.5" />
                    {appliedCoupon.code} applied (-{formatINR(totals.discount)})
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-red-700 hover:underline font-medium"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-[#252A24]/60">
                  Demo codes:{' '}
                  {coupons
                    .filter((c) => c.isActive)
                    .map((c) => c.code)
                    .join(', ')}
                </p>
              )}
            </form>

            <dl className="space-y-2.5 pt-3 border-t border-[#252A24]/10 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-[#252A24]/70">Subtotal</dt>
                <dd className="font-semibold text-[#252A24]">{formatINR(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-[#245C3A]">
                  <dt>Coupon Discount</dt>
                  <dd className="font-semibold">-{formatINR(totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#252A24]/70">Delivery Charge</dt>
                <dd className="font-semibold text-[#252A24]">
                  {totals.shippingFee === 0 ? 'Free' : formatINR(totals.shippingFee)}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#252A24]/10 text-base">
                <dt className="font-semibold text-[#252A24]">Total Amount</dt>
                <dd className="font-bold text-[#245C3A] text-lg">{formatINR(totals.totalAmount)}</dd>
              </div>
            </dl>

            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C] transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
