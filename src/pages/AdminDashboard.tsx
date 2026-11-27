import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Database,
  FolderTree,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Sprout,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMG_CAT_GRAINS, IMG_CAT_VEG } from '../data/seedData';
import {
  deleteCategoryDoc,
  deleteCouponDoc,
  deleteProductDoc,
  fetchAllAdminCollections,
  registerOrUpdateFarmer,
  saveCategoryDoc,
  saveCouponDoc,
  saveProductDoc,
  saveSiteSetting,
  seedDemoCatalogToFirestore,
  updateOrderAdmin,
  updateUserRoleAdmin,
} from '../services/firestoreService';
import type {
  Category,
  Coupon,
  Farmer,
  Order,
  OrderStatus,
  Product,
  UserProfile,
} from '../types';
import { formatINR, slugify } from '../utils/commerce';

type AdminSection =
  | 'overview'
  | 'products'
  | 'orders'
  | 'farmers'
  | 'customers'
  | 'categories'
  | 'coupons'
  | 'content';

export default function AdminDashboard() {
  const { shippingConfig, homeBanner, refreshCatalog } = useStore();
  const { showToast } = useToast();

  const [section, setSection] = useState<AdminSection>('overview');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  const [bannerDraft, setBannerDraft] = useState(homeBanner);
  const [shipDraft, setShipDraft] = useState(shippingConfig);

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percentage' as 'percentage' | 'fixed',
    discountValue: 10,
    minimumOrder: 500,
    expiryDate: '2027-12-31',
  });

  const [newCategory, setNewCategory] = useState({
    name: '',
    description: '',
    imageUrl: IMG_CAT_VEG,
  });

  const [newProduct, setNewProduct] = useState({
    name: '',
    farmerId: '',
    categoryId: '',
    price: 180,
    originalPrice: 220,
    unit: '1kg',
    stockQuantity: 30,
    farmingMethod: 'Zero Budget Natural Farming',
    origin: '',
    description: '',
    isVerifiedCertification: false,
    certificationLabel: '',
  });

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const data = await fetchAllAdminCollections();
      setUsers(data.users);
      setFarmers(data.farmers);
      setProducts(data.products);
      setCategories(data.categories);
      setCoupons(data.coupons);
      setOrders(data.orders);
      if (data.farmers[0]) {
        setNewProduct((p) => ({ ...p, farmerId: p.farmerId || data.farmers[0].id }));
      }
      if (data.categories[0]) {
        setNewProduct((p) => ({ ...p, categoryId: p.categoryId || data.categories[0].id }));
      }
    } catch {
      showToast('Failed to load admin records from Firestore.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleSeedDemoCatalog = async () => {
    setSeeding(true);
    try {
      await seedDemoCatalogToFirestore();
      await Promise.all([loadAdminData(), refreshCatalog()]);
      showToast('Demo catalog (10 categories, 8 farmers, 30 products, coupons) synced to Firestore.');
    } catch {
      showToast('Could not sync demo data.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  // Metrics
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    [orders]
  );
  const lowStockProducts = products.filter((p) => p.stockQuantity <= 10);
  const pendingOrders = orders.filter(
    (o) => o.orderStatus === 'Order Placed' || o.orderStatus === 'Payment Confirmed' || o.orderStatus === 'Processing'
  );
  const pendingFarmers = farmers.filter((f) => f.verificationStatus === 'pending');
  const pendingProducts = products.filter((p) => p.approvalStatus === 'pending');

  // Monthly Sales Aggregation
  const monthlyRevenue = useMemo(() => {
    const months = new Map<string, number>();
    orders.forEach((o) => {
      if (o.orderStatus === 'Cancelled') return;
      const key = (o.createdAt || '').slice(0, 7) || '2026-11';
      months.set(key, (months.get(key) || 0) + (o.totalAmount || 0));
    });
    if (months.size === 0) return [{ month: '2026-11', revenue: 0 }];
    return Array.from(months.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue }));
  }, [orders]);

  const maxMonthRev = Math.max(1, ...monthlyRevenue.map((m) => m.revenue));

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.customerEmail?.toLowerCase().includes(q);
    const matchStatus = orderStatusFilter === 'all' || o.orderStatus === orderStatusFilter;
    return matchSearch && matchStatus;
  });

  // Handlers
  const handleProductApproval = async (p: Product, status: Product['approvalStatus']) => {
    const updated = { ...p, approvalStatus: status };
    await saveProductDoc(updated);
    setProducts((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
    await refreshCatalog();
    showToast(`${p.name} marked ${status}.`);
  };

  const handleToggleFeatured = async (p: Product) => {
    const updated = { ...p, isFeatured: !p.isFeatured };
    await saveProductDoc(updated);
    setProducts((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
    await refreshCatalog();
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteProductDoc(id);
    setProducts((prev) => prev.filter((x) => x.id !== id));
    await refreshCatalog();
    showToast('Product deleted.', 'info');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const farmer = farmers.find((f) => f.id === newProduct.farmerId) || farmers[0];
    const cat = categories.find((c) => c.id === newProduct.categoryId) || categories[0];
    if (!farmer || !cat) {
      showToast('Sync demo catalog or create a farmer and category first.', 'error');
      return;
    }
    const id = `prod_${Date.now()}`;
    const item: Product = {
      id,
      farmerId: farmer.id,
      farmerUserId: farmer.userId,
      farmerName: farmer.farmName,
      farmerLocation: `${farmer.location}, ${farmer.state}`,
      categoryId: cat.id,
      categorySlug: cat.slug,
      name: newProduct.name.trim(),
      slug: `${slugify(newProduct.name)}-${Date.now().toString().slice(-4)}`,
      description: newProduct.description.trim(),
      price: Number(newProduct.price),
      originalPrice: Number(newProduct.originalPrice) || undefined,
      unit: newProduct.unit.trim(),
      stockQuantity: Number(newProduct.stockQuantity),
      images: [IMG_CAT_GRAINS],
      variants: [
        {
          variantName: newProduct.unit.trim(),
          weight: newProduct.unit.trim(),
          price: Number(newProduct.price),
          originalPrice: Number(newProduct.originalPrice) || undefined,
          stockQuantity: Number(newProduct.stockQuantity),
        },
      ],
      farmingMethod: newProduct.farmingMethod.trim(),
      origin: newProduct.origin.trim() || `${farmer.location}, ${farmer.state}`,
      approvalStatus: 'approved',
      isFeatured: false,
      isVerifiedCertification: newProduct.isVerifiedCertification,
      certificationLabel: newProduct.certificationLabel.trim(),
      rating: 5,
      reviewCount: 0,
      popularityScore: 60,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    await saveProductDoc(item);
    setProducts((prev) => [item, ...prev]);
    setNewProduct((p) => ({ ...p, name: '', description: '' }));
    await refreshCatalog();
    showToast('Product published to catalog.');
  };

  const handleOrderUpdate = async (
    order: Order,
    nextStatus: OrderStatus,
    nextPayment?: Order['paymentStatus'],
    courierName?: string,
    trackingNumber?: string
  ) => {
    await updateOrderAdmin(order.id, {
      orderStatus: nextStatus,
      paymentStatus: nextPayment || order.paymentStatus,
      courierName: courierName ?? order.courierName,
      trackingNumber: trackingNumber ?? order.trackingNumber,
    });
    await fetch(`/api/orders/${encodeURIComponent(order.orderNumber)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderStatus: nextStatus,
        paymentStatus: nextPayment || order.paymentStatus,
        courierName,
        trackingNumber,
      }),
    }).catch(() => {});

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              orderStatus: nextStatus,
              paymentStatus: nextPayment || o.paymentStatus,
              courierName: courierName ?? o.courierName,
              trackingNumber: trackingNumber ?? o.trackingNumber,
            }
          : o
      )
    );
    showToast(`Order ${order.orderNumber} updated.`);
  };

  const handleFarmerVerify = async (farmer: Farmer, status: Farmer['verificationStatus']) => {
    const updated = await registerOrUpdateFarmer({ ...farmer, verificationStatus: status });
    setFarmers((prev) => prev.map((f) => (f.id === farmer.id ? updated : f)));
    await refreshCatalog();
    showToast(`${farmer.farmName} set to ${status}.`);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCoupon.code.trim().toUpperCase();
    if (!cleanCode) return;
    const item: Coupon = {
      id: `coupon_${cleanCode.toLowerCase()}`,
      code: cleanCode,
      discountType: newCoupon.discountType,
      discountValue: Number(newCoupon.discountValue),
      minimumOrder: Number(newCoupon.minimumOrder),
      expiryDate: newCoupon.expiryDate,
      isActive: true,
    };
    await saveCouponDoc(item);
    setCoupons((prev) => [item, ...prev.filter((c) => c.id !== item.id)]);
    setNewCoupon((c) => ({ ...c, code: '' }));
    await refreshCatalog();
    showToast(`Coupon ${cleanCode} saved.`);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = slugify(newCategory.name);
    const cat: Category = {
      id: `cat-${slug}`,
      name: newCategory.name.trim(),
      slug,
      description: newCategory.description.trim(),
      imageUrl: newCategory.imageUrl,
      displayOrder: categories.length + 1,
    };
    await saveCategoryDoc(cat);
    setCategories((prev) => [...prev.filter((c) => c.id !== cat.id), cat]);
    setNewCategory({ name: '', description: '', imageUrl: IMG_CAT_VEG });
    await refreshCatalog();
    showToast(`Category ${cat.name} saved.`);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SEOHead title="Admin Console – NatureRoots" description="Manage products, orders, farmers, categories, coupons, and shipping rules." />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#252A24]/10 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#245C3A]">Marketplace Operations</p>
          <h1 className="font-display text-3xl font-semibold text-[#252A24]">Admin Dashboard</h1>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={handleSeedDemoCatalog}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#245C3A] text-white text-xs font-semibold hover:bg-[#1B462C] disabled:opacity-50"
        >
          <Database className="w-4 h-4" />
          {seeding ? 'Syncing Demo Data...' : 'Sync Demo Catalog to Firestore'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#252A24]/10 p-3 space-y-1">
          {[
            { id: 'overview' as const, label: 'Overview & Analytics', icon: LayoutDashboard },
            { id: 'products' as const, label: `Products (${products.length})`, icon: Package },
            { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingCart },
            { id: 'farmers' as const, label: `Farmers (${farmers.length})`, icon: Sprout },
            { id: 'customers' as const, label: `Customers (${users.length})`, icon: Users },
            { id: 'categories' as const, label: `Categories (${categories.length})`, icon: FolderTree },
            { id: 'coupons' as const, label: `Coupons (${coupons.length})`, icon: Tag },
            { id: 'content' as const, label: 'Banner & Shipping', icon: Settings },
          ].map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setSection(nav.id)}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                section === nav.id
                  ? 'bg-[#245C3A] text-white'
                  : 'text-[#252A24]/80 hover:bg-[#FAF8F0]'
              }`}
            >
              <nav.icon className="w-4 h-4 shrink-0" />
              <span>{nav.label}</span>
            </button>
          ))}
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="bg-white rounded-2xl border border-[#252A24]/10 p-10 text-sm text-[#252A24]/60">
              Loading Firestore admin collections...
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { label: 'Total Revenue', val: formatINR(totalRevenue) },
                      { label: 'Total Orders', val: String(orders.length) },
                      { label: 'Customers', val: String(users.length) },
                      { label: 'Products', val: String(products.length) },
                      { label: 'Low Stock (<=10)', val: String(lowStockProducts.length) },
                      { label: 'Pending Orders', val: String(pendingOrders.length) },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="bg-white rounded-2xl border border-[#252A24]/10 p-4"
                      >
                        <p className="text-[11px] text-[#252A24]/60">{kpi.label}</p>
                        <p className="text-xl font-bold text-[#252A24] mt-1 tabular-nums">
                          {kpi.val}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Monthly Sales Chart */}
                  <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6">
                    <h2 className="font-display text-lg font-semibold text-[#252A24] mb-4">
                      Monthly Revenue Analytics
                    </h2>
                    <div className="flex items-end gap-4 h-40 pt-4 border-b border-[#252A24]/10">
                      {monthlyRevenue.map((m) => (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                          <span className="text-[11px] font-mono text-[#252A24]/70 tabular-nums">
                            {formatINR(m.revenue)}
                          </span>
                          <div className="w-full max-w-[56px] bg-[#FAF8F0] rounded-t-lg h-24 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-[#245C3A] rounded-t-lg transition-all"
                              style={{ height: `${Math.max(8, (m.revenue / maxMonthRev) * 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-[#252A24]/65">{m.month}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pending Approvals + Recent Orders */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white rounded-2xl border border-[#252A24]/10 p-5 space-y-3">
                      <h3 className="font-display text-base font-semibold text-[#252A24]">
                        Pending Approvals
                      </h3>
                      <p className="text-xs text-[#252A24]/65">
                        {pendingFarmers.length} farmer applications · {pendingProducts.length} product
                        submissions awaiting review.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSection('farmers')}
                          className="px-3 py-1.5 rounded-lg border border-[#245C3A] text-xs font-semibold text-[#245C3A]"
                        >
                          Review Farmers
                        </button>
                        <button
                          type="button"
                          onClick={() => setSection('products')}
                          className="px-3 py-1.5 rounded-lg border border-[#245C3A] text-xs font-semibold text-[#245C3A]"
                        >
                          Review Products
                        </button>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-[#252A24]/10 p-5 space-y-3">
                      <h3 className="font-display text-base font-semibold text-[#252A24]">
                        Recent Orders
                      </h3>
                      {orders.slice(0, 4).map((o) => (
                        <div key={o.id} className="flex justify-between text-xs border-b border-[#252A24]/5 pb-2">
                          <span className="font-mono font-semibold text-[#245C3A]">
                            {o.orderNumber}
                          </span>
                          <span>{o.orderStatus}</span>
                          <span className="font-semibold tabular-nums">
                            {formatINR(o.totalAmount)}
                          </span>
                        </div>
                      ))}
                      {orders.length === 0 && (
                        <p className="text-xs text-[#252A24]/60">No orders placed yet.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {section === 'products' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateProduct}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Add Product Directly
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <input
                        required
                        placeholder="Product Name"
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <select
                        value={newProduct.categoryId}
                        onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newProduct.farmerId}
                        onChange={(e) => setNewProduct({ ...newProduct, farmerId: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      >
                        {farmers.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.farmName}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        required
                        placeholder="Price"
                        value={newProduct.price}
                        onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <input
                        required
                        placeholder="Unit (e.g. 1kg)"
                        value={newProduct.unit}
                        onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <input
                        type="number"
                        required
                        placeholder="Stock"
                        value={newProduct.stockQuantity}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, stockQuantity: Number(e.target.value) })
                        }
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <textarea
                        rows={2}
                        required
                        placeholder="Product Description"
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                        className="sm:col-span-3 px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                    >
                      Add &amp; Publish Product
                    </button>
                  </form>

                  <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-3">
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Catalog Inventory ({products.length})
                    </h2>
                    <div className="space-y-2.5">
                      {products.map((p) => (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-xl border border-[#252A24]/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#252A24]">{p.name}</p>
                            <p className="text-[#252A24]/60 tabular-nums">
                              {formatINR(p.price)} / {p.unit} · Stock: {p.stockQuantity} ·{' '}
                              <span className="font-semibold uppercase text-[#245C3A]">
                                {p.approvalStatus}
                              </span>
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {p.approvalStatus !== 'approved' && (
                              <button
                                type="button"
                                onClick={() => handleProductApproval(p, 'approved')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#245C3A] text-white"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleFeatured(p)}
                              className={`px-2.5 py-1 rounded-md border ${
                                p.isFeatured
                                  ? 'border-[#A4774E] bg-[#A4774E]/10 text-[#A4774E]'
                                  : 'border-[#252A24]/15'
                              }`}
                            >
                              {p.isFeatured ? 'Featured' : 'Set Featured'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              aria-label={`Delete ${p.name}`}
                              className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {section === 'orders' && (
                <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Order Management ({filteredOrders.length})
                    </h2>
                    <div className="flex gap-2">
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search order # or customer..."
                        className="px-3 py-1.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-xs"
                      />
                      <select
                        value={orderStatusFilter}
                        onChange={(e) => setOrderStatusFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-xs"
                      >
                        <option value="all">All Statuses</option>
                        {[
                          'Order Placed',
                          'Payment Confirmed',
                          'Processing',
                          'Packed',
                          'Shipped',
                          'Out for Delivery',
                          'Delivered',
                          'Cancelled',
                        ].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <p className="text-sm text-[#252A24]/60 py-6 text-center">
                      No matching orders recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-4 rounded-xl border border-[#252A24]/10 space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-[#245C3A]">
                                #{ord.orderNumber}
                              </span>{' '}
                              · <span className="font-semibold">{ord.customerName}</span> (
                              {ord.customerEmail})
                            </div>
                            <span className="font-bold text-sm tabular-nums">
                              {formatINR(ord.totalAmount)} · {ord.paymentStatus.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Update status for ${ord.orderNumber}`}
                              value={ord.orderStatus}
                              onChange={(e) =>
                                handleOrderUpdate(ord, e.target.value as OrderStatus)
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                            >
                              {[
                                'Order Placed',
                                'Payment Confirmed',
                                'Processing',
                                'Packed',
                                'Shipped',
                                'Out for Delivery',
                                'Delivered',
                                'Cancelled',
                              ].map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label={`Payment status for ${ord.orderNumber}`}
                              value={ord.paymentStatus}
                              onChange={(e) =>
                                handleOrderUpdate(
                                  ord,
                                  ord.orderStatus,
                                  e.target.value as Order['paymentStatus']
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                            >
                              <option value="pending">pending</option>
                              <option value="paid">paid</option>
                              <option value="failed">failed</option>
                              <option value="refunded">refunded</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderUpdate(
                                  ord,
                                  'Shipped',
                                  ord.paymentStatus,
                                  'India Post / BlueDart Green',
                                  `AWB${ord.orderNumber.replace('NR-', '')}`
                                )
                              }
                              className="px-3 py-1.5 rounded-lg border border-[#245C3A] text-[#245C3A] font-semibold"
                            >
                              Assign Courier &amp; Ship
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {section === 'farmers' && (
                <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#252A24]">
                    Farmer Verification &amp; Directory ({farmers.length})
                  </h2>
                  <div className="space-y-3">
                    {farmers.map((f) => (
                      <div
                        key={f.id}
                        className="p-4 rounded-xl border border-[#252A24]/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#252A24]">
                            {f.farmName} ({f.farmerName})
                          </p>
                          <p className="text-[#252A24]/65">
                            {f.location}, {f.state} · {f.farmingPractices}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold uppercase text-[#245C3A]">
                            {f.verificationStatus}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleFarmerVerify(f, 'verified')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#245C3A] text-white"
                          >
                            <Check className="w-3.5 h-3.5" /> Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFarmerVerify(f, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-300 text-red-700"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'customers' && (
                <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4">
                  <h2 className="font-display text-xl font-semibold text-[#252A24]">
                    Registered Accounts ({users.length})
                  </h2>
                  <div className="space-y-2.5">
                    {users.map((u) => (
                      <div
                        key={u.uid}
                        className="p-3.5 rounded-xl border border-[#252A24]/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#252A24]">{u.fullName}</p>
                          <p className="text-[#252A24]/60">{u.email}</p>
                        </div>
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          onChange={async (e) => {
                            const role = e.target.value as UserProfile['role'];
                            await updateUserRoleAdmin(u.uid, role);
                            setUsers((prev) =>
                              prev.map((x) => (x.uid === u.uid ? { ...x, role } : x))
                            );
                            showToast(`Updated ${u.fullName} role to ${role}.`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                        >
                          <option value="customer">customer</option>
                          <option value="farmer">farmer</option>
                          <option value="admin">admin</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'categories' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveCategory}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Add Category
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <input
                        required
                        placeholder="Category Name"
                        value={newCategory.name}
                        onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                        className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <input
                        required
                        placeholder="Short Description"
                        value={newCategory.description}
                        onChange={(e) =>
                          setNewCategory({ ...newCategory, description: e.target.value })
                        }
                        className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                    >
                      Save Category
                    </button>
                  </form>

                  <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-2.5">
                    {categories.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl border border-[#252A24]/10 flex items-center justify-between text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[#252A24]">{c.name}</p>
                          <p className="text-xs text-[#252A24]/60">{c.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCategoryDoc(c.id);
                            setCategories((prev) => prev.filter((x) => x.id !== c.id));
                            await refreshCatalog();
                          }}
                          aria-label={`Delete ${c.name}`}
                          className="text-red-700 p-1.5"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'coupons' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveCoupon}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Create Coupon
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <input
                        required
                        placeholder="Code (e.g. HARVEST15)"
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] uppercase font-mono"
                      />
                      <select
                        value={newCoupon.discountType}
                        onChange={(e) =>
                          setNewCoupon({
                            ...newCoupon,
                            discountType: e.target.value as 'percentage' | 'fixed',
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      >
                        <option value="percentage">Percentage (%)</option>
                        <option value="fixed">Fixed Amount (INR)</option>
                      </select>
                      <input
                        type="number"
                        required
                        placeholder="Discount Value"
                        value={newCoupon.discountValue}
                        onChange={(e) =>
                          setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })
                        }
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <input
                        type="number"
                        required
                        placeholder="Minimum Order"
                        value={newCoupon.minimumOrder}
                        onChange={(e) =>
                          setNewCoupon({ ...newCoupon, minimumOrder: Number(e.target.value) })
                        }
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                      <input
                        type="date"
                        value={newCoupon.expiryDate}
                        onChange={(e) => setNewCoupon({ ...newCoupon, expiryDate: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                    >
                      Save Coupon
                    </button>
                  </form>

                  <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-2.5">
                    {coupons.map((cp) => (
                      <div
                        key={cp.id}
                        className="p-3.5 rounded-xl border border-[#252A24]/10 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-mono font-bold text-sm text-[#245C3A]">{cp.code}</p>
                          <p className="text-[#252A24]/65">
                            {cp.discountType === 'percentage'
                              ? `${cp.discountValue}% off`
                              : `${formatINR(cp.discountValue)} off`}{' '}
                            · Min {formatINR(cp.minimumOrder)} · Exp {cp.expiryDate || 'None'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const next = { ...cp, isActive: !cp.isActive };
                              await saveCouponDoc(next);
                              setCoupons((prev) => prev.map((x) => (x.id === cp.id ? next : x)));
                              await refreshCatalog();
                            }}
                            className="px-3 py-1 rounded-lg border border-[#252A24]/20"
                          >
                            {cp.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCouponDoc(cp.id);
                              setCoupons((prev) => prev.filter((x) => x.id !== cp.id));
                              await refreshCatalog();
                            }}
                            aria-label={`Delete ${cp.code}`}
                            className="p-1.5 text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'content' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await saveSiteSetting('homeBanner', bannerDraft as unknown as Record<string, unknown>);
                      await refreshCatalog();
                      showToast('Homepage banner content updated.');
                    }}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Homepage Banner Content
                    </h2>
                    <input
                      value={bannerDraft.headline}
                      onChange={(e) => setBannerDraft({ ...bannerDraft, headline: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                    />
                    <input
                      value={bannerDraft.subheadline}
                      onChange={(e) =>
                        setBannerDraft({ ...bannerDraft, subheadline: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                    />
                    <input
                      value={bannerDraft.announcementBar}
                      onChange={(e) =>
                        setBannerDraft({ ...bannerDraft, announcementBar: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                    >
                      Save Banner Content
                    </button>
                  </form>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await saveSiteSetting('shippingConfig', shipDraft as unknown as Record<string, unknown>);
                      await refreshCatalog();
                      showToast('Shipping & COD rules saved.');
                    }}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-semibold text-[#252A24]">
                      Configurable Shipping &amp; COD Rules
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <div>
                        <label className="text-xs font-semibold block mb-1">Flat Fee (INR)</label>
                        <input
                          type="number"
                          value={shipDraft.flatShippingFee}
                          onChange={(e) =>
                            setShipDraft({ ...shipDraft, flatShippingFee: Number(e.target.value) })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold block mb-1">
                          Free Shipping Threshold
                        </label>
                        <input
                          type="number"
                          value={shipDraft.freeShippingThreshold}
                          onChange={(e) =>
                            setShipDraft({
                              ...shipDraft,
                              freeShippingThreshold: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold block mb-1">COD Max Order</label>
                        <input
                          type="number"
                          value={shipDraft.codMaxOrderValue}
                          onChange={(e) =>
                            setShipDraft({
                              ...shipDraft,
                              codMaxOrderValue: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
                        />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={shipDraft.codEnabled}
                        onChange={(e) => setShipDraft({ ...shipDraft, codEnabled: e.target.checked })}
                        className="accent-[#245C3A]"
                      />
                      Enable Cash on Delivery (COD)
                    </label>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                    >
                      Save Shipping Rules
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
