import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { ProductCard } from '../components/products/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  deleteUserAddress,
  fetchUserAddresses,
  fetchUserOrders,
  saveUserAddress,
} from '../services/firestoreService';
import type { Address, Order } from '../types';
import { formatINR } from '../utils/commerce';

type CustomerTab = 'orders' | 'profile' | 'addresses' | 'wishlist' | 'security';

export default function CustomerDashboard() {
  const { firebaseUser, profile, updatePersonalDetails, changeUserPassword, logout } = useAuth();
  const { products, wishlistIds, cartCount } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as CustomerTab) || 'orders';
  const [tab, setTab] = useState<CustomerTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [newPassword, setNewPassword] = useState('');

  const [addrForm, setAddrForm] = useState({
    fullName: '',
    phone: '',
    houseNumber: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  });

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as CustomerTab;
    if (paramTab) setTab(paramTab);
  }, [searchParams]);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoadingOrders(true);
    Promise.all([fetchUserOrders(firebaseUser.uid), fetchUserAddresses(firebaseUser.uid)])
      .then(([ordList, addrList]) => {
        setOrders(ordList);
        setAddresses(addrList);
      })
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [firebaseUser]);

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updatePersonalDetails(fullName.trim(), phone.trim());
      showToast('Profile details updated.');
    } catch {
      showToast('Could not update profile.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    try {
      const saved = await saveUserAddress(firebaseUser.uid, addrForm);
      setAddresses((prev) => [...prev, saved]);
      setAddrForm({
        fullName: '',
        phone: '',
        houseNumber: '',
        street: '',
        city: '',
        state: '',
        pincode: '',
      });
      showToast('Delivery address saved.');
    } catch {
      showToast('Failed to save address.', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!firebaseUser) return;
    try {
      await deleteUserAddress(firebaseUser.uid, id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed.', 'info');
    } catch {
      showToast('Failed to remove address.', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    try {
      await changeUserPassword(newPassword);
      setNewPassword('');
      showToast('Password updated successfully.');
    } catch (err: unknown) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Re-authenticate or use Google account security to update password.',
        'error'
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEOHead title="My Account – NatureRoots" description="Manage your NatureRoots orders, saved addresses, wishlist, and profile." />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#252A24]/10 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#245C3A]">Customer Dashboard</p>
          <h1 className="font-display text-3xl font-semibold text-[#252A24]">
            Welcome, {profile?.fullName || firebaseUser?.displayName || 'Customer'}
          </h1>
          <p className="text-xs text-[#252A24]/60 mt-0.5">{firebaseUser?.email}</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#252A24]/15 bg-white text-xs font-semibold"
          >
            <ShoppingBag className="w-4 h-4 text-[#245C3A]" />
            Cart ({cartCount})
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#252A24]/10 p-3 space-y-1">
          {[
            { id: 'orders' as const, label: 'My Orders', icon: Package },
            { id: 'profile' as const, label: 'Profile Details', icon: User },
            { id: 'addresses' as const, label: 'Saved Addresses', icon: MapPin },
            { id: 'wishlist' as const, label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
            { id: 'security' as const, label: 'Password & Security', icon: KeyRound },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                tab === item.id
                  ? 'bg-[#245C3A] text-white'
                  : 'text-[#252A24]/80 hover:bg-[#FAF8F0]'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        <section className="lg:col-span-9">
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#252A24]">Order History</h2>
              {loadingOrders ? (
                <div className="bg-white rounded-2xl border border-[#252A24]/10 p-8 text-sm text-[#252A24]/60">
                  Loading orders...
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#252A24]/10 p-10 text-center space-y-3">
                  <Package className="w-10 h-10 text-[#245C3A]/40 mx-auto" />
                  <p className="font-medium text-[#252A24]">You have not placed any orders yet.</p>
                  <Link
                    to="/shop"
                    className="inline-flex px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                  >
                    Explore Fresh Produce
                  </Link>
                </div>
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#245C3A]">
                        #{ord.orderNumber}
                      </p>
                      <p className="font-semibold text-[#252A24] mt-0.5">
                        {ord.orderStatus} · {ord.items.length} item(s)
                      </p>
                      <p className="text-xs text-[#252A24]/60 mt-0.5">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')} · Payment:{' '}
                        {ord.paymentStatus.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-bold text-[#252A24] tabular-nums">
                        {formatINR(ord.totalAmount)}
                      </span>
                      <Link
                        to={`/track-order/${ord.orderNumber}`}
                        className="px-4 py-2 rounded-lg bg-[#245C3A] text-white text-xs font-semibold hover:bg-[#1B462C]"
                      >
                        Track &amp; Invoice
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4 max-w-xl"
            >
              <h2 className="font-display text-2xl font-semibold text-[#252A24]">
                Personal Information
              </h2>
              <div>
                <label htmlFor="prof-name" className="text-xs font-semibold block mb-1">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-email" className="text-xs font-semibold block mb-1">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  disabled
                  value={firebaseUser?.email || ''}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#F2EFE2] text-sm text-[#252A24]/60"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="text-xs font-semibold block mb-1">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
              >
                Save Changes
              </button>
            </form>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#252A24]">Saved Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white rounded-2xl border border-[#252A24]/10 p-5 flex justify-between gap-3"
                  >
                    <div className="text-sm space-y-0.5">
                      <p className="font-semibold text-[#252A24]">{a.fullName}</p>
                      <p className="text-xs text-[#252A24]/75">
                        {a.houseNumber}, {a.street}
                      </p>
                      <p className="text-xs text-[#252A24]/75">
                        {a.city}, {a.state} - <span className="font-mono">{a.pincode}</span>
                      </p>
                      <p className="text-xs text-[#252A24]/60">Phone: {a.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      aria-label="Delete address"
                      className="text-red-700 hover:bg-red-50 p-2 rounded-lg h-fit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
              >
                <h3 className="font-display text-lg font-semibold text-[#252A24] flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#245C3A]" />
                  Add New Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Recipient Full Name"
                    value={addrForm.fullName}
                    onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                  />
                  <input
                    required
                    placeholder="Mobile Number"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                  />
                  <input
                    required
                    placeholder="House / Flat No."
                    value={addrForm.houseNumber}
                    onChange={(e) => setAddrForm({ ...addrForm, houseNumber: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                  />
                  <input
                    required
                    placeholder="Street / Locality"
                    value={addrForm.street}
                    onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                  />
                  <input
                    required
                    placeholder="City"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                  />
                  <input
                    required
                    placeholder="State"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                  />
                  <input
                    required
                    maxLength={6}
                    placeholder="6-Digit PIN Code"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#252A24]">Saved Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#252A24]/10 p-10 text-center text-sm text-[#252A24]/65">
                  No items saved yet. Tap the heart icon on any product to bookmark it here.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <form
              onSubmit={handleChangePassword}
              className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4 max-w-md"
            >
              <h2 className="font-display text-2xl font-semibold text-[#252A24]">
                Change Password
              </h2>
              <p className="text-xs text-[#252A24]/65">
                If you signed in with Google, password management is handled through your Google
                Account.
              </p>
              <div>
                <label htmlFor="new-pw" className="text-xs font-semibold block mb-1">
                  New Password
                </label>
                <input
                  id="new-pw"
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
              >
                Update Password
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
