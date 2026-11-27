import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  Leaf,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sprout,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/commerce';

export function Header() {
  const { firebaseUser, profile, isAdmin, isFarmer, logout } = useAuth();
  const { cartCount, wishlistIds, setIsCartDrawerOpen, homeBanner, shippingConfig, categories } =
    useStore();
  const navigate = useNavigate();

  const [bannerVisible, setBannerVisible] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 no-print">
      {bannerVisible && (
        <div className="bg-[#245C3A] text-white text-xs py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="truncate mx-auto font-medium tracking-wide">
              {homeBanner.announcementBar ||
                `Free farm-direct shipping on orders above ${formatINR(shippingConfig.freeShippingThreshold)}`}
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
              className="text-white/80 hover:text-white shrink-0 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#FAF8F0]/95 backdrop-blur-md border-b border-[#252A24]/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-1.5 sm:p-2 -ml-1 sm:-ml-2 rounded-lg text-[#252A24] hover:bg-[#252A24]/5"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 sm:gap-2 text-lg sm:text-xl font-display font-semibold tracking-tight text-[#245C3A] whitespace-nowrap shrink-0"
            >
              <Leaf className="w-4 h-4 sm:w-5 sm:h-5 text-[#77A65B] shrink-0" />
              <span>NatureRoots</span>
            </Link>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#252A24]/80"
          >
            <Link
              to="/"
              className="hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </Link>
            <Link
              to="/shop"
              className="hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              Shop
            </Link>
            <div
              className="relative"
              onMouseEnter={() => setCatDropdownOpen(true)}
              onMouseLeave={() => setCatDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatDropdownOpen((v) => !v)}
                aria-expanded={catDropdownOpen}
                className="inline-flex items-center gap-1 hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0 py-1"
              >
                <span>Categories</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {catDropdownOpen && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <div className="bg-white rounded-xl border border-[#252A24]/10 shadow-lg py-2 max-h-96 overflow-y-auto">
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/shop?category=${cat.slug}`}
                        onClick={() => setCatDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-[#252A24] hover:bg-[#FAF8F0] hover:text-[#245C3A]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <Link
              to="/farmers"
              className="hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              Our Farmers
            </Link>
            <Link
              to="/farming-practices"
              className="hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              Practices
            </Link>
            <Link
              to="/about"
              className="hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              About Us
            </Link>
            <Link
              to="/contact"
              className="hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </Link>
          </nav>

          {/* Zone 3: Compact E-Commerce Action Cluster */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              aria-expanded={searchOpen}
              className="p-1.5 sm:p-2 rounded-lg text-[#252A24]/80 hover:text-[#245C3A] hover:bg-[#252A24]/5 transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              to="/account?tab=wishlist"
              aria-label={`Wishlist (${wishlistIds.length} items)`}
              className="relative p-1.5 sm:p-2 rounded-lg text-[#252A24]/80 hover:text-[#245C3A] hover:bg-[#252A24]/5 transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#A4774E] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              aria-label={`Open shopping cart (${cartCount} items)`}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-[#252A24]/15 bg-white text-sm font-medium text-[#252A24] hover:border-[#245C3A] hover:text-[#245C3A] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span
                data-testid="cart-count"
                className="min-w-[20px] h-5 px-1.5 rounded-md bg-[#245C3A] text-white text-xs font-semibold flex items-center justify-center tabular-nums"
              >
                {cartCount}
              </span>
            </button>

            {firebaseUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  aria-expanded={profileMenuOpen}
                  aria-label="User account menu"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#245C3A] text-white text-xs sm:text-sm font-medium hover:bg-[#1B462C] transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden md:inline max-w-[100px] truncate">
                    {profile?.fullName?.split(' ')[0] || 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#252A24]/10 shadow-lg py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#252A24]/10">
                      <p className="text-sm font-semibold text-[#252A24] truncate">
                        {profile?.fullName || firebaseUser.displayName || 'Customer'}
                      </p>
                      <p className="text-xs text-[#252A24]/60 truncate">{firebaseUser.email}</p>
                    </div>
                    <Link
                      to="/account"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#252A24] hover:bg-[#FAF8F0]"
                    >
                      <User className="w-4 h-4 text-[#245C3A]" />
                      Customer Dashboard
                    </Link>
                    <Link
                      to="/track-order"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#252A24] hover:bg-[#FAF8F0]"
                    >
                      <Package className="w-4 h-4 text-[#245C3A]" />
                      Track Orders
                    </Link>
                    <Link
                      to="/farmer"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#252A24] hover:bg-[#FAF8F0]"
                    >
                      <Sprout className="w-4 h-4 text-[#245C3A]" />
                      {isFarmer ? 'Farmer Dashboard' : 'Sell as a Farmer'}
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-[#245C3A] hover:bg-[#FAF8F0]"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-700 hover:bg-red-50 border-t border-[#252A24]/10 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-[#245C3A] text-white text-xs sm:text-sm font-medium hover:bg-[#1B462C] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#252A24]/10 bg-white px-4 py-3">
            <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex gap-2">
              <label htmlFor="header-search-input" className="sr-only">
                Search natural products
              </label>
              <input
                id="header-search-input"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search millets, cold-pressed oil, turmeric, tomatoes..."
                autoFocus
                className="flex-1 px-4 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm focus:outline-none focus:border-[#245C3A]"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#245C3A] text-white text-sm font-medium hover:bg-[#1B462C] transition-colors whitespace-nowrap"
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#252A24]/10 bg-white px-4 py-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search farm produce..."
                aria-label="Search farm produce"
                className="flex-1 px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#245C3A] text-white text-sm font-medium"
              >
                Go
              </button>
            </form>
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                Home
              </Link>
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                Shop All
              </Link>
              <Link
                to="/farmers"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                Our Farmers
              </Link>
              <Link
                to="/farming-practices"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                Farming Practices
              </Link>
              <Link
                to="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                Track Order
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg hover:bg-[#FAF8F0]"
              >
                Contact
              </Link>
              <Link
                to="/farmer"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-[#245C3A] hover:bg-[#FAF8F0]"
              >
                Farmer Portal
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
