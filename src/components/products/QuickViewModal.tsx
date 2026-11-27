import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { computeDiscountPercent, formatINR } from '../../utils/commerce';
import { SafeImage } from '../common/SafeImage';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariantIdx(0);
    setQuantity(1);
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;

  const variants = quickViewProduct.variants?.length
    ? quickViewProduct.variants
    : [
        {
          variantName: quickViewProduct.unit,
          weight: quickViewProduct.unit,
          price: quickViewProduct.price,
          originalPrice: quickViewProduct.originalPrice,
          stockQuantity: quickViewProduct.stockQuantity,
        },
      ];
  const activeVariant = variants[selectedVariantIdx] || variants[0];
  const discountPct = computeDiscountPercent(activeVariant.price, activeVariant.originalPrice);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#252A24]/50 backdrop-blur-xs"
    >
      <div className="relative bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-[#252A24]/10 shadow-xl grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-lg bg-white/95 border border-[#252A24]/10 flex items-center justify-center text-[#252A24] hover:bg-[#FAF8F0]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/3] md:aspect-auto bg-[#F2EFE2]">
          <SafeImage
            src={quickViewProduct.images?.[0]}
            alt={quickViewProduct.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs text-[#252A24]/60 mb-1">
              {quickViewProduct.farmerName} · {quickViewProduct.origin}
            </p>
            <h2 id="quick-view-title" className="font-display text-2xl font-semibold text-[#252A24]">
              {quickViewProduct.name}
            </h2>
            <div className="flex items-center gap-2 mt-1.5 text-xs text-[#252A24]/70 tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[#252A24]">
                <Star className="w-3.5 h-3.5 fill-[#A4774E] text-[#A4774E]" />
                {quickViewProduct.rating.toFixed(1)}
              </span>
              <span>· {quickViewProduct.reviewCount} reviews</span>
              <span>· {quickViewProduct.farmingMethod}</span>
            </div>

            <p className="text-sm text-[#252A24]/80 mt-3 leading-relaxed">
              {quickViewProduct.description}
            </p>

            <div className="mt-4">
              <span className="text-xs font-medium text-[#252A24]/70 block mb-2">
                Select Pack Size
              </span>
              <div className="flex flex-wrap gap-2">
                {variants.map((vr, idx) => (
                  <button
                    key={vr.variantName}
                    type="button"
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      idx === selectedVariantIdx
                        ? 'border-[#245C3A] bg-[#245C3A] text-white'
                        : 'border-[#252A24]/15 bg-[#FAF8F0] text-[#252A24] hover:border-[#245C3A]'
                    }`}
                  >
                    {vr.variantName}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-3 border-t border-[#252A24]/10">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-bold text-[#252A24]">
                  {formatINR(activeVariant.price)}
                </span>
                {activeVariant.originalPrice && activeVariant.originalPrice > activeVariant.price && (
                  <span className="text-sm text-[#252A24]/45 line-through">
                    {formatINR(activeVariant.originalPrice)}
                  </span>
                )}
                {discountPct > 0 && (
                  <span className="text-xs font-semibold text-[#245C3A]">{discountPct}% off</span>
                )}
              </div>

              <div className="inline-flex items-center border border-[#252A24]/15 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 hover:bg-[#FAF8F0]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-sm font-medium tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2 hover:bg-[#FAF8F0]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={activeVariant.stockQuantity <= 0}
                onClick={() => {
                  addToCart(quickViewProduct, activeVariant, quantity);
                  setQuickViewProduct(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C] disabled:bg-[#252A24]/25 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                {activeVariant.stockQuantity > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
              <Link
                to={`/product/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="px-4 py-2.5 rounded-lg border border-[#252A24]/20 text-sm font-medium text-[#252A24] hover:border-[#245C3A] hover:text-[#245C3A] transition-colors whitespace-nowrap"
              >
                Full Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
