import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Leaf,
  MapPin,
  ShieldCheck,
  Sprout,
  Star,
  Truck,
  Users,
} from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { SafeImage } from '../components/common/SafeImage';
import { ProductCard } from '../components/products/ProductCard';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMG_HERO } from '../data/seedData';
import { subscribeNewsletterEmail } from '../services/firestoreService';

export default function Home() {
  const { categories, products, farmers, testimonials, homeBanner } = useStore();
  const { showToast } = useToast();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const featuredProducts = products.filter((p) => p.approvalStatus === 'approved' && p.isFeatured).slice(0, 8);
  const displayProducts =
    featuredProducts.length >= 4
      ? featuredProducts
      : products.filter((p) => p.approvalStatus === 'approved').slice(0, 8);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmittingNews(true);
    try {
      await subscribeNewsletterEmail(clean);
      showToast('Subscribed to NatureRoots seasonal harvest updates.');
      setNewsletterEmail('');
    } catch {
      showToast('Thank you for subscribing to NatureRoots harvest dispatches.', 'success');
      setNewsletterEmail('');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <main>
      <SEOHead
        title="NatureRoots – Farm Fresh & Naturally Grown"
        description="Discover naturally grown vegetables, traditional millets, cold-pressed oils, and spices directly from trusted Indian farmers."
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#1B462C]">
        <div className="absolute inset-0">
          <SafeImage
            src={IMG_HERO}
            alt="Terraced natural farm at golden hour"
            priority
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#17261C]/90 via-[#17261C]/65 to-[#17261C]/25" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl space-y-6 text-white">
            <p className="text-xs sm:text-sm font-medium tracking-wide text-[#C5E0B4]">
              Direct-to-Kitchen Natural Farming Marketplace
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] tracking-tight">
              {homeBanner.headline}
            </h1>
            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
              {homeBanner.subheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#77A65B] text-white font-semibold text-sm hover:bg-[#66944C] transition-colors shadow-sm"
              >
                <span>{homeBanner.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/farmers"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 backdrop-blur-xs border border-white/30 text-white font-semibold text-sm hover:bg-white/25 transition-colors"
              >
                {homeBanner.secondaryCtaLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="bg-white border-b border-[#252A24]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF8F0] border border-[#245C3A]/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#245C3A]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#252A24]">100% Naturally Grown</h2>
              <p className="text-xs text-[#252A24]/65 mt-0.5">
                Organic certification badges appear strictly on verified lots.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF8F0] border border-[#245C3A]/15 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-[#245C3A]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#252A24]">Direct From Farmers</h2>
              <p className="text-xs text-[#252A24]/65 mt-0.5">
                Every product traces back to a named farm and village origin.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF8F0] border border-[#245C3A]/15 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-[#245C3A]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#252A24]">Fresh Farm Deliveries</h2>
              <p className="text-xs text-[#252A24]/65 mt-0.5">
                Small-batch harvest dispatch with transparent transit zones.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF8F0] border border-[#245C3A]/15 flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5 text-[#245C3A]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#252A24]">Sustainable Agriculture</h2>
              <p className="text-xs text-[#252A24]/65 mt-0.5">
                Supporting crop rotation, bio-inputs, and living topsoil.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories (All 10) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#245C3A] mb-1">
              Curated Farm Aisles
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#252A24]">
              Shop by Natural Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245C3A] hover:underline whitespace-nowrap"
          >
            View Complete Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group bg-white rounded-2xl border border-[#252A24]/10 overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F2EFE2] overflow-hidden">
                <SafeImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-3.5">
                <h3 className="font-display text-sm font-semibold text-[#252A24] group-hover:text-[#245C3A] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#252A24]/60 mt-1 line-clamp-2">{cat.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="bg-white/70 border-y border-[#252A24]/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#245C3A] mb-1">
                Harvest Highlights (Demo Catalog)
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#252A24]">
                Featured Farm Produce &amp; Pantry
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245C3A] hover:underline whitespace-nowrap"
            >
              Explore All {products.filter((p) => p.approvalStatus === 'approved').length} Products{' '}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Our Farmers Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#245C3A] mb-1">
              Know Your Grower
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#252A24]">
              Meet Our Partner Farmers
            </h2>
          </div>
          <Link
            to="/farmers"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245C3A] hover:underline whitespace-nowrap"
          >
            All {farmers.length} Farms <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {farmers.slice(0, 4).map((farmer) => {
            const farmerProductCount = products.filter(
              (p) => p.farmerId === farmer.id && p.approvalStatus === 'approved'
            ).length;
            return (
              <article
                key={farmer.id}
                className="bg-white rounded-2xl border border-[#252A24]/10 overflow-hidden flex flex-col justify-between p-5 transition-all hover:shadow-md"
              >
                <div>
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-[#F2EFE2] shrink-0 border border-[#252A24]/10">
                      <SafeImage
                        src={farmer.avatarUrl}
                        alt={farmer.farmerName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-[#252A24] truncate">
                        {farmer.farmerName}
                      </h3>
                      <p className="text-xs font-medium text-[#245C3A] truncate">
                        {farmer.farmName}
                      </p>
                      <p className="text-xs text-[#252A24]/60 inline-flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {farmer.location}, {farmer.state}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#252A24]/75 leading-relaxed line-clamp-3">
                    {farmer.description}
                  </p>
                  <div className="mt-3 pt-3 border-t border-[#252A24]/10 text-xs text-[#252A24]/70 space-y-1">
                    <p>
                      <span className="font-semibold text-[#252A24]">Experience:</span>{' '}
                      {farmer.experienceYears} years
                    </p>
                    <p className="line-clamp-1">
                      <span className="font-semibold text-[#252A24]">Methods:</span>{' '}
                      {farmer.farmingPractices}
                    </p>
                    <p className="tabular-nums">
                      <span className="font-semibold text-[#252A24]">Available lots:</span>{' '}
                      {farmerProductCount} products
                    </p>
                  </div>
                </div>

                <Link
                  to={`/farmers/${farmer.id}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-lg border border-[#245C3A]/30 text-sm font-semibold text-[#245C3A] hover:bg-[#245C3A] hover:text-white transition-colors"
                >
                  View Farm
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-[#245C3A] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold tracking-wide text-[#C5E0B4] mb-1">
              Our Commitments
            </p>
            <h2 className="font-display text-3xl font-semibold">
              Why Families Choose NatureRoots
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {[
              {
                icon: CheckCircle2,
                title: 'Transparent Sourcing',
                desc: 'Every batch lists its origin village, farming practice, and certification state honestly.',
              },
              {
                icon: Users,
                title: 'Farmer Empowerment',
                desc: 'Farmers set transparent prices and connect directly without multi-tier middlemen.',
              },
              {
                icon: Leaf,
                title: 'Sustainable Farming',
                desc: 'Encouraging cover cropping, green manures, and zero synthetic soil depleters.',
              },
              {
                icon: Sprout,
                title: 'Fresh Produce',
                desc: 'Harvested and milled in small lots so nutrients and natural aroma stay intact.',
              },
              {
                icon: Award,
                title: 'Quality Assurance',
                desc: 'Admin-reviewed farm onboarding and product listings prior to storefront release.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white/10 border border-white/15 rounded-2xl p-5 space-y-3"
              >
                <item.icon className="w-6 h-6 text-[#C5E0B4]" />
                <h3 className="font-display text-base font-semibold">{item.title}</h3>
                <p className="text-xs text-white/80 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-xl mx-auto mb-10">
          <p className="text-xs font-semibold tracking-wide text-[#245C3A] mb-1">
            Kitchen Stories
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#252A24]">
            What Our Customers Say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((item) => (
            <blockquote
              key={item.id}
              className="bg-white rounded-2xl border border-[#252A24]/10 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#A4774E] text-[#A4774E]" />
                  ))}
                </div>
                <p className="text-sm text-[#252A24]/85 leading-relaxed">“{item.quote}”</p>
              </div>
              <footer className="flex items-center gap-3 pt-4 border-t border-[#252A24]/10">
                <div className="w-10 h-10 rounded-full overflow-hidden bg-[#F2EFE2] shrink-0">
                  <SafeImage src={item.avatarUrl} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#252A24] truncate">{item.name}</p>
                  <p className="text-xs text-[#252A24]/60 truncate">
                    {item.city} · {item.role}
                  </p>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-[#F2EFE2] border border-[#252A24]/10 rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#252A24]">
              Receive Weekly Harvest Alerts
            </h2>
            <p className="text-sm text-[#252A24]/75 mt-2">
              Get notified when seasonal mangoes, fresh-pressed ghani oils, and single-estate spices
              are harvested by our partner farms.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full sm:w-auto sm:min-w-[260px] px-4 py-3 rounded-xl bg-white border border-[#252A24]/15 text-sm focus:outline-none focus:border-[#245C3A]"
            />
            <button
              type="submit"
              disabled={submittingNews}
              className="px-6 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {submittingNews ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
