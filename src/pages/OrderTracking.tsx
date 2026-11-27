import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Package,
  Printer,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { cancelOrderCustomer, fetchUserOrders } from '../services/firestoreService';
import type { Order, OrderStatus } from '../types';
import { canCancelOrder, formatINR } from '../utils/commerce';

const ALL_STEPS: OrderStatus[] = [
  'Order Placed',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export default function OrderTracking() {
  const { orderNumber: routeOrderNumber } = useParams<{ orderNumber?: string }>();
  const navigate = useNavigate();
  const { firebaseUser } = useAuth();
  const { showToast } = useToast();

  const [lookupInput, setLookupInput] = useState(routeOrderNumber || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchOrder = async (targetNumber: string) => {
    const clean = targetNumber.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');

    try {
      if (firebaseUser) {
        const userOrders = await fetchUserOrders(firebaseUser.uid);
        const match = userOrders.find((o) => o.orderNumber.toUpperCase() === clean);
        if (match) {
          setOrder(match);
          setLoading(false);
          return;
        }
      }

      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setErrorMsg(data.error || `Order ${clean} was not found.`);
      } else {
        setOrder(data.order);
      }
    } catch {
      setErrorMsg('Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeOrderNumber) {
      setLookupInput(routeOrderNumber);
      fetchOrder(routeOrderNumber);
    }
  }, [routeOrderNumber, firebaseUser?.uid]);

  useEffect(() => {
    if (!firebaseUser) return;
    fetchUserOrders(firebaseUser.uid)
      .then((list) => setRecentOrders(list.slice(0, 5)))
      .catch(() => {});
  }, [firebaseUser]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupInput.trim().toUpperCase();
    if (!clean) return;
    navigate(`/track-order/${encodeURIComponent(clean)}`);
  };

  const handleCancelOrder = async () => {
    if (!order || !canCancelOrder(order.orderStatus)) return;
    try {
      if (firebaseUser && order.userId === firebaseUser.uid) {
        const updated = await cancelOrderCustomer(order);
        setOrder(updated);
      }
      await fetch(`/api/orders/${encodeURIComponent(order.orderNumber)}/cancel`, {
        method: 'POST',
      }).catch(() => {});
      setOrder((prev) => (prev ? { ...prev, orderStatus: 'Cancelled' } : prev));
      showToast(`Order ${order.orderNumber} has been cancelled.`, 'info');
    } catch {
      showToast('Could not cancel order.', 'error');
    }
  };

  const activeIdx = order ? ALL_STEPS.indexOf(order.orderStatus) : -1;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <SEOHead
        title="Track Order – NatureRoots"
        description="Track your real-time farm-direct order status, download invoices, and check courier shipment details."
      />

      <div className="mb-8 no-print">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#252A24]">
          Order Tracking &amp; Invoice
        </h1>
        <p className="text-sm text-[#252A24]/65 mt-1">
          Enter your NatureRoots order number (e.g. NR-123456) to view live database status.
        </p>

        <form onSubmit={handleLookupSubmit} className="mt-5 flex flex-col sm:flex-row gap-3 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#252A24]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Enter Order ID (e.g. NR-842910)"
              aria-label="Order ID"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#252A24]/15 bg-white text-sm font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#245C3A] text-white text-sm font-semibold hover:bg-[#1B462C]"
          >
            Track Order
          </button>
        </form>

        {recentOrders.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#252A24]/60">Your recent orders:</span>
            {recentOrders.map((ro) => (
              <Link
                key={ro.id}
                to={`/track-order/${ro.orderNumber}`}
                className="px-2.5 py-1 rounded-md border border-[#252A24]/15 bg-white font-mono hover:border-[#245C3A]"
              >
                {ro.orderNumber}
              </Link>
            ))}
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-[#252A24]/10 p-10 text-center text-sm text-[#252A24]/65">
          Loading real order record...
        </div>
      )}

      {errorMsg && !loading && (
        <div className="bg-white rounded-2xl border border-[#252A24]/10 p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-[#A4774E] mx-auto" />
          <h2 className="font-display text-xl font-semibold text-[#252A24]">{errorMsg}</h2>
          <p className="text-sm text-[#252A24]/65">
            Verify the order number from your confirmation screen or{' '}
            <Link to="/contact" className="text-[#245C3A] font-medium hover:underline">
              contact support
            </Link>
            .
          </p>
        </div>
      )}

      {order && !loading && (
        <div className="space-y-6">
          {/* Header & Actions */}
          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#245C3A] font-semibold">
                ORDER #{order.orderNumber}
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#252A24] mt-1">
                Status: {order.orderStatus}
              </h2>
              <p className="text-xs text-[#252A24]/65 mt-1">
                Placed on {new Date(order.createdAt).toLocaleString('en-IN')} · Payment:{' '}
                <span className="font-semibold uppercase">{order.paymentStatus}</span> (
                {order.paymentMethod})
              </p>
              {order.estimatedDelivery && (
                <p className="text-xs text-[#245C3A] mt-1">
                  Configured Transit Window: {order.estimatedDelivery}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#252A24]/20 text-xs font-semibold text-[#252A24] hover:border-[#245C3A]"
              >
                <Printer className="w-4 h-4" />
                Download / Print Invoice
              </button>
              <Link
                to="/contact"
                className="px-4 py-2 rounded-lg border border-[#252A24]/20 text-xs font-semibold text-[#252A24] hover:border-[#245C3A]"
              >
                Contact Support
              </Link>
              {canCancelOrder(order.orderStatus) && (
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  className="px-4 py-2 rounded-lg border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Cancel Order
                </button>
              )}
            </div>
          </div>

          {/* 7-Stage Progress Timeline */}
          <div className="bg-white rounded-2xl border border-[#252A24]/10 p-6">
            <h3 className="font-display text-lg font-semibold text-[#252A24] mb-5">
              Shipment Timeline
            </h3>

            {order.orderStatus === 'Cancelled' ? (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-3 text-sm text-red-900">
                <XCircle className="w-5 h-5 shrink-0" />
                <span>This order was cancelled.</span>
              </div>
            ) : (
              <ol className="grid grid-cols-1 sm:grid-cols-7 gap-3">
                {ALL_STEPS.map((step, idx) => {
                  const done = activeIdx >= idx;
                  return (
                    <li
                      key={step}
                      className={`p-3 rounded-xl border text-xs ${
                        done
                          ? 'border-[#245C3A] bg-[#FAF8F0] text-[#245C3A] font-semibold'
                          : 'border-[#252A24]/10 text-[#252A24]/45'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 mb-1.5 ${done ? 'text-[#245C3A]' : 'text-[#252A24]/25'}`}
                      />
                      <span>{step}</span>
                    </li>
                  );
                })}
              </ol>
            )}

            {order.courierName && (
              <div className="mt-5 pt-4 border-t border-[#252A24]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#252A24]">
                  <Truck className="w-4 h-4 text-[#245C3A]" />
                  <span>
                    Courier: <strong>{order.courierName}</strong> · AWB:{' '}
                    <span className="font-mono">{order.trackingNumber}</span>
                  </span>
                </div>
                {order.trackingUrl && (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#245C3A] hover:underline"
                  >
                    Courier Tracking <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {order.timeline && order.timeline.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#252A24]/10 space-y-2">
                <p className="text-xs font-semibold text-[#252A24]/70">Recorded Activity Log</p>
                {order.timeline.map((ev, i) => (
                  <div key={i} className="text-xs flex flex-wrap justify-between gap-2 text-[#252A24]/80">
                    <span>
                      <strong>{ev.status}:</strong> {ev.note}
                    </span>
                    <span className="font-mono text-[#252A24]/55">
                      {new Date(ev.timestamp).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Items & Delivery Address */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 bg-white rounded-2xl border border-[#252A24]/10 p-6">
              <h3 className="font-display text-lg font-semibold text-[#252A24] mb-4">
                Items Ordered
              </h3>
              <ul className="divide-y divide-[#252A24]/10">
                {order.items.map((item, idx) => (
                  <li key={idx} className="py-3 flex justify-between gap-4 text-sm">
                    <div>
                      <p className="font-semibold text-[#252A24]">{item.productName}</p>
                      <p className="text-xs text-[#252A24]/60">
                        {item.variant} × {item.quantity} · {item.farmerName}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatINR(item.subtotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 pt-4 border-t border-[#252A24]/10 space-y-1.5 text-sm tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-[#252A24]/65">Subtotal</dt>
                  <dd>{formatINR(order.subtotal)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-[#245C3A]">
                    <dt>Discount</dt>
                    <dd>-{formatINR(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#252A24]/65">Shipping</dt>
                  <dd>{order.shippingFee === 0 ? 'Free' : formatINR(order.shippingFee)}</dd>
                </div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-[#252A24]/10">
                  <dt>Total Payable</dt>
                  <dd className="text-[#245C3A]">{formatINR(order.totalAmount)}</dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-5 bg-white rounded-2xl border border-[#252A24]/10 p-6 space-y-3 text-sm">
              <h3 className="font-display text-lg font-semibold text-[#252A24]">
                Delivery Address
              </h3>
              <p className="font-semibold text-[#252A24]">{order.shippingAddress.fullName}</p>
              <p className="text-[#252A24]/75">
                {order.shippingAddress.houseNumber}, {order.shippingAddress.street}
              </p>
              <p className="text-[#252A24]/75">
                {order.shippingAddress.city}, {order.shippingAddress.state} -{' '}
                <span className="font-mono">{order.shippingAddress.pincode}</span>
              </p>
              <p className="text-xs text-[#252A24]/60">Phone: {order.shippingAddress.phone}</p>
              {order.razorpayPaymentId && (
                <p className="text-xs text-[#252A24]/60 font-mono pt-2 border-t border-[#252A24]/10">
                  Payment Ref: {order.razorpayPaymentId}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
