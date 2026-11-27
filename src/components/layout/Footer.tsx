import { Link } from 'react-router-dom';
import { Leaf, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function Footer() {
  const { categories } = useStore();

  return (
    <footer className="bg-[#1B462C] text-white/90 pt-16 pb-10 border-t border-[#245C3A] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/15">
          {/* Brand & About */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 font-display text-2xl font-semibold text-white">
              <Leaf className="w-5 h-5 text-[#77A65B]" />
              <span>NatureRoots</span>
            </Link>
            <p className="text-sm text-white/75 leading-relaxed">
              Farm Fresh &amp; Naturally Grown. Connecting honest smallholder natural farmers directly
              with mindful kitchens across India.
            </p>
            <div className="space-y-2 text-xs text-white/75 pt-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#77A65B] shrink-0" />
                <span>42 Millet Yard, Indiranagar, Bengaluru 560038</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#77A65B] shrink-0" />
                <span className="tabular-nums">+91 80 4120 7788</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#77A65B] shrink-0" />
                <span>care@natureroots.farm</span>
              </div>
            </div>
          </div>

          {/* Shop Categories */}
          <div>
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Shop Categories
            </h3>
            <ul className="grid grid-cols-1 gap-2 text-sm text-white/75">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/shop" className="text-[#C5E0B4] hover:text-white font-medium">
                  Browse All 10 Categories &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Marketplace & Farmers */}
          <div>
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Farm &amp; Community
            </h3>
            <ul className="space-y-2 text-sm text-white/75">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About NatureRoots
                </Link>
              </li>
              <li>
                <Link to="/farmers" className="hover:text-white transition-colors">
                  Meet Our Farmers
                </Link>
              </li>
              <li>
                <Link to="/farming-practices" className="hover:text-white transition-colors">
                  Natural Farming Practices
                </Link>
              </li>
              <li>
                <Link to="/farmer" className="hover:text-white transition-colors">
                  Farmer Partner Portal
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Customer Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Social */}
          <div>
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Policies &amp; Care
            </h3>
            <ul className="space-y-2 text-sm text-white/75">
              <li>
                <Link to="/policy/shipping" className="hover:text-white transition-colors">
                  Shipping Information
                </Link>
              </li>
              <li>
                <Link to="/policy/returns" className="hover:text-white transition-colors">
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policy/terms" className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
            <div className="mt-5 pt-4 border-t border-white/10">
              <p className="text-xs text-white/60 mb-2">Follow our harvest journal</p>
              <div className="flex items-center gap-4 text-xs font-medium text-white/85">
                <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-white">
                  Instagram
                </a>
                <a href="https://youtube.com" target="_blank" rel="noreferrer" className="hover:text-white">
                  YouTube
                </a>
                <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-white">
                  Facebook
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>&copy; {new Date().getFullYear()} NatureRoots Farm Marketplace. Demo catalog items are labeled as demo.</p>
          <p>Farm-direct natural produce · Verified certifications shown only where documented.</p>
        </div>
      </div>
    </footer>
  );
}
