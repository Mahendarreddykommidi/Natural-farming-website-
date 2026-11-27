import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Heart,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Star,
  Truck,
} from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { SafeImage } from '../components/common/SafeImage';
import { ProductCard } from '../components/products/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { submitProductReview } from '../services/firestoreService';
import {
  computeDiscountPercent,
  evaluatePincodeShipping,
  formatINR,
} from '../utils/commerce';

export default function ProductDetails() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, farmers, reviews, addToCart, toggleWishlist, wishlistIds, shippingConfig, addLocalReview } =
    useStore();
  const { firebaseUser, profile } = useAuth();
  const { showToast } = useToast();

  const product = products.find((p) => p.slug === slug);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState('');
  const [pinEstimate, setPinEstimate] = useState<ReturnType<typeof evaluatePincodeShipping> | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedImageIdx(0);
    setSelectedVariantIdx(0);
    setQuantity(1);
  }, [slug]);

  if (!product) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#252A24]">Product not found</h1>
        <p className="text-sm text-[#252A24]/70 mt-2 mb-6">
          This item may be pending farmer approval or no longer listed.
        </p>
        <Link
          to="/shop"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-medium"
        >
          Back to Shop
        </Link>
      </main>
    );
  }

  const farmer = farmers.find((f) => f.id === product.farmerId);
  const variants = product.variants?.length
    ? product.variants
    : [
        {
          variantName: product.unit,
          weight: product.unit,
          price: product.price,
          originalPrice: product.originalPrice,
          stockQuantity: product.stockQuantity,
        },
      ];
  const activeVariant = variants[selectedVariantIdx] || variants[0];
  const discountPct = computeDiscountPercent(activeVariant.price, activeVariant.originalPrice);
  const isWishlisted = wishlistIds.includes(product.id);
  const inStock = activeVariant.stockQuantity > 0 && product.stockQuantity > 0;
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug && p.approvalStatus === 'approved')
    .slice(0, 4);

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = evaluatePincodeShipping(pincode, activeVariant.price * quantity, shippingConfig);
    setPinEstimate(res);
  };

  const handleBuyNow = () => {
    addToCart(product, activeVariant, quantity);
    navigate('/checkout');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      showToast('Please sign in to submit a customer review.', 'info');
      navigate('/login');
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('Please write at least a short sentence about the product.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const saved = await submitProductReview({
        userId: firebaseUser.uid,
        userName: profile?.fullName || firebaseUser.displayName || 'Verified Customer',
        productId: product.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
        verifiedPurchase: true,
        isDemo: false,
      });
      addLocalReview(saved);
      setReviewComment('');
      showToast('Thank you! Your review has been published.');
    } catch {
      showToast('Unable to submit review. Make sure your email is verified.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 sm:pb-14">
      <SEOHead
        title={`${product.name} – NatureRoots`}
        description={product.description}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description,
          brand: { '@type': 'Brand', name: product.farmerName },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: activeVariant.price,
            availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#252A24]/60 mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-[#245C3A]">
          Home
        </Link>
        <span>/</span>
        <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-[#245C3A]">
          {product.categorySlug.replace(/-/g, ' ')}
        </Link>
        <span>/</span>
        <span className="text-[#252A24] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Contiguous Product Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F2EFE2] border border-[#252A24]/10">
            <SafeImage
              src={product.images?.[selectedImageIdx] || product.images?.[0]}
              alt={product.name}
              priority
              className="w-full h-full object-cover"
            />
          </div>
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`View image ${idx + 1} of ${product.name}`}
                  className={`w-20 aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors ${
                    idx === selectedImageIdx ? 'border-[#245C3A]' : 'border-transparent opacity-75'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#245C3A] font-medium mb-2">
              <Link to={farmer ? `/farmers/${farmer.id}` : '/farmers'} className="hover:underline">
                {product.farmerName}
              </Link>
              <span aria-hidden="true">·</span>
              <span>{product.origin}</span>
              {product.isVerifiedCertification && product.certificationLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {product.certificationLabel}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-2.5 text-sm text-[#252A24]/70 tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-[#252A24]">
                <Star className="w-4 h-4 fill-[#A4774E] text-[#A4774E]" />
                {product.rating.toFixed(1)}
              </span>
              <span>
                · {productReviews.length} {productReviews.length === 1 ? 'customer review' : 'customer reviews'}
              </span>
              <span>· {inStock ? `${activeVariant.stockQuantity} in stock` : 'Out of stock'}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-5">
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-3xl font-bold text-[#252A24]">
                {formatINR(activeVariant.price)}
              </span>
              {activeVariant.originalPrice && activeVariant.originalPrice > activeVariant.price && (
                <>
                  <span className="text-base text-[#252A24]/45 line-through">
                    {formatINR(activeVariant.originalPrice)}
                  </span>
                  <span className="text-sm font-semibold text-[#245C3A]">{discountPct}% off</span>
                </>
              )}
              <span className="text-xs text-[#252A24]/60 ml-auto">Incl. of all farm handling</span>
            </div>

            {/* Weight Variations */}
            <div>
              <span className="text-xs font-semibold text-[#252A24]/80 block mb-2">
                Pack Weight / Variant
              </span>
              <div className="flex flex-wrap gap-2">
                {variants.map((vr, idx) => (
                  <button
                    key={vr.variantName}
                    type="button"
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      idx === selectedVariantIdx
                        ? 'border-[#245C3A] bg-[#245C3A] text-white'
                        : 'border-[#252A24]/15 bg-[#FAF8F0] text-[#252A24] hover:border-[#245C3A]'
                    }`}
                  >
                    {vr.variantName} · {formatINR(vr.price)}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity + Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center border border-[#252A24]/20 rounded-xl bg-[#FAF8F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 hover:bg-white rounded-l-xl"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 hover:bg-white rounded-r-xl"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                data-testid="pdp-add-to-cart"
                disabled={!inStock}
                onClick={() => addToCart(product, activeVariant, quantity)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C] disabled:bg-[#252A24]/25 transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Cart
              </button>

              <button
                type="button"
                disabled={!inStock}
                onClick={handleBuyNow}
                className="px-5 py-3 rounded-xl bg-[#A4774E] text-white text-sm font-semibold hover:bg-[#8E6540] disabled:bg-[#252A24]/25 transition-colors whitespace-nowrap"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id, product.name)}
                aria-label="Add to wishlist"
                className={`p-3 rounded-xl border transition-colors ${
                  isWishlisted
                    ? 'border-[#A4774E] bg-[#A4774E]/10 text-[#A4774E]'
                    : 'border-[#252A24]/20 text-[#252A24]/70 hover:text-[#245C3A]'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* PIN Code Shipping Estimate */}
            <form onSubmit={handleCheckPin} className="pt-4 border-t border-[#252A24]/10 space-y-2">
              <label htmlFor="pdp-pincode" className="text-xs font-semibold text-[#252A24]/80 block">
                Check Delivery &amp; COD Availability
              </label>
              <div className="flex gap-2">
                <input
                  id="pdp-pincode"
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit PIN (e.g. 560001)"
                  className="flex-1 px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg border border-[#245C3A] text-sm font-semibold text-[#245C3A] hover:bg-[#245C3A] hover:text-white transition-colors"
                >
                  Check
                </button>
              </div>
              {pinEstimate && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    pinEstimate.serviceable ? 'text-[#245C3A]' : 'text-red-700'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {pinEstimate.message}
                    {pinEstimate.serviceable &&
                      ` · ${pinEstimate.codAvailable ? 'COD available' : 'Prepaid only'}`}
                  </span>
                </p>
              )}
            </form>
          </div>

          {/* Description & Farm Traceability */}
          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#252A24] mb-2">
                About This Harvest
              </h2>
              <p className="text-sm text-[#252A24]/80 leading-relaxed">{product.description}</p>
            </div>

            <div className="border-t border-[#252A24]/10 pt-4">
              <h3 className="font-display text-base font-semibold text-[#252A24] mb-3 flex items-center gap-2">
                <Sprout className="w-4 h-4 text-[#245C3A]" />
                Farm-to-Customer Traceability
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
                <div>
                  <dt className="text-[#252A24]/55">Grower / Collective</dt>
                  <dd className="font-semibold text-[#252A24] mt-0.5">{product.farmerName}</dd>
                </div>
                <div>
                  <dt className="text-[#252A24]/55">Origin</dt>
                  <dd className="font-semibold text-[#252A24] mt-0.5 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#245C3A]" />
                    {product.origin}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#252A24]/55">Farming Practice</dt>
                  <dd className="font-semibold text-[#252A24] mt-0.5">{product.farmingMethod}</dd>
                </div>
                {product.harvestDate && (
                  <div>
                    <dt className="text-[#252A24]/55">Harvest Lot</dt>
                    <dd className="font-semibold text-[#252A24] mt-0.5">{product.harvestDate}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[#252A24]/55">Certification Status</dt>
                  <dd className="font-semibold text-[#245C3A] mt-0.5 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {product.isVerifiedCertification && product.certificationLabel
                      ? product.certificationLabel
                      : 'Natural farming practice (no formal organic certificate on file)'}
                  </dd>
                </div>
                {product.packagingDetails && (
                  <div>
                    <dt className="text-[#252A24]/55">Packaging</dt>
                    <dd className="font-medium text-[#252A24] mt-0.5">{product.packagingDetails}</dd>
                  </div>
                )}
                {product.storageInstructions && (
                  <div className="sm:col-span-2">
                    <dt className="text-[#252A24]/55">Storage Instructions</dt>
                    <dd className="font-medium text-[#252A24] mt-0.5">
                      {product.storageInstructions}
                    </dd>
                  </div>
                )}
                {product.nutritionalInfo && (
                  <div className="sm:col-span-2">
                    <dt className="text-[#252A24]/55">Nutritional Notes</dt>
                    <dd className="font-medium text-[#252A24] mt-0.5">{product.nutritionalInfo}</dd>
                  </div>
                )}
              </dl>
            </div>

            {farmer && (
              <div className="border-t border-[#252A24]/10 pt-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-[#F2EFE2] shrink-0">
                    <SafeImage
                      src={farmer.avatarUrl}
                      alt={farmer.farmerName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#252A24]">{farmer.farmerName}</p>
                    <p className="text-xs text-[#252A24]/60">
                      {farmer.experienceYears} yrs experience · {farmer.location}
                    </p>
                  </div>
                </div>
                <Link
                  to={`/farmers/${farmer.id}`}
                  className="text-xs font-semibold text-[#245C3A] hover:underline whitespace-nowrap"
                >
                  Visit Farm &rarr;
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="mt-16 pt-12 border-t border-[#252A24]/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#252A24]">
            Customer Reviews ({productReviews.length})
          </h2>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#252A24]/65 bg-white rounded-xl border border-[#252A24]/10 p-6">
              No reviews yet for this harvest lot. Be the first to share your kitchen feedback.
            </p>
          ) : (
            <div className="space-y-3">
              {productReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white rounded-xl border border-[#252A24]/10 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#252A24]">{rev.userName}</span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-xs text-[#245C3A]">
                          <PackageCheck className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      )}
                      {rev.isDemo && (
                        <span className="text-[11px] text-[#252A24]/50">· Demo Review</span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#A4774E] text-[#A4774E]" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#252A24]/80">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-[#252A24]">Write a Review</h3>
            <div>
              <label htmlFor="rev-rating" className="text-xs font-semibold text-[#252A24]/75 block mb-1.5">
                Rating
              </label>
              <select
                id="rev-rating"
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Very Fresh</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Needs Improvement</option>
              </select>
            </div>
            <div>
              <label htmlFor="rev-comment" className="text-xs font-semibold text-[#252A24]/75 block mb-1.5">
                Your Experience
              </label>
              <textarea
                id="rev-comment"
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share freshness, taste, packaging, or cooking notes..."
                className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C] disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : firebaseUser ? 'Submit Review' : 'Sign In to Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#252A24]/10">
          <h2 className="font-display text-2xl font-semibold text-[#252A24] mb-6">
            More From This Harvest Category
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Add-to-Cart Bar (<= 15% mobile height) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#252A24]/15 px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
        <div className="tabular-nums">
          <p className="text-xs text-[#252A24]/60">{activeVariant.variantName}</p>
          <p className="text-base font-bold text-[#252A24]">{formatINR(activeVariant.price)}</p>
        </div>
        <button
          type="button"
          data-testid="mobile-pdp-add-to-cart"
          disabled={!inStock}
          onClick={() => addToCart(product, activeVariant, quantity)}
          className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold disabled:opacity-40"
        >
          {inStock ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </main>
  );
}
