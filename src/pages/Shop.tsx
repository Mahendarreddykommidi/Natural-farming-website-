import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { ProductCard } from '../components/products/ProductCard';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts, type ProductFilterOptions } from '../utils/commerce';

const PAGE_SIZE = 12;

export default function Shop() {
  const { products, categories, farmers, catalogLoading } = useStore();
  const { slug: routeCategorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = routeCategorySlug || searchParams.get('category') || 'all';
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categorySlug, setCategorySlug] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState<number>(2000);
  const [farmerOrLocation, setFarmerOrLocation] = useState('all');
  const [farmingMethod, setFarmingMethod] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ProductFilterOptions['sortBy']>('popularity');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const paramCat = routeCategorySlug || searchParams.get('category') || 'all';
    const paramSearch = searchParams.get('search') || '';
    setCategorySlug(paramCat);
    setSearch(paramSearch);
    setPage(1);
  }, [searchParams, routeCategorySlug]);

  const farmingMethods = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.farmingMethod) set.add(p.farmingMethod);
    });
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        search,
        categorySlug,
        maxPrice,
        farmerOrLocation,
        farmingMethod,
        inStockOnly,
        sortBy,
      }),
    [products, search, categorySlug, maxPrice, farmerOrLocation, farmingMethod, inStockOnly, sortBy]
  );

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSearch('');
    setCategorySlug('all');
    setMaxPrice(2000);
    setFarmerOrLocation('all');
    setFarmingMethod('all');
    setInStockOnly(false);
    setSortBy('popularity');
    setPage(1);
    setSearchParams({});
  };

  const activeCategoryName =
    categorySlug === 'all'
      ? 'All Natural Produce'
      : categories.find((c) => c.slug === categorySlug)?.name || 'Shop';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEOHead
        title={`${activeCategoryName} – NatureRoots Shop`}
        description="Browse chemical-free vegetables, millets, traditional rice, cold-pressed oils, and natural farm products directly from farmers."
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#252A24]/10">
        <div>
          <p className="text-xs font-semibold text-[#245C3A] mb-1">Direct Farm Marketplace</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
            {activeCategoryName}
          </h1>
          <p className="text-sm text-[#252A24]/65 mt-1 tabular-nums">
            Showing {filteredProducts.length} naturally grown{' '}
            {filteredProducts.length === 1 ? 'product' : 'products'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-white text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <label htmlFor="sort-select" className="sr-only">
            Sort products
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as ProductFilterOptions['sortBy']);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-white text-sm font-medium text-[#252A24]"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Sort: Newest Harvest</option>
          </select>

          <div className="inline-flex items-center rounded-lg border border-[#252A24]/15 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              aria-pressed={layout === 'grid'}
              className={`p-1.5 rounded-md ${
                layout === 'grid' ? 'bg-[#245C3A] text-white' : 'text-[#252A24]/70'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              aria-pressed={layout === 'list'}
              className={`p-1.5 rounded-md ${
                layout === 'list' ? 'bg-[#245C3A] text-white' : 'text-[#252A24]/70'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 bg-white rounded-2xl border border-[#252A24]/10 p-5 space-y-6 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#252A24]">Filter Harvest</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-[#245C3A] hover:underline"
            >
              Reset All
            </button>
          </div>

          {/* Search */}
          <div>
            <label htmlFor="shop-search" className="text-xs font-semibold text-[#252A24]/80 block mb-2">
              Search by Name
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#252A24]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="shop-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Turmeric, millet, ghee..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label htmlFor="shop-category" className="text-xs font-semibold text-[#252A24]/80 block mb-2">
              Category
            </label>
            <select
              id="shop-category"
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            >
              <option value="all">All 10 Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#252A24]/80 mb-2">
              <label htmlFor="shop-price">Max Price</label>
              <span className="tabular-nums text-[#245C3A]">Up to ₹{maxPrice}</span>
            </div>
            <input
              id="shop-price"
              type="range"
              min={50}
              max={2000}
              step={50}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setPage(1);
              }}
              className="w-full accent-[#245C3A]"
            />
          </div>

          {/* Farmer / Location */}
          <div>
            <label htmlFor="shop-farmer" className="text-xs font-semibold text-[#252A24]/80 block mb-2">
              Farmer or Region
            </label>
            <select
              id="shop-farmer"
              value={farmerOrLocation}
              onChange={(e) => {
                setFarmerOrLocation(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            >
              <option value="all">All Partner Farms</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.farmName}>
                  {f.farmName} ({f.location})
                </option>
              ))}
            </select>
          </div>

          {/* Farming Method */}
          <div>
            <label htmlFor="shop-method" className="text-xs font-semibold text-[#252A24]/80 block mb-2">
              Farming Method
            </label>
            <select
              id="shop-method"
              value={farmingMethod}
              onChange={(e) => {
                setFarmingMethod(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            >
              <option value="all">All Methods</option>
              {farmingMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Availability */}
          <label className="flex items-center gap-2.5 text-sm text-[#252A24] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(1);
              }}
              className="w-4 h-4 accent-[#245C3A] rounded"
            />
            <span>In Stock Only</span>
          </label>
        </aside>

        {/* Product Grid/List */}
        <div className="lg:col-span-9 space-y-6">
          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#252A24]/10 h-80 animate-pulse"
                />
              ))}
            </div>
          ) : pagedProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#252A24]/10 p-12 text-center">
              <X className="w-10 h-10 text-[#A4774E] mx-auto mb-3" />
              <h2 className="font-display text-xl font-semibold text-[#252A24]">
                No matching products found
              </h2>
              <p className="text-sm text-[#252A24]/65 mt-1 mb-5">
                Try broadening your price ceiling or clearing a category filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-lg bg-[#245C3A] text-white text-sm font-medium hover:bg-[#1B462C]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={
                layout === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-4'
              }
            >
              {pagedProducts.map((p) => (
                <ProductCard key={p.id} product={p} layout={layout} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Catalog pagination" className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-white text-sm font-medium disabled:opacity-40"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-9 h-9 rounded-lg text-sm font-semibold tabular-nums ${
                      pNum === page
                        ? 'bg-[#245C3A] text-white'
                        : 'border border-[#252A24]/15 bg-white text-[#252A24] hover:border-[#245C3A]'
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-2 rounded-lg border border-[#252A24]/15 bg-white text-sm font-medium disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
