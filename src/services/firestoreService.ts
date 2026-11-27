import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../integrations/firebase';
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
  Address,
  CartItem,
  Category,
  Coupon,
  Farmer,
  HomeBannerConfig,
  NotificationItem,
  Order,
  OrderStatus,
  Product,
  Review,
  ShippingRuleConfig,
  TestimonialItem,
  UserProfile,
} from '../types';

export async function fetchPublicCatalog(): Promise<{
  categories: Category[];
  farmers: Farmer[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  shippingConfig: ShippingRuleConfig;
  homeBanner: HomeBannerConfig;
  testimonials: TestimonialItem[];
  fromFirestore: boolean;
}> {
  try {
    const [catSnap, farmerSnap, prodSnap, revSnap, couponSnap, settingsSnap] = await Promise.all([
      getDocs(collection(db, 'categories')),
      getDocs(query(collection(db, 'farmers'), where('verificationStatus', '==', 'verified'))),
      getDocs(query(collection(db, 'products'), where('approvalStatus', '==', 'approved'))),
      getDocs(collection(db, 'reviews')),
      getDocs(query(collection(db, 'coupons'), where('isActive', '==', true))),
      getDocs(collection(db, 'siteSettings')),
    ]);

    const fsCategories = catSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Category));
    const fsFarmers = farmerSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Farmer));
    const fsProducts = prodSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Product));
    const fsReviews = revSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Review));
    const fsCoupons = couponSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Coupon));

    let shippingConfig = DEMO_SHIPPING_CONFIG;
    let homeBanner = DEMO_HOME_BANNER;
    let testimonials = DEMO_TESTIMONIALS;

    settingsSnap.docs.forEach((d) => {
      if (d.id === 'shippingConfig') shippingConfig = { ...DEMO_SHIPPING_CONFIG, ...(d.data() as Partial<ShippingRuleConfig>) };
      if (d.id === 'homeBanner') homeBanner = { ...DEMO_HOME_BANNER, ...(d.data() as Partial<HomeBannerConfig>) };
      if (d.id === 'testimonials' && Array.isArray(d.data().items)) testimonials = d.data().items as TestimonialItem[];
    });

    const hasLiveCatalog = fsProducts.length > 0 && fsCategories.length > 0;

    return {
      categories: (fsCategories.length > 0 ? fsCategories : DEMO_CATEGORIES).sort(
        (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
      ),
      farmers: fsFarmers.length > 0 ? fsFarmers : DEMO_FARMERS,
      products: fsProducts.length > 0 ? fsProducts : DEMO_PRODUCTS,
      reviews: fsReviews.length > 0 ? fsReviews : DEMO_REVIEWS,
      coupons: fsCoupons.length > 0 ? fsCoupons : DEMO_COUPONS,
      shippingConfig,
      homeBanner,
      testimonials,
      fromFirestore: hasLiveCatalog,
    };
  } catch (err) {
    console.warn('Falling back to demo seed catalog:', err);
    return {
      categories: DEMO_CATEGORIES,
      farmers: DEMO_FARMERS,
      products: DEMO_PRODUCTS,
      reviews: DEMO_REVIEWS,
      coupons: DEMO_COUPONS,
      shippingConfig: DEMO_SHIPPING_CONFIG,
      homeBanner: DEMO_HOME_BANNER,
      testimonials: DEMO_TESTIMONIALS,
      fromFirestore: false,
    };
  }
}

export async function seedDemoCatalogToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    DEMO_CATEGORIES.forEach((c) => {
      batch.set(doc(db, 'categories', c.id), c, { merge: true });
    });
    DEMO_FARMERS.forEach((f) => {
      batch.set(doc(db, 'farmers', f.id), f, { merge: true });
    });
    DEMO_PRODUCTS.forEach((p) => {
      batch.set(doc(db, 'products', p.id), p, { merge: true });
    });
    DEMO_REVIEWS.forEach((r) => {
      batch.set(doc(db, 'reviews', r.id), r, { merge: true });
    });
    DEMO_COUPONS.forEach((c) => {
      batch.set(doc(db, 'coupons', c.id), c, { merge: true });
    });
    batch.set(doc(db, 'siteSettings', 'shippingConfig'), DEMO_SHIPPING_CONFIG, { merge: true });
    batch.set(doc(db, 'siteSettings', 'homeBanner'), DEMO_HOME_BANNER, { merge: true });
    batch.set(doc(db, 'siteSettings', 'testimonials'), { items: DEMO_TESTIMONIALS }, { merge: true });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedDemoCatalog');
  }
}

export async function upsertUserProfile(profile: UserProfile): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  try {
    const ref = doc(db, 'users', profile.uid);
    const snap = await getDoc(ref);
    const now = new Date().toISOString();
    const isAdminEmail = profile.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

    if (!snap.exists()) {
      const data: UserProfile = {
        uid: profile.uid,
        fullName: profile.fullName || 'Customer',
        email: profile.email,
        phone: profile.phone || '',
        role: isAdminEmail ? 'admin' : 'customer',
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, data);
      return data;
    }

    const existing = snap.data() as UserProfile;
    if (existing.fullName !== profile.fullName || (profile.phone && existing.phone !== profile.phone)) {
      await updateDoc(ref, {
        fullName: profile.fullName || existing.fullName,
        phone: profile.phone ?? existing.phone ?? '',
        updatedAt: now,
      });
    }
    return {
      ...existing,
      role: isAdminEmail ? 'admin' : existing.role,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDetails(uid: string, fullName: string, phone: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName,
      phone,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Addresses ---
export async function fetchUserAddresses(uid: string): Promise<Address[]> {
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'addresses'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Address));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/addresses`);
  }
}

export async function saveUserAddress(uid: string, addr: Omit<Address, 'id' | 'userId'> & { id?: string }): Promise<Address> {
  const id = addr.id || `addr_${Date.now()}`;
  const payload: Address = {
    ...addr,
    id,
    userId: uid,
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'addresses', id), payload, { merge: true });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/addresses/${id}`);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/addresses/${addressId}`);
  }
}

// --- Cart & Wishlist Persistence ---
export async function fetchUserCart(uid: string): Promise<CartItem[]> {
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'cart'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CartItem));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/cart`);
  }
}

export async function upsertUserCartItem(uid: string, item: CartItem): Promise<void> {
  try {
    const docId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    await setDoc(
      doc(db, 'users', uid, 'cart', docId),
      {
        productId: item.productId,
        productName: item.productName,
        slug: item.slug,
        image: item.image,
        farmerId: item.farmerId,
        farmerName: item.farmerName,
        variantName: item.variantName,
        weight: item.weight,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/cart`);
  }
}

export async function removeUserCartItem(uid: string, itemId: string): Promise<void> {
  try {
    const docId = itemId.replace(/[^a-zA-Z0-9_-]/g, '_');
    await deleteDoc(doc(db, 'users', uid, 'cart', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/cart/${itemId}`);
  }
}

export async function clearUserCart(uid: string): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'cart'));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/cart`);
  }
}

export async function fetchUserWishlist(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'wishlist'));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/wishlist`);
  }
}

export async function toggleUserWishlistItem(uid: string, productId: string, add: boolean): Promise<void> {
  try {
    const ref = doc(db, 'users', uid, 'wishlist', productId);
    if (add) {
      await setDoc(ref, { productId, createdAt: new Date().toISOString() });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/wishlist/${productId}`);
  }
}

// --- Orders ---
export async function saveOrderToFirestore(order: Order): Promise<void> {
  try {
    await setDoc(doc(db, 'orders', order.id), order, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${order.id}`);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), where('userId', '==', uid)));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Order))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderAdmin(
  orderId: string,
  updates: Partial<Order> & { newNote?: string }
): Promise<void> {
  try {
    const ref = doc(db, 'orders', orderId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const existing = snap.data() as Order;
    const now = new Date().toISOString();
    const timeline = [...(existing.timeline || [])];
    if (updates.orderStatus && updates.orderStatus !== existing.orderStatus) {
      timeline.push({
        status: updates.orderStatus,
        timestamp: now,
        note: updates.newNote || `Status updated to ${updates.orderStatus}.`,
      });
    }
    const { newNote: _ignored, ...rest } = updates;
    await updateDoc(ref, {
      ...rest,
      timeline,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function cancelOrderCustomer(order: Order): Promise<Order> {
  const now = new Date().toISOString();
  const nextTimeline = [
    ...(order.timeline || []),
    { status: 'Cancelled' as OrderStatus, timestamp: now, note: 'Cancelled by customer.' },
  ];
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      orderStatus: 'Cancelled',
      timeline: nextTimeline,
      updatedAt: now,
    });
    return { ...order, orderStatus: 'Cancelled', timeline: nextTimeline, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// --- Reviews ---
export async function submitProductReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
  const id = `rev_${Date.now()}`;
  const payload: Review = {
    ...review,
    id,
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'reviews', id), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

// --- Farmers & Farmer Products ---
export async function fetchMyFarmerProfile(uid: string): Promise<Farmer | null> {
  try {
    const snap = await getDocs(query(collection(db, 'farmers'), where('userId', '==', uid)));
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() } as Farmer;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'farmers');
  }
}

export async function registerOrUpdateFarmer(
  farmer: Omit<Farmer, 'id' | 'createdAt'> & { id?: string }
): Promise<Farmer> {
  const id = farmer.id || `farmer_${Date.now()}`;
  const now = new Date().toISOString();
  const payload: Farmer = {
    ...farmer,
    id,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, 'farmers', id), payload, { merge: true });
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `farmers/${id}`);
  }
}

export async function fetchFarmerProducts(uid: string): Promise<Product[]> {
  try {
    const snap = await getDocs(query(collection(db, 'products'), where('farmerUserId', '==', uid)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function saveProductDoc(product: Product): Promise<void> {
  try {
    await setDoc(
      doc(db, 'products', product.id),
      { ...product, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.id}`);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// --- Admin Management Queries ---
export async function fetchAllAdminCollections(): Promise<{
  users: UserProfile[];
  farmers: Farmer[];
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  orders: Order[];
}> {
  try {
    const [uSnap, fSnap, pSnap, cSnap, cpSnap, oSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'farmers')),
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'coupons')),
      getDocs(collection(db, 'orders')),
    ]);
    return {
      users: uSnap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserProfile)),
      farmers: fSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Farmer)),
      products: pSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Product)),
      categories: cSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Category)),
      coupons: cpSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Coupon)),
      orders: oSnap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Order))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_collections');
  }
}

export async function saveCategoryDoc(cat: Category): Promise<void> {
  try {
    await setDoc(doc(db, 'categories', cat.id), cat, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${cat.id}`);
  }
}

export async function deleteCategoryDoc(catId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', catId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${catId}`);
  }
}

export async function saveCouponDoc(coupon: Coupon): Promise<void> {
  try {
    await setDoc(doc(db, 'coupons', coupon.id), coupon, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${coupon.id}`);
  }
}

export async function deleteCouponDoc(couponId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${couponId}`);
  }
}

export async function saveSiteSetting(
  settingId: 'shippingConfig' | 'homeBanner' | 'testimonials',
  payload: Record<string, unknown>
): Promise<void> {
  try {
    await setDoc(doc(db, 'siteSettings', settingId), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `siteSettings/${settingId}`);
  }
}

export async function updateUserRoleAdmin(uid: string, role: UserProfile['role']): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), { role, updatedAt: new Date().toISOString() });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchUserNotifications(uid: string): Promise<NotificationItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'notifications'), where('userId', '==', uid)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function subscribeNewsletterEmail(email: string): Promise<void> {
  const id = `sub_${Date.now()}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      email: email.trim().toLowerCase(),
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletterSubscribers/${id}`);
  }
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = `msg_${Date.now()}`;
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      ...payload,
      status: 'new',
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}
