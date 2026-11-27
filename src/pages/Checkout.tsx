import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Truck,
  Wallet,
} from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { fetchUserAddresses, saveOrderToFirestore } from '../services/firestoreService';
import type { Address, Order, PaymentMethod } from '../types';
import {
  calculateOrderTotals,
  evaluatePincodeShipping,
  formatINR,
  isValidIndianPincode,
} from '../utils/commerce';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const navigate = useNavigate();
  const { firebaseUser, profile } = useAuth();
  const { cart, appliedCoupon, shippingConfig, clearCart } = useStore();
  const { showToast } = useToast();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || firebaseUser?.email || '');
  const [houseNumber, setHouseNumber] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [processing, setProcessing] = useState(false);

  const [simPaymentModal, setSimPaymentModal] = useState<{
    orderId: string;
    amountPaise: number;
    serverToken: string;
    orderPayload: Partial<Order>;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName((v) => v || profile.fullName);
      setPhone((v) => v || profile.phone || '');
      setEmail((v) => v || profile.email);
    }
  }, [profile]);

  useEffect(() => {
    if (!firebaseUser) return;
    fetchUserAddresses(firebaseUser.uid)
      .then((list) => {
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setFullName(def.fullName);
          setPhone(def.phone);
          setHouseNumber(def.houseNumber);
          setStreet(def.street);
          setCity(def.city);
          setStateName(def.state);
          setPincode(def.pincode);
        }
      })
      .catch(() => {});
  }, [firebaseUser]);

  const totals = calculateOrderTotals(cart, appliedCoupon, pincode, shippingConfig, paymentMethod);
  const pinStatus = isValidIndianPincode(pincode)
    ? evaluatePincodeShipping(pincode, totals.subtotal - totals.discount, shippingConfig, paymentMethod)
    : null;

  useEffect(() => {
    if (paymentMethod === 'cod' && pinStatus && !pinStatus.codAvailable) {
      setPaymentMethod('razorpay');
    }
  }, [pinStatus, paymentMethod]);

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#252A24]">Your cart is empty</h1>
        <p className="text-sm text-[#252A24]/70 mt-2 mb-6">
          Add natural farm products before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-flex px-6 py-3 rounded-xl bg-[#245C3A] text-white text-sm font-semibold"
        >
          Shop Produce
        </Link>
      </main>
    );
  }

  const buildOrderPayload = (orderNumber: string): Partial<Order> => {
    const items = cart.map((c) => ({
      productId: c.productId,
      farmerId: c.farmerId,
      farmerName: c.farmerName,
      productName: c.productName,
      variant: c.variantName,
      quantity: c.quantity,
      unitPrice: c.unitPrice,
      subtotal: c.unitPrice * c.quantity,
      image: c.image,
    }));

    const estText = pinStatus?.serviceable
      ? `${pinStatus.estimatedDaysMin}–${pinStatus.estimatedDaysMax} business days (${pinStatus.zone} zone)`
      : undefined;

    return {
      id: `ord_${Date.now()}`,
      userId: firebaseUser?.uid || 'guest',
      orderNumber,
      customerName: fullName.trim(),
      customerEmail: email.trim(),
      customerPhone: phone.trim(),
      subtotal: totals.subtotal,
      discount: totals.discount,
      couponCode: appliedCoupon?.code || '',
      shippingFee: totals.shippingFee,
      tax: totals.tax,
      totalAmount: totals.totalAmount,
      paymentMethod,
      shippingAddress: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        houseNumber: houseNumber.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        deliveryInstructions: deliveryInstructions.trim(),
      },
      items,
      estimatedDelivery: estText,
      farmerIds: Array.from(new Set(items.map((i) => i.farmerId))),
      createdAt: new Date().toISOString(),
    };
  };

  const finalizeVerifiedOrder = async (order: Order) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await saveOrderToFirestore({ ...order, userId: firebaseUser.uid });
      } catch (err) {
        console.warn('Firestore order sync note:', err);
      }
    }
    await clearCart();
    showToast(`Order ${order.orderNumber} confirmed!`);
    navigate(`/track-order/${order.orderNumber}`);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !/^[0-9+\-\s]{8,15}$/.test(phone.trim()) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !houseNumber.trim() ||
      !street.trim() ||
      !city.trim() ||
      !stateName.trim()
    ) {
      showToast('Please complete all required delivery details.', 'error');
      return;
    }

    if (!isValidIndianPincode(pincode)) {
      showToast('Please enter a valid 6-digit Indian PIN code.', 'error');
      return;
    }

    if (pinStatus && !pinStatus.serviceable) {
      showToast(pinStatus.message, 'error');
      return;
    }

    setProcessing(true);
    const orderNumber = `NR-${Date.now().toString().slice(-6)}`;
    const orderPayload = buildOrderPayload(orderNumber);

    try {
      if (paymentMethod === 'cod') {
        const res = await fetch('/api/orders/cod', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderPayload }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'COD order failed');
        await finalizeVerifiedOrder(data.order);
        return;
      }

      // Online Payment via Razorpay
      const createRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountINR: totals.totalAmount,
          receipt: orderNumber,
          notes: { customerEmail: email.trim() },
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) throw new Error(createData.error || 'Unable to start payment');

      if (createData.mode === 'razorpay') {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout SDK.');
        }

        const rzp = new window.Razorpay({
          key: createData.keyId,
          amount: createData.amount,
          currency: createData.currency,
          name: 'NatureRoots',
          description: `Farm Direct Order ${orderNumber}`,
          order_id: createData.orderId,
          prefill: {
            name: fullName.trim(),
            email: email.trim(),
            contact: phone.trim(),
          },
          theme: { color: '#245C3A' },
          modal: {
            ondismiss: () => {
              setProcessing(false);
              showToast('Payment was cancelled. Your cart has been preserved.', 'info');
            },
          },
          handler: async (response: Record<string, string>) => {
            try {
              const verifyRes = await fetch('/api/razorpay/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  mode: 'razorpay',
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  orderPayload,
                }),
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.verified) {
                throw new Error(verifyData.error || 'Payment verification failed');
              }
              await finalizeVerifiedOrder(verifyData.order);
            } catch (err: unknown) {
              showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
              setProcessing(false);
            }
          },
        });

        rzp.on('payment.failed', () => {
          setProcessing(false);
          showToast('Payment failed. Please retry or choose another payment method.', 'error');
        });

        rzp.open();
      } else {
        // Preview test payment modal backed by server HMAC token verification
        setSimPaymentModal({
          orderId: createData.orderId,
          amountPaise: createData.amount,
          serverToken: createData.serverToken,
          orderPayload,
        });
        setProcessing(false);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Checkout error', 'error');
      setProcessing(false);
    }
  };

  const handleConfirmTestPayment = async () => {
    if (!simPaymentModal) return;
    setProcessing(true);
    try {
      const verifyRes = await fetch('/api/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'test_simulation',
          razorpay_order_id: simPaymentModal.orderId,
          serverToken: simPaymentModal.serverToken,
          amountPaise: simPaymentModal.amountPaise,
          orderPayload: simPaymentModal.orderPayload,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.verified) {
        throw new Error(verifyData.error || 'Verification failed');
      }
      setSimPaymentModal(null);
      await finalizeVerifiedOrder(verifyData.order);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Payment failed', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEOHead
        title="Secure Checkout – NatureRoots"
        description="Complete your natural farm-fresh order with PIN code verification and Razorpay or COD checkout."
      />

      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
          Secure Checkout
        </h1>
        <p className="text-sm text-[#252A24]/65 mt-1">
          Verify your delivery PIN code and pay safely via Razorpay or Cash on Delivery.
        </p>
      </div>

      <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Customer & Address Details + Payment Method */}
        <div className="lg:col-span-7 space-y-6">
          {savedAddresses.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#252A24]/10 p-5">
              <h2 className="text-sm font-semibold text-[#252A24] mb-3">Saved Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setFullName(addr.fullName);
                      setPhone(addr.phone);
                      setHouseNumber(addr.houseNumber);
                      setStreet(addr.street);
                      setCity(addr.city);
                      setStateName(addr.state);
                      setPincode(addr.pincode);
                    }}
                    className="text-left p-3 rounded-xl border border-[#252A24]/15 hover:border-[#245C3A] bg-[#FAF8F0] text-xs space-y-0.5"
                  >
                    <p className="font-semibold text-[#252A24]">{addr.fullName}</p>
                    <p className="text-[#252A24]/70">
                      {addr.houseNumber}, {addr.street}
                    </p>
                    <p className="text-[#252A24]/70">
                      {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <section className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#252A24]">
              1. Delivery Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-name" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  Full Name *
                </label>
                <input
                  id="co-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div>
                <label htmlFor="co-phone" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  Mobile Number *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-email" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  Email Address *
                </label>
                <input
                  id="co-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div>
                <label htmlFor="co-house" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  House / Flat No. *
                </label>
                <input
                  id="co-house"
                  required
                  value={houseNumber}
                  onChange={(e) => setHouseNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div>
                <label htmlFor="co-street" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  Street / Locality *
                </label>
                <input
                  id="co-street"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div>
                <label htmlFor="co-city" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  City *
                </label>
                <input
                  id="co-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div>
                <label htmlFor="co-state" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  State *
                </label>
                <input
                  id="co-state"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>

              <div>
                <label htmlFor="co-pincode" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  6-Digit PIN Code *
                </label>
                <input
                  id="co-pincode"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="560001"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm font-mono"
                />
              </div>

              <div>
                <label htmlFor="co-notes" className="text-xs font-semibold text-[#252A24]/80 block mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="co-notes"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Call on arrival / leave at gate"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#252A24]/15 bg-[#FAF8F0] text-sm"
                />
              </div>
            </div>

            {pinStatus && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  pinStatus.serviceable
                    ? 'bg-[#FAF8F0] border border-[#245C3A]/20 text-[#245C3A]'
                    : 'bg-red-50 border border-red-200 text-red-800'
                }`}
              >
                {pinStatus.serviceable ? (
                  <Truck className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{pinStatus.message}</span>
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#252A24]">
              2. Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'razorpay' as const, label: 'Razorpay Checkout', sub: 'All online options', icon: ShieldCheck },
                { id: 'upi' as const, label: 'UPI (GPay / PhonePe)', sub: 'Instant via Razorpay', icon: Smartphone },
                { id: 'card' as const, label: 'Credit / Debit Card', sub: 'Visa, Mastercard, RuPay', icon: CreditCard },
                { id: 'netbanking' as const, label: 'Net Banking', sub: 'Major Indian banks', icon: Wallet },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-[#245C3A] bg-[#FAF8F0]'
                      : 'border-[#252A24]/15 hover:border-[#245C3A]/50'
                  }`}
                >
                  <opt.icon className="w-5 h-5 text-[#245C3A] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#252A24]">{opt.label}</p>
                    <p className="text-xs text-[#252A24]/60">{opt.sub}</p>
                  </div>
                </button>
              ))}

              {shippingConfig.codEnabled && (!pinStatus || pinStatus.codAvailable) && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition-colors sm:col-span-2 ${
                    paymentMethod === 'cod'
                      ? 'border-[#245C3A] bg-[#FAF8F0]'
                      : 'border-[#252A24]/15 hover:border-[#245C3A]/50'
                  }`}
                >
                  <Truck className="w-5 h-5 text-[#A4774E] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-[#252A24]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#252A24]/60">
                      Available up to {formatINR(shippingConfig.codMaxOrderValue)} in standard &amp; metro zones.
                    </p>
                  </div>
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#252A24]">Order Summary</h2>

          <ul className="divide-y divide-[#252A24]/10 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <li key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#252A24] truncate">{item.productName}</p>
                  <p className="text-xs text-[#252A24]/60">
                    {item.variantName} × {item.quantity}
                  </p>
                </div>
                <span className="font-semibold text-[#252A24] tabular-nums shrink-0">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 pt-3 border-t border-[#252A24]/10 text-sm tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[#252A24]/70">Subtotal</dt>
              <dd className="font-semibold">{formatINR(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-[#245C3A]">
                <dt>Discount ({appliedCoupon?.code})</dt>
                <dd className="font-semibold">-{formatINR(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#252A24]/70">Shipping Fee</dt>
              <dd className="font-semibold">
                {totals.shippingFee === 0 ? 'Free' : formatINR(totals.shippingFee)}
              </dd>
            </div>
            {totals.tax > 0 && (
              <div className="flex justify-between">
                <dt className="text-[#252A24]/70">Tax</dt>
                <dd className="font-semibold">{formatINR(totals.tax)}</dd>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-[#252A24]/10 text-base">
              <dt className="font-semibold text-[#252A24]">Final Payable</dt>
              <dd className="font-bold text-[#245C3A] text-xl">{formatINR(totals.totalAmount)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={processing || (pinStatus !== null && !pinStatus.serviceable)}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C] disabled:opacity-50 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {processing
              ? 'Processing...'
              : paymentMethod === 'cod'
              ? `Place COD Order (${formatINR(totals.totalAmount)})`
              : `Pay ${formatINR(totals.totalAmount)} Securely`}
          </button>

          <p className="text-xs text-[#252A24]/60 text-center">
            Payment signatures are verified server-side before order confirmation.
          </p>
        </aside>
      </form>

      {/* Preview Razorpay Test Checkout Modal (when RAZORPAY_KEY_ID/SECRET aren't set yet) */}
      {simPaymentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sim-pay-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#252A24]/55 backdrop-blur-xs"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#252A24]/10 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#245C3A] text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 id="sim-pay-title" className="font-display text-lg font-semibold text-[#252A24]">
                  Razorpay Preview Checkout
                </h3>
                <p className="text-xs text-[#252A24]/60">
                  Order {simPaymentModal.orderId} · Server HMAC Verified
                </p>
              </div>
            </div>

            <div className="bg-[#FAF8F0] rounded-xl p-4 flex items-center justify-between text-sm">
              <span className="text-[#252A24]/75">Payable Amount</span>
              <span className="text-xl font-bold text-[#245C3A] tabular-nums">
                {formatINR(simPaymentModal.amountPaise / 100)}
              </span>
            </div>

            <p className="text-xs text-[#252A24]/70 leading-relaxed">
              Preview Razorpay checkout is active in this environment. Authorize this test payment
              to complete server-verified order creation, or cancel to return to checkout without
              charging.
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSimPaymentModal(null);
                  showToast('Payment cancelled. No charge recorded.', 'info');
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#252A24]/20 text-sm font-semibold text-[#252A24]"
              >
                Cancel Payment
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmTestPayment}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
              >
                <CheckCircle2 className="w-4 h-4" />
                {processing ? 'Verifying...' : 'Authorize Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
