import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateOrderTotals, formatINR } from '../../utils/commerce';
import { SafeImage } from '../common/SafeImage';

export function CartDrawer() {
  const {
    cart,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    appliedCoupon,
    shippingConfig,
  } = useStore();

  if (!isCartDrawerOpen) return null;

  const totals = calculateOrderTotals(cart, appliedCoupon, '', shippingConfig);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      className="fixed inset-0 z-50 flex justify-end bg-[#252A24]/45 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-[#FAF8F0] h-full flex flex-col shadow-2xl border-l border-[#252A24]/10">
        <div className="px-5 py-4 bg-white border-b border-[#252A24]/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#245C3A]" />
            <h2 className="font-display text-lg font-semibold text-[#252A24]">
              Your Harvest Basket
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="p-1.5 rounded-lg hover:bg-[#FAF8F0] text-[#252A24]/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="px-5 py-3 bg-[#F2EFE2] border-b border-[#252A24]/10">
          <p className="text-xs font-medium text-[#252A24] mb-1.5">
            {totals.freeShippingRemaining > 0
              ? `Add ${formatINR(totals.freeShippingRemaining)} more for free farm-direct shipping`
              : 'You have unlocked free farm-direct shipping!'}
          </p>
          <div className="w-full h-1.5 bg-white rounded-full overflow-hidden">
            <div
              className="h-full bg-[#245C3A] transition-all duration-300"
              style={{ width: `${totals.freeShippingProgressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="text-center py-16 px-4">
              <ShoppingBag className="w-10 h-10 text-[#245C3A]/40 mx-auto mb-3" />
              <p className="font-display text-lg font-medium text-[#252A24]">Your basket is empty</p>
              <p className="text-sm text-[#252A24]/65 mt-1 mb-5">
                Explore fresh vegetables, traditional millets, and small-batch pantry staples.
              </p>
              <Link
                to="/shop"
                onClick={() => setIsCartDrawerOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-medium hover:bg-[#1B462C]"
              >
                Browse Produce
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-[#252A24]/10 p-3 flex gap-3"
              >
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F2EFE2] shrink-0">
                  <SafeImage
                    src={item.image}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setIsCartDrawerOpen(false)}
                      className="text-sm font-semibold text-[#252A24] hover:text-[#245C3A] truncate"
                    >
                      {item.productName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.productName}`}
                      className="text-[#252A24]/45 hover:text-red-700 p-0.5 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#252A24]/60 mt-0.5">
                    {item.variantName} · {item.farmerName}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#252A24]/15 rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        aria-label={`Decrease ${item.productName} quantity`}
                        className="p-1.5 hover:bg-[#FAF8F0]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        aria-label={`Increase ${item.productName} quantity`}
                        className="p-1.5 hover:bg-[#FAF8F0]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#252A24] tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 bg-white border-t border-[#252A24]/10 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#252A24]/70">Subtotal</span>
              <span className="font-bold text-[#252A24] tabular-nums">
                {formatINR(totals.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#252A24]/60">
              <span>Estimated Delivery</span>
              <span className="tabular-nums">
                {totals.shippingFee === 0 ? 'Free' : formatINR(totals.shippingFee)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                to="/cart"
                onClick={() => setIsCartDrawerOpen(false)}
                className="px-4 py-2.5 rounded-lg border border-[#252A24]/20 text-center text-sm font-semibold text-[#252A24] hover:border-[#245C3A]"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setIsCartDrawerOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
