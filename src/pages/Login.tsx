import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Mail, Lock } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { signInWithGoogle, signInWithEmail, sendPasswordReset } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authNote, setAuthNote] = useState('');

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setAuthNote('');
    try {
      await signInWithGoogle();
      showToast('Signed in to NatureRoots.');
      navigate('/account');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthNote(msg);
      showToast('Sign-in did not complete.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthNote('');
    try {
      await signInWithEmail(email.trim(), password);
      showToast('Welcome back to NatureRoots.');
      navigate('/account');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setAuthNote(
          'Email/Password login is not enabled in Firebase Console yet. Enable Email/Password under Authentication → Sign-in method in Firebase Console, or use Continue with Google above.'
        );
      } else {
        setAuthNote('Invalid email or password. Please check your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setAuthNote('');
    try {
      await sendPasswordReset(email.trim());
      showToast('Password reset email sent. Check your inbox.');
      setResetMode(false);
    } catch {
      setAuthNote('Could not send password reset email. Verify the email address.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <SEOHead
        title="Sign In – NatureRoots"
        description="Sign in to manage orders, saved addresses, wishlist, and farmer or admin dashboards."
      />

      <div className="bg-white rounded-2xl border border-[#252A24]/10 p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#FAF8F0] border border-[#245C3A]/15 flex items-center justify-center mx-auto">
            <Leaf className="w-6 h-6 text-[#245C3A]" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#252A24]">
            {resetMode ? 'Reset Your Password' : 'Sign In to NatureRoots'}
          </h1>
          <p className="text-xs text-[#252A24]/65">
            Access your orders, saved addresses, and farm storefront controls.
          </p>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleSignIn}
          className="w-full py-3 px-4 rounded-xl border border-[#252A24]/20 bg-[#FAF8F0] hover:bg-[#F2EFE2] text-sm font-semibold text-[#252A24] transition-colors flex items-center justify-center gap-2"
        >
          <span>Continue with Google</span>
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

        {resetMode ? (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <div>
              <label htmlFor="reset-email" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                Account Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
            >
              Send Password Reset Link
            </button>
            <button
              type="button"
              onClick={() => setResetMode(false)}
              className="w-full text-xs text-[#245C3A] font-medium hover:underline"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#252A24]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="text-xs font-semibold text-[#252A24]/80">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setResetMode(true)}
                  className="text-xs text-[#245C3A] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#252A24]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        <p className="text-xs text-center text-[#252A24]/70">
          New to NatureRoots?{' '}
          <Link to="/register" className="text-[#245C3A] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
