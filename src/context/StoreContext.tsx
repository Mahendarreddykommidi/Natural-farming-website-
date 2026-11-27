import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearUserCart,
  fetchPublicCatalog,
  fetchUserCart,
  fetchUserWishlist,
  removeUserCartItem,
  toggleUserWishlistItem,
  upsertUserCartItem,
} from '../services/firestoreService';
import {
  DEMO_CATEGORIES,
  DEMO_COUPONS,
  DEMO_FARMERS,
  DEMO_HOME_BANNER,
  DEMO_PRODUCTS,
  DEMO_REVIEWS,
  DEMO_SHIPPING_CONFIG,
  DEMO_TESTIMONIALS,
} from '../data/seedData';
import type {
  CartItem,
  Category,
  Coupon,
  Farmer,
  HomeBannerConfig,
  Product,
  ProductVariant,
  Review,
  ShippingRuleConfig,
  TestimonialItem,
} from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const LOCAL_CART_KEY = 'natureroots_cart_v1';
const LOCAL_WISHLIST_KEY = 'natureroots_wishlist_v1';
const LOCAL_COUPON_KEY = 'natureroots_coupon_v1';

interface StoreContextValue {
  categories: Category[];
  farmers: Farmer[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  shippingConfig: ShippingRuleConfig;
  homeBanner: HomeBannerConfig;
  testimonials: TestimonialItem[];
  catalogLoading: boolean;
  cart: CartItem[];
  cartCount: number;
  wishlistIds: string[];
  appliedCoupon: Coupon | null;
  isCartDrawerOpen: boolean;
  quickViewProduct: Product | null;
  setIsCartDrawerOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  updateCartVariant: (itemId: string, variant: ProductVariant) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string, productName?: string) => void;
  applyCouponCode: (code: string, subtotal: number) => { ok: boolean; message: string };
  removeCoupon: () => void;
  addLocalReview: (review: Review) => void;
  refreshCatalog: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [farmers, setFarmers] = useState<Farmer[]>(DEMO_FARMERS);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [reviews, setReviews] = useState<Review[]>(DEMO_REVIEWS);
  const [coupons, setCoupons] = useState<Coupon[]>(DEMO_COUPONS);
  const [shippingConfig, setShippingConfig] = useState<ShippingRuleConfig>(DEMO_SHIPPING_CONFIG);
  const [homeBanner, setHomeBanner] = useState<HomeBannerConfig>(DEMO_HOME_BANNER);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(DEMO_TESTIMONIALS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => readLocalJson<CartItem[]>(LOCAL_CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_WISHLIST_KEY, [])
  );
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(() =>
    readLocalJson<Coupon | null>(LOCAL_COUPON_KEY, null)
  );
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    const data = await fetchPublicCatalog();
    setCategories(data.categories);
    setFarmers(data.farmers);
    setProducts(data.products);
    setReviews(data.reviews);
    setCoupons(data.coupons);
    setShippingConfig(data.shippingConfig);
    setHomeBanner(data.homeBanner);
    setTestimonials(data.testimonials);
    setCatalogLoading(false);
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Persist guest cart & wishlist locally
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(LOCAL_COUPON_KEY, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(LOCAL_COUPON_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [appliedCoupon]);

  // Restore & merge cart and wishlist from Firestore when user signs in
  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;

    (async () => {
      try {
        const [remoteCart, remoteWishlist] = await Promise.all([
          fetchUserCart(firebaseUser.uid),
          fetchUserWishlist(firebaseUser.uid),
        ]);
        if (!active) return;

        setCart((localItems) => {
          const map = new Map<string, CartItem>();
          remoteCart.forEach((it) => map.set(it.id, it));
          localItems.forEach((it) => {
            const existing = map.get(it.id);
            if (existing) {
              map.set(it.id, { ...existing, quantity: Math.max(existing.quantity, it.quantity) });
            } else {
              map.set(it.id, it);
              upsertUserCartItem(firebaseUser.uid, it).catch(() => {});
            }
          });
          return Array.from(map.values());
        });

        setWishlistIds((localWish) => {
          const merged = Array.from(new Set([...remoteWishlist, ...localWish]));
          localWish.forEach((pid) => {
            if (!remoteWishlist.includes(pid)) {
              toggleUserWishlistItem(firebaseUser.uid, pid, true).catch(() => {});
            }
          });
          return merged;
        });
      } catch {
        // fallback cleanly to local cart/wishlist
      }
    })();

    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const addToCart = (product: Product, variant?: ProductVariant, quantity: number = 1) => {
    const chosenVariant = variant || product.variants?.[0] || {
      variantName: product.unit,
      weight: product.unit,
      price: product.price,
      stockQuantity: product.stockQuantity,
    };

    if (chosenVariant.stockQuantity <= 0 || product.stockQuantity <= 0) {
      showToast(`${product.name} is currently out of stock.`, 'error');
      return;
    }

    const itemId = `${product.id}__${chosenVariant.variantName.replace(/\s+/g, '_')}`;
    let updatedItem: CartItem | null = null;

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.id === itemId);
      if (idx >= 0) {
        const nextQty = Math.min(99, prev[idx].quantity + quantity);
        updatedItem = { ...prev[idx], quantity: nextQty };
        const copy = [...prev];
        copy[idx] = updatedItem;
        return copy;
      }
      updatedItem = {
        id: itemId,
        productId: product.id,
        productName: product.name,
        slug: product.slug,
        image: product.images?.[0] || '',
        farmerId: product.farmerId,
        farmerName: product.farmerName,
        variantName: chosenVariant.variantName,
        weight: chosenVariant.weight,
        unitPrice: chosenVariant.price,
        quantity: Math.min(99, Math.max(1, quantity)),
      };
      return [...prev, updatedItem];
    });

    if (firebaseUser && updatedItem) {
      upsertUserCartItem(firebaseUser.uid, updatedItem).catch(() => {});
    }
    showToast(`Added ${product.name} (${chosenVariant.variantName}) to cart`);
    setIsCartDrawerOpen(true);
  };

  const updateCartQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    const clamped = Math.min(99, quantity);
    let targetItem: CartItem | null = null;
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          targetItem = { ...item, quantity: clamped };
          return targetItem;
        }
        return item;
      })
    );
    if (firebaseUser && targetItem) {
      upsertUserCartItem(firebaseUser.uid, targetItem).catch(() => {});
    }
  };

  const updateCartVariant = (itemId: string, variant: ProductVariant) => {
    const current = cart.find((i) => i.id === itemId);
    if (!current) return;
    const newId = `${current.productId}__${variant.variantName.replace(/\s+/g, '_')}`;
    const nextItem: CartItem = {
      ...current,
      id: newId,
      variantName: variant.variantName,
      weight: variant.weight,
      unitPrice: variant.price,
    };
    setCart((prev) => {
      const withoutOld = prev.filter((i) => i.id !== itemId);
      const dupIdx = withoutOld.findIndex((i) => i.id === newId);
      if (dupIdx >= 0) {
        const copy = [...withoutOld];
        copy[dupIdx] = {
          ...copy[dupIdx],
          quantity: Math.min(99, copy[dupIdx].quantity + nextItem.quantity),
        };
        return copy;
      }
      return [...withoutOld, nextItem];
    });
    if (firebaseUser) {
      removeUserCartItem(firebaseUser.uid, itemId).catch(() => {});
      upsertUserCartItem(firebaseUser.uid, nextItem).catch(() => {});
    }
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
    if (firebaseUser) {
      removeUserCartItem(firebaseUser.uid, itemId).catch(() => {});
    }
  };

  const clearCart = async () => {
    setCart([]);
    setAppliedCoupon(null);
    if (firebaseUser) {
      await clearUserCart(firebaseUser.uid).catch(() => {});
    }
  };

  const toggleWishlist = (productId: string, productName?: string) => {
    const exists = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    if (firebaseUser) {
      toggleUserWishlistItem(firebaseUser.uid, productId, !exists).catch(() => {});
    }
    showToast(
      exists
        ? `Removed ${productName || 'item'} from wishlist`
        : `Saved ${productName || 'item'} to wishlist`,
      'info'
    );
  };

  const applyCouponCode = (code: string, subtotal: number) => {
    const clean = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === clean);
    if (!found) {
      return { ok: false, message: 'Coupon code not recognized.' };
    }
    if (!found.isActive) {
      return { ok: false, message: 'This coupon is currently inactive.' };
    }
    if (found.expiryDate && new Date(found.expiryDate).getTime() < Date.now()) {
      return { ok: false, message: 'This coupon has expired.' };
    }
    if (subtotal < found.minimumOrder) {
      return {
        ok: false,
        message: `Add ₹${Math.ceil(found.minimumOrder - subtotal)} more to use ${found.code}.`,
      };
    }
    setAppliedCoupon(found);
    return { ok: true, message: `Coupon ${found.code} applied.` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  const addLocalReview = (review: Review) => {
    setReviews((prev) => [review, ...prev]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        categories,
        farmers,
        products,
        reviews,
        coupons,
        shippingConfig,
        homeBanner,
        testimonials,
        catalogLoading,
        cart,
        cartCount,
        wishlistIds,
        appliedCoupon,
        isCartDrawerOpen,
        quickViewProduct,
        setIsCartDrawerOpen,
        setQuickViewProduct,
        addToCart,
        updateCartQuantity,
        updateCartVariant,
        removeFromCart,
        clearCart,
        toggleWishlist,
        applyCouponCode,
        removeCoupon,
        addLocalReview,
        refreshCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
