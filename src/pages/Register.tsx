import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { signInWithGoogle, registerWithEmail } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authNote, setAuthNote] = useState('');

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Account connected with Google.');
      navigate('/account');
    } catch {
      showToast('Google Sign-In cancelled.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setAuthNote('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    setAuthNote('');
    try {
      await registerWithEmail(fullName.trim(), email.trim(), password, phone.trim());
      showToast('Account created! Please check your email for verification.');
      navigate('/account');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setAuthNote(
          'Email/Password registration requires enabling the Email/Password provider in Firebase Console (Authentication → Sign-in method). You can sign up instantly with Google above.'
        );
      } else {
        setAuthNote(msg || 'Registration failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <SEOHead
        title="Create Account – NatureRoots"
        description="Register as a NatureRoots customer or onboard your natural farm."
      />

      <div className="bg-white rounded-2xl border border-[#252A24]/10 p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#FAF8F0] border border-[#245C3A]/15 flex items-center justify-center mx-auto">
            <Leaf className="w-6 h-6 text-[#245C3A]" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#252A24]">
            Join NatureRoots
          </h1>
          <p className="text-xs text-[#252A24]/65">
            Shop farm-fresh produce or register your farm partner storefront.
          </p>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="w-full py-3 px-4 rounded-xl border border-[#252A24]/20 bg-[#FAF8F0] hover:bg-[#F2EFE2] text-sm font-semibold text-[#252A24]"
        >
          Sign Up with Google
        </button>

        <div className="relative flex items-center justify-center">
          <span className="border-t border-[#252A24]/10 w-full" />
          <span className="bg-white px-3 text-xs text-[#252A24]/50 whitespace-nowrap">
            or with email
          </span>
          <span className="border-t border-[#252A24]/10 w-full" />
        </div>

        {authNote && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
            {authNote}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
              Mobile Number (Optional)
            </label>
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
              Password (min 6 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-center text-[#252A24]/70">
          Already have an account?{' '}
          <Link to="/login" className="text-[#245C3A] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
