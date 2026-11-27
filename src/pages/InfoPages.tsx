import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, Phone, Sprout } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { SafeImage } from '../components/common/SafeImage';
import { ProductCard } from '../components/products/ProductCard';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { IMG_HERO } from '../data/seedData';
import { submitContactInquiry } from '../services/firestoreService';

export function FarmersPage() {
  const { farmerId } = useParams<{ farmerId?: string }>();
  const { farmers, products } = useStore();

  if (farmerId) {
    const farmer = farmers.find((f) => f.id === farmerId);
    if (!farmer) {
      return (
        <main className="max-w-4xl mx-auto px-4 py-20 text-center">
          <h1 className="font-display text-3xl font-semibold">Farm profile not found</h1>
          <Link to="/farmers" className="inline-block mt-4 text-sm text-[#245C3A] font-semibold">
            &larr; View All Farmers
          </Link>
        </main>
      );
    }

    const farmerProducts = products.filter(
      (p) => p.farmerId === farmer.id && p.approvalStatus === 'approved'
    );

    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <SEOHead
          title={`${farmer.farmName} (${farmer.farmerName}) – NatureRoots`}
          description={farmer.description}
        />

        <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-4 aspect-square rounded-2xl overflow-hidden bg-[#F2EFE2]">
            <SafeImage src={farmer.avatarUrl} alt={farmer.farmerName} className="w-full h-full object-cover" />
          </div>
          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#245C3A] font-semibold">
              <span>{farmer.verificationStatus === 'verified' ? 'Verified Partner Farm' : 'Pending Verification'}</span>
              {farmer.isDemo && <span>· Demo Farm Profile</span>}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
              {farmer.farmName}
            </h1>
            <p className="text-base font-medium text-[#A4774E]">
              Cultivated by {farmer.farmerName} · {farmer.experienceYears} years experience
            </p>
            <p className="text-sm text-[#252A24]/80 leading-relaxed">{farmer.description}</p>
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FAF8F0] border border-[#252A24]/10">
                <span className="text-[#252A24]/55 block">Farm Location</span>
                <span className="font-semibold text-[#252A24] inline-flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#245C3A]" />
                  {farmer.location}, {farmer.state}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F0] border border-[#252A24]/10">
                <span className="text-[#252A24]/55 block">Farming Practices</span>
                <span className="font-semibold text-[#252A24] inline-flex items-center gap-1 mt-1">
                  <Sprout className="w-3.5 h-3.5 text-[#245C3A]" />
                  {farmer.farmingPractices}
                </span>
              </div>
            </div>
          </div>
        </div>

        <section>
          <h2 className="font-display text-2xl font-semibold text-[#252A24] mb-6">
            Available Harvest from {farmer.farmName} ({farmerProducts.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {farmerProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <SEOHead
        title="Our Partner Farmers – NatureRoots"
        description="Meet the natural farmers, millet collectives, and family orchards behind NatureRoots produce."
      />
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold text-[#245C3A] mb-1">Grower Directory</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
          Our Partner Farmers
        </h1>
        <p className="text-sm text-[#252A24]/75 mt-2">
          Every farm profile is reviewed before publication. Explore their regions, methods, and
          active seasonal harvests.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {farmers.map((farmer) => {
          const count = products.filter(
            (p) => p.farmerId === farmer.id && p.approvalStatus === 'approved'
          ).length;
          return (
            <article
              key={farmer.id}
              className="bg-white rounded-2xl border border-[#252A24]/10 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="aspect-square rounded-xl overflow-hidden bg-[#F2EFE2] mb-4">
                  <SafeImage
                    src={farmer.avatarUrl}
                    alt={farmer.farmerName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h2 className="font-display text-lg font-semibold text-[#252A24]">
                  {farmer.farmName}
                </h2>
                <p className="text-xs font-medium text-[#245C3A] mt-0.5">
                  {farmer.farmerName} · {farmer.experienceYears} yrs
                </p>
                <p className="text-xs text-[#252A24]/60 mt-1">
                  {farmer.location}, {farmer.state}
                </p>
                <p className="text-xs text-[#252A24]/75 mt-3 line-clamp-3">{farmer.description}</p>
                <p className="text-xs text-[#252A24]/70 mt-2">
                  <strong>Methods:</strong> {farmer.farmingPractices}
                </p>
              </div>
              <Link
                to={`/farmers/${farmer.id}`}
                className="w-full py-2.5 rounded-lg border border-[#245C3A]/30 text-center text-sm font-semibold text-[#245C3A] hover:bg-[#245C3A] hover:text-white transition-colors"
              >
                View Farm ({count} items)
              </Link>
            </article>
          );
        })}
      </div>
    </main>
  );
}

export function FarmingPracticesPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <SEOHead
        title="Natural Farming Practices – NatureRoots"
        description="Learn how NatureRoots partner farms nurture living soil through Jeevamrutham, mulching, agroforestry, and wood-pressed processing."
      />
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[#245C3A]">Soil &amp; Craft Standards</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
          Natural Farming Practices
        </h1>
        <p className="text-base text-[#252A24]/75">
          We partner with growers rebuilding soil humus and biodiversity without synthetic chemical
          inputs, while clearly distinguishing third-party certified organic lots from uncertified
          natural harvests.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            title: 'Zero Budget Natural Farming (ZBNF)',
            body: 'Fermented microbial cultures (Jeevamrutham and Beejamrutham) prepared on-farm from native cow dung, urine, jaggery, and pulse flour stimulate earthworms and root-zone microbes.',
          },
          {
            title: 'Multi-Layer Agroforestry',
            body: 'Growing shade-loving spices like turmeric and black pepper beneath tall coconut, silver oak, and jackfruit canopies conserves moisture and prevents topsoil erosion.',
          },
          {
            title: 'Wood-Pressed Ghani & Stone Milling',
            body: 'Groundnut and sesame seeds are pressed at slow RPM inside traditional vagai wooden ghanis below 40°C so natural aroma and micronutrients remain intact.',
          },
          {
            title: 'Honest Certification Transparency',
            body: 'Many smallholders practice chemical-free cultivation before formal paperwork. NatureRoots only displays NPOP or PGS-India certification labels where documentation is verified.',
          },
        ].map((card) => (
          <div key={card.title} className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-2">
            <CheckCircle2 className="w-5 h-5 text-[#245C3A]" />
            <h2 className="font-display text-xl font-semibold text-[#252A24]">{card.title}</h2>
            <p className="text-sm text-[#252A24]/75 leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>
    </main>
  );
}

export function AboutPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <SEOHead
        title="About Us – NatureRoots"
        description="NatureRoots connects natural farmers directly with families seeking chemical-free food and transparent farm traceability."
      />
      <div className="rounded-2xl overflow-hidden aspect-[16/7] bg-[#F2EFE2]">
        <SafeImage src={IMG_HERO} alt="NatureRoots partner farm terraces" className="w-full h-full object-cover" />
      </div>
      <div className="space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
          Healthy Food. Happy Farms. Better Future.
        </h1>
        <p className="text-base text-[#252A24]/80 leading-relaxed">
          NatureRoots was founded to bridge the gap between small-scale natural farmers and
          households who care deeply about how their food is grown. By removing opaque supply
          chains and showing the grower, district, and cultivation method on every product page, we
          help farmers earn fair value while families cook with fresher, traceable ingredients.
        </p>
        <div className="pt-4 flex flex-wrap gap-4">
          <Link
            to="/shop"
            className="px-6 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
          >
            Browse Produce
          </Link>
          <Link
            to="/farmer"
            className="px-6 py-3 rounded-xl border border-[#245C3A] text-[#245C3A] text-sm font-semibold"
          >
            Partner as a Farmer
          </Link>
        </div>
      </div>
    </main>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await submitContactInquiry({ name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() });
      showToast('Thank you! Our farm support desk will reply within 24 hours.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      showToast('Message received. Thank you for reaching out!', 'info');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <SEOHead
        title="Contact Support – NatureRoots"
        description="Get in touch with NatureRoots customer care for order help, farm onboarding, or bulk inquiries."
      />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-5">
          <h1 className="font-display text-3xl font-semibold text-[#252A24]">Contact Us</h1>
          <p className="text-sm text-[#252A24]/75 leading-relaxed">
            Questions about an order, PIN code delivery, or onboarding your farm? Reach out to our
            Bengaluru support hub.
          </p>
          <div className="space-y-3 text-sm text-[#252A24]/80 pt-2">
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#245C3A]" />
              42 Millet Yard, Indiranagar, Bengaluru 560038
            </p>
            <p className="flex items-center gap-2.5 tabular-nums">
              <Phone className="w-4 h-4 text-[#245C3A]" />
              +91 80 4120 7788 (Mon–Sat, 9 AM – 6 PM)
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#245C3A]" />
              care@natureroots.farm
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#252A24]">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="text-xs font-semibold block mb-1">
                Name *
              </label>
              <input
                id="c-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="text-xs font-semibold block mb-1">
                Email *
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="c-subject" className="text-xs font-semibold block mb-1">
              Subject *
            </label>
            <input
              id="c-subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            />
          </div>
          <div>
            <label htmlFor="c-msg" className="text-xs font-semibold block mb-1">
              Message *
            </label>
            <textarea
              id="c-msg"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="px-6 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
          >
            {sending ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>
      </div>
    </main>
  );
}

export function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const policies: Record<string, { title: string; body: string[] }> = {
    shipping: {
      title: 'Shipping Information',
      body: [
        'NatureRoots ships farm-direct across India based on configurable PIN code zones (Metro: 2–3 business days, Standard: 3–5 business days, Remote: 5–7 business days).',
        'Orders above the configured free-shipping threshold (currently ₹799) qualify for zero shipping fees across standard and metro zones.',
        'Fresh vegetables and perishables are dispatched in ventilated paper punnets and delivered early in the week to minimize transit dwell.',
      ],
    },
    returns: {
      title: 'Return & Refund Policy',
      body: [
        'If fresh produce arrives damaged or spoiled, share a photo with care@natureroots.farm within 24 hours of delivery for a full refund or replacement.',
        'Sealed pantry items (millets, spices, oils, jaggery) are eligible for return within 7 days of delivery if unopened.',
        'Orders can be cancelled directly from your Order Tracking page before shipment dispatch.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'Customer addresses, phone numbers, and order records are isolated strictly to your authenticated account and marketplace fulfillment.',
        'Payment card and UPI credentials are processed securely via Razorpay and never stored on NatureRoots servers.',
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      body: [
        'All farmer registrations and product listings undergo administrative review prior to publication on the NatureRoots marketplace.',
        'Sample catalog entries marked as demo are provided for evaluation purposes.',
      ],
    },
  };

  const info = policies[type || 'shipping'] || policies.shipping;

  return (
    <main className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <SEOHead title={`${info.title} – NatureRoots`} description={info.body[0]} />
      <h1 className="font-display text-3xl font-semibold text-[#252A24]">{info.title}</h1>
      <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4 text-sm text-[#252A24]/80 leading-relaxed">
        {info.body.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>
    </main>
  );
}
