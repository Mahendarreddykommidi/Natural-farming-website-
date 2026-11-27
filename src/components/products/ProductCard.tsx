import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Product } from '../../types';
import { computeDiscountPercent, formatINR } from '../../utils/commerce';
import { SafeImage } from '../common/SafeImage';

interface ProductCardProps {
  product: Product;
  layout?: 'grid' | 'list';
}

export function ProductCard({ product, layout = 'grid' }: ProductCardProps) {
  const { addToCart, toggleWishlist, wishlistIds, setQuickViewProduct } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const discountPct = computeDiscountPercent(product.price, product.originalPrice);
  const inStock = product.stockQuantity > 0;

  if (layout === 'list') {
    return (
      <article className="group bg-white rounded-2xl border border-[#252A24]/10 p-4 flex flex-col sm:flex-row gap-5 transition-all hover:shadow-md">
        <Link
          to={`/product/${product.slug}`}
          className="relative w-full sm:w-56 aspect-[4/3] rounded-xl overflow-hidden bg-[#F2EFE2] shrink-0"
        >
          <SafeImage
            src={product.images?.[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>
        <div className="flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#252A24]/60 mb-1">
              <span className="truncate">
                {product.farmerName} · {product.unit}
              </span>
              <span className="inline-flex items-center gap-1 text-[#252A24] font-medium tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#A4774E] text-[#A4774E]" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>
            <Link to={`/product/${product.slug}`}>
              <h3 className="font-display text-lg font-semibold text-[#252A24] group-hover:text-[#245C3A] transition-colors">
                {product.name}
              </h3>
            </Link>
            <p className="text-sm text-[#252A24]/70 mt-1 line-clamp-2">{product.description}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#245C3A]">
              <span>{product.farmingMethod}</span>
              {product.isVerifiedCertification && product.certificationLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold">{product.certificationLabel}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#252A24]/10">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-lg font-bold text-[#252A24]">{formatINR(product.price)}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-sm text-[#252A24]/45 line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-[#245C3A]">
                    {discountPct}% off
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id, product.name)}
                aria-label={`${isWishlisted ? 'Remove' : 'Save'} ${product.name} to wishlist`}
                className={`p-2 rounded-lg border transition-colors ${
                  isWishlisted
                    ? 'border-[#A4774E] bg-[#A4774E]/10 text-[#A4774E]'
                    : 'border-[#252A24]/15 text-[#252A24]/70 hover:text-[#245C3A]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setQuickViewProduct(product)}
                aria-label={`Quick view ${product.name}`}
                className="p-2 rounded-lg border border-[#252A24]/15 text-[#252A24]/70 hover:text-[#245C3A] transition-colors"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={() => addToCart(product)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#245C3A] text-white text-sm font-medium hover:bg-[#1B462C] disabled:bg-[#252A24]/25 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                {inStock ? 'Add to Cart' : 'Out of Stock'}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-white rounded-2xl border border-[#252A24]/10 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F2EFE2] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images?.[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id, product.name)}
            aria-label={`${isWishlisted ? 'Remove' : 'Save'} ${product.name} to wishlist`}
            className={`w-8 h-8 rounded-lg flex items-center justify-center bg-white/95 border border-[#252A24]/10 shadow-sm transition-colors ${
              isWishlisted ? 'text-[#A4774E]' : 'text-[#252A24]/70 hover:text-[#245C3A]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/95 border border-[#252A24]/10 text-[#252A24]/70 hover:text-[#245C3A] shadow-sm transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#252A24]/60 mb-1">
            <span className="truncate">{product.farmerName}</span>
            <span className="inline-flex items-center gap-1 text-[#252A24] font-medium tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 fill-[#A4774E] text-[#A4774E]" />
              {product.rating.toFixed(1)}
              <span className="text-[#252A24]/50">({product.reviewCount})</span>
            </span>
          </div>

          <Link to={`/product/${product.slug}`}>
            <h3 className="font-display text-base font-semibold text-[#252A24] group-hover:text-[#245C3A] transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <div className="mt-1 text-xs text-[#252A24]/65 flex flex-wrap items-center gap-1.5">
            <span>{product.unit}</span>
            <span aria-hidden="true">·</span>
            <span className={inStock ? 'text-[#245C3A] font-medium' : 'text-red-700 font-medium'}>
              {inStock ? 'In Stock' : 'Out of Stock'}
            </span>
            {product.isVerifiedCertification && product.certificationLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#245C3A] font-medium">{product.certificationLabel}</span>
              </>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-[#252A24]/10 flex items-center justify-between gap-2">
          <div className="tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-[#252A24]">{formatINR(product.price)}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#252A24]/45 line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            {discountPct > 0 && (
              <p className="text-[11px] font-semibold text-[#245C3A]">{discountPct}% off</p>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#245C3A] text-white text-xs font-semibold hover:bg-[#1B462C] disabled:bg-[#252A24]/25 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
