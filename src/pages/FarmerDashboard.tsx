import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Package, Plus, Sprout, Star } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { SafeImage } from '../components/common/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMG_CAT_GRAINS, IMG_CAT_OILS, IMG_CAT_SPICES, IMG_CAT_VEG, IMG_FARMER_1 } from '../data/seedData';
import {
  fetchFarmerProducts,
  registerOrUpdateFarmer,
  saveProductDoc,
} from '../services/firestoreService';
import type { Farmer, Product } from '../types';
import { formatINR, slugify } from '../utils/commerce';

export default function FarmerDashboard() {
  const { firebaseUser, profile, farmerProfile, refreshProfile } = useAuth();
  const { categories, reviews, refreshCatalog } = useStore();
  const { showToast } = useToast();

  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [farmForm, setFarmForm] = useState({
    farmName: '',
    farmerName: profile?.fullName || '',
    location: '',
    state: '',
    experienceYears: 5,
    farmingPractices: '',
    description: '',
    avatarUrl: IMG_FARMER_1,
  });

  const [prodForm, setProdForm] = useState({
    name: '',
    categoryId: categories[0]?.id || 'cat-organic-vegetables',
    price: 150,
    originalPrice: 180,
    unit: '1kg',
    stockQuantity: 25,
    farmingMethod: 'Zero Budget Natural Farming',
    origin: '',
    harvestDate: '',
    description: '',
    imageUrl: IMG_CAT_VEG,
  });

  useEffect(() => {
    if (farmerProfile) {
      setFarmForm({
        farmName: farmerProfile.farmName,
        farmerName: farmerProfile.farmerName,
        location: farmerProfile.location,
        state: farmerProfile.state,
        experienceYears: farmerProfile.experienceYears,
        farmingPractices: farmerProfile.farmingPractices,
        description: farmerProfile.description,
        avatarUrl: farmerProfile.avatarUrl,
      });
      setProdForm((p) => ({ ...p, origin: `${farmerProfile.location}, ${farmerProfile.state}` }));
    }
  }, [farmerProfile]);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoading(true);
    fetchFarmerProducts(firebaseUser.uid)
      .then((list) => setMyProducts(list))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const handleRegisterOrUpdateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    try {
      const payload: Omit<Farmer, 'id' | 'createdAt'> & { id?: string } = {
        id: farmerProfile?.id,
        userId: firebaseUser.uid,
        farmName: farmForm.farmName.trim(),
        farmerName: farmForm.farmerName.trim(),
        location: farmForm.location.trim(),
        state: farmForm.state.trim(),
        experienceYears: Number(farmForm.experienceYears) || 1,
        farmingPractices: farmForm.farmingPractices.trim(),
        description: farmForm.description.trim(),
        avatarUrl: farmForm.avatarUrl.trim() || IMG_FARMER_1,
        verificationStatus: farmerProfile?.verificationStatus || 'pending',
        isDemo: false,
      };
      await registerOrUpdateFarmer(payload);
      await refreshProfile();
      showToast(
        farmerProfile
          ? 'Farm profile updated.'
          : 'Farm registration submitted! Admin approval is required before public listing.'
      );
    } catch {
      showToast('Could not save farm profile. Ensure your email is verified.', 'error');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !farmerProfile) {
      showToast('Please register your farm profile first.', 'error');
      return;
    }
    const cat = categories.find((c) => c.id === prodForm.categoryId) || categories[0];
    const id = `prod_${Date.now()}`;
    const newProduct: Product = {
      id,
      farmerId: farmerProfile.id,
      farmerUserId: firebaseUser.uid,
      farmerName: farmerProfile.farmName,
      farmerLocation: `${farmerProfile.location}, ${farmerProfile.state}`,
      categoryId: cat.id,
      categorySlug: cat.slug,
      name: prodForm.name.trim(),
      slug: `${slugify(prodForm.name)}-${Date.now().toString().slice(-4)}`,
      description: prodForm.description.trim(),
      price: Number(prodForm.price),
      originalPrice: Number(prodForm.originalPrice) || undefined,
      unit: prodForm.unit.trim(),
      stockQuantity: Number(prodForm.stockQuantity),
      images: [prodForm.imageUrl],
      variants: [
        {
          variantName: prodForm.unit.trim(),
          weight: prodForm.unit.trim(),
          price: Number(prodForm.price),
          originalPrice: Number(prodForm.originalPrice) || undefined,
          stockQuantity: Number(prodForm.stockQuantity),
        },
      ],
      farmingMethod: prodForm.farmingMethod.trim(),
      origin: prodForm.origin.trim() || `${farmerProfile.location}, ${farmerProfile.state}`,
      harvestDate: prodForm.harvestDate.trim(),
      approvalStatus: 'pending',
      isFeatured: false,
      isVerifiedCertification: false,
      rating: 5,
      reviewCount: 0,
      popularityScore: 50,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    try {
      await saveProductDoc(newProduct);
      setMyProducts((prev) => [newProduct, ...prev]);
      setProdForm((p) => ({ ...p, name: '', description: '', harvestDate: '' }));
      await refreshCatalog();
      showToast('Product submitted for admin approval.');
    } catch {
      showToast('Failed to submit product.', 'error');
    }
  };

  const handleStockBump = async (product: Product, nextStock: number) => {
    const updated = { ...product, stockQuantity: Math.max(0, nextStock) };
    try {
      await saveProductDoc(updated);
      setMyProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
      showToast(`Stock updated for ${product.name}.`);
    } catch {
      showToast('Could not update stock.', 'error');
    }
  };

  const myProductIds = new Set(myProducts.map((p) => p.id));
  const myReviews = reviews.filter((r) => myProductIds.has(r.productId));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <SEOHead title="Farmer Partner Dashboard – NatureRoots" description="Register your farm, list natural products, update stock, and monitor ratings." />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#252A24]/10">
        <div>
          <p className="text-xs font-semibold text-[#245C3A]">Grower Portal</p>
          <h1 className="font-display text-3xl font-semibold text-[#252A24]">
            {farmerProfile ? farmerProfile.farmName : 'Register Your Natural Farm'}
          </h1>
          <p className="text-xs text-[#252A24]/65 mt-1">
            Farmer registrations and new product listings require admin approval prior to storefront publication.
          </p>
        </div>

        {farmerProfile && (
          <div className="px-4 py-2 rounded-xl border border-[#252A24]/15 bg-white text-xs font-semibold flex items-center gap-2">
            {farmerProfile.verificationStatus === 'verified' ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#245C3A]" />
                <span className="text-[#245C3A]">Verified Partner Farm</span>
              </>
            ) : (
              <>
                <Clock className="w-4 h-4 text-[#A4774E]" />
                <span className="text-[#A4774E]">
                  Verification Status: {farmerProfile.verificationStatus}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Metrics */}
      {farmerProfile && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-5">
            <p className="text-xs text-[#252A24]/60">Listed Products</p>
            <p className="text-2xl font-bold text-[#252A24] mt-1 tabular-nums">{myProducts.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-5">
            <p className="text-xs text-[#252A24]/60">Approved &amp; Live</p>
            <p className="text-2xl font-bold text-[#245C3A] mt-1 tabular-nums">
              {myProducts.filter((p) => p.approvalStatus === 'approved').length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-5">
            <p className="text-xs text-[#252A24]/60">Customer Reviews</p>
            <p className="text-2xl font-bold text-[#A4774E] mt-1 tabular-nums flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-current" />
              {myReviews.length}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Farm Registration / Profile */}
        <form
          onSubmit={handleRegisterOrUpdateFarm}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#252A24] flex items-center gap-2">
            <Sprout className="w-5 h-5 text-[#245C3A]" />
            {farmerProfile ? 'Farm Profile' : 'Farmer Registration'}
          </h2>
          <div className="space-y-3 text-sm">
            <input
              required
              placeholder="Farm or Collective Name"
              value={farmForm.farmName}
              onChange={(e) => setFarmForm({ ...farmForm, farmName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
            />
            <input
              required
              placeholder="Primary Farmer Name"
              value={farmForm.farmerName}
              onChange={(e) => setFarmForm({ ...farmForm, farmerName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Town / District"
                value={farmForm.location}
                onChange={(e) => setFarmForm({ ...farmForm, location: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <input
                required
                placeholder="State"
                value={farmForm.state}
                onChange={(e) => setFarmForm({ ...farmForm, state: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
            </div>
            <input
              type="number"
              min={1}
              max={80}
              required
              placeholder="Years of Farming Experience"
              value={farmForm.experienceYears}
              onChange={(e) => setFarmForm({ ...farmForm, experienceYears: Number(e.target.value) })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
            />
            <input
              required
              placeholder="Farming Practices (e.g. ZBNF, Agroforestry)"
              value={farmForm.farmingPractices}
              onChange={(e) => setFarmForm({ ...farmForm, farmingPractices: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
            />
            <textarea
              rows={3}
              required
              placeholder="Tell families about your soil, crops, and harvest practices..."
              value={farmForm.description}
              onChange={(e) => setFarmForm({ ...farmForm, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
          >
            {farmerProfile ? 'Update Farm Information' : 'Submit Farm Application'}
          </button>
        </form>

        {/* Right: Add Product & Manage Inventory */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleAddProduct}
            className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#252A24] flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#245C3A]" />
              Add New Harvest Product
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input
                required
                placeholder="Product Name"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <select
                value={prodForm.categoryId}
                onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Selling Price (INR)"
                value={prodForm.price}
                onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <input
                type="number"
                min={0}
                placeholder="MRP / Original Price"
                value={prodForm.originalPrice}
                onChange={(e) => setProdForm({ ...prodForm, originalPrice: Number(e.target.value) })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <input
                required
                placeholder="Unit (e.g. 500g, 1kg)"
                value={prodForm.unit}
                onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Stock Quantity"
                value={prodForm.stockQuantity}
                onChange={(e) => setProdForm({ ...prodForm, stockQuantity: Number(e.target.value) })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <input
                placeholder="Harvest Date / Lot"
                value={prodForm.harvestDate}
                onChange={(e) => setProdForm({ ...prodForm, harvestDate: e.target.value })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
              <select
                value={prodForm.imageUrl}
                onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              >
                <option value={IMG_CAT_VEG}>Produce Basket Photo</option>
                <option value={IMG_CAT_GRAINS}>Millets &amp; Grains Photo</option>
                <option value={IMG_CAT_OILS}>Cold-Pressed Oils Photo</option>
                <option value={IMG_CAT_SPICES}>Spices &amp; Jaggery Photo</option>
              </select>
              <textarea
                rows={2}
                required
                placeholder="Describe taste, cultivation, and storage..."
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0]"
              />
            </div>
            <button
              type="submit"
              disabled={!farmerProfile}
              className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold disabled:opacity-40"
            >
              Submit Product for Approval
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#252A24] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#245C3A]" />
              Your Farm Products ({myProducts.length})
            </h2>
            {loading ? (
              <p className="text-sm text-[#252A24]/60">Loading farm inventory...</p>
            ) : myProducts.length === 0 ? (
              <p className="text-sm text-[#252A24]/65">
                No products submitted yet. Use the form above to list your first harvest lot.
              </p>
            ) : (
              <div className="space-y-3">
                {myProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-xl border border-[#252A24]/10 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#F2EFE2] shrink-0">
                        <SafeImage src={p.images?.[0]} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#252A24]">{p.name}</p>
                        <p className="text-xs text-[#252A24]/60 tabular-nums">
                          {formatINR(p.price)} / {p.unit} · Status:{' '}
                          <span className="font-semibold uppercase text-[#245C3A]">
                            {p.approvalStatus}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="tabular-nums font-medium">Stock: {p.stockQuantity}</span>
                      <button
                        type="button"
                        onClick={() => handleStockBump(p, p.stockQuantity + 5)}
                        className="px-2.5 py-1 rounded-md border border-[#252A24]/20 hover:border-[#245C3A]"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStockBump(p, p.stockQuantity - 5)}
                        className="px-2.5 py-1 rounded-md border border-[#252A24]/20 hover:border-[#245C3A]"
                      >
                        -5
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
