import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  canCancelOrder,
  DEFAULT_SHIPPING_CONFIG,
  evaluatePincodeShipping,
} from './src/utils/commerce';
import type { Order, OrderStatus } from './src/types';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const PAYMENT_HMAC_SECRET =
  process.env.PAYMENT_TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

function loadOrdersStore(): Order[] {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    const raw = fs.readFileSync(ORDERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrdersStore(orders: Order[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist server order store:', err);
  }
}

let serverOrders: Order[] = loadOrdersStore();

function signTestOrderToken(orderId: string, amountPaise: number): string {
  return crypto
    .createHmac('sha256', PAYMENT_HMAC_SECRET)
    .update(`${orderId}:${amountPaise}`)
    .digest('hex');
}

function getAppUrl(req: express.Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    });
  });

  // Configurable PIN code shipping check
  app.post('/api/shipping/check-pincode', (req, res) => {
    const { pincode, subtotal = 0, paymentMethod = 'razorpay', config } = req.body || {};
    if (typeof pincode !== 'string') {
      return res.status(400).json({ error: 'PIN code is required.' });
    }
    const mergedConfig = { ...DEFAULT_SHIPPING_CONFIG, ...(config || {}) };
    const estimate = evaluatePincodeShipping(
      pincode,
      Number(subtotal) || 0,
      mergedConfig,
      String(paymentMethod)
    );
    return res.json(estimate);
  });

  // Create Razorpay order securely on server
  app.post('/api/razorpay/create-order', async (req, res) => {
    try {
      const { amountINR, receipt, notes } = req.body || {};
      const amount = Number(amountINR);
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: 'Invalid payable amount.' });
      }
      const amountPaise = Math.round(amount * 100);
      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;

      if (keyId && keySecret) {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: String(receipt || `nr_${Date.now()}`).slice(0, 40),
            notes: notes || {},
          }),
        });

        if (!rzpRes.ok) {
          const errText = await rzpRes.text();
          console.error('Razorpay order creation failed:', errText);
          return res.status(502).json({ error: 'Unable to initialize Razorpay payment order.' });
        }

        const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };
        return res.json({
          mode: 'razorpay',
          keyId,
          orderId: rzpOrder.id,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
        });
      }

      // Server-signed test mode when Razorpay credentials are not yet configured in Secrets
      const orderId = `order_nr_${crypto.randomBytes(8).toString('hex')}`;
      const serverToken = signTestOrderToken(orderId, amountPaise);
      return res.json({
        mode: 'test_simulation',
        orderId,
        amount: amountPaise,
        currency: 'INR',
        serverToken,
      });
    } catch (err) {
      console.error('Create Razorpay order error:', err);
      return res.status(500).json({ error: 'Failed to create payment order.' });
    }
  });

  // Verify Razorpay payment signature on server & create confirmed order
  app.post('/api/razorpay/verify', (req, res) => {
    try {
      const {
        mode,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        serverToken,
        amountPaise,
        orderPayload,
      } = req.body || {};

      if (!orderPayload || !Array.isArray(orderPayload.items) || orderPayload.items.length === 0) {
        return res.status(400).json({ error: 'Order items are required.' });
      }

      let verified = false;
      let finalPaymentId = razorpay_payment_id;

      if (mode === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
          return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
        }
        const expectedSig = crypto
          .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(`${razorpay_order_id}|${razorpay_payment_id}`)
          .digest('hex');
        verified = crypto.timingSafeEqual(
          Buffer.from(expectedSig, 'utf8'),
          Buffer.from(String(razorpay_signature), 'utf8')
        );
      } else if (mode === 'test_simulation') {
        const expectedToken = signTestOrderToken(String(razorpay_order_id), Number(amountPaise));
        if (serverToken && String(serverToken).length === expectedToken.length) {
          verified = crypto.timingSafeEqual(
            Buffer.from(expectedToken, 'utf8'),
            Buffer.from(String(serverToken), 'utf8')
          );
        }
        finalPaymentId = razorpay_payment_id || `pay_nr_${crypto.randomBytes(6).toString('hex')}`;
      }

      if (!verified) {
        return res.status(400).json({ error: 'Payment signature verification failed.' });
      }

      const nowIso = new Date().toISOString();
      const orderNumber = orderPayload.orderNumber || `NR-${Date.now().toString().slice(-6)}`;
      const newOrder: Order = {
        ...orderPayload,
        id: orderPayload.id || `ord_${crypto.randomBytes(6).toString('hex')}`,
        orderNumber,
        paymentStatus: 'paid',
        orderStatus: 'Payment Confirmed',
        razorpayOrderId: String(razorpay_order_id),
        razorpayPaymentId: String(finalPaymentId),
        createdAt: orderPayload.createdAt || nowIso,
        updatedAt: nowIso,
        timeline: [
          {
            status: 'Order Placed',
            timestamp: nowIso,
            note: 'Order received by NatureRoots marketplace.',
          },
          {
            status: 'Payment Confirmed',
            timestamp: nowIso,
            note: `Payment verified (${String(finalPaymentId)}).`,
          },
        ],
      };

      serverOrders = [newOrder, ...serverOrders.filter((o) => o.orderNumber !== newOrder.orderNumber)];
      saveOrdersStore(serverOrders);

      return res.json({ verified: true, order: newOrder });
    } catch (err) {
      console.error('Verify payment error:', err);
      return res.status(500).json({ error: 'Payment verification failed.' });
    }
  });

  // Cash on Delivery order creation
  app.post('/api/orders/cod', (req, res) => {
    try {
      const { orderPayload } = req.body || {};
      if (!orderPayload || !Array.isArray(orderPayload.items) || orderPayload.items.length === 0) {
        return res.status(400).json({ error: 'Order items are required.' });
      }
      const pincode = orderPayload.shippingAddress?.pincode || '';
      const est = evaluatePincodeShipping(
        pincode,
        Number(orderPayload.subtotal) - Number(orderPayload.discount || 0),
        DEFAULT_SHIPPING_CONFIG,
        'cod'
      );
      if (!est.valid || !est.serviceable) {
        return res.status(400).json({ error: est.message });
      }
      if (!est.codAvailable) {
        return res.status(400).json({ error: 'Cash on Delivery is not available for this PIN code or order value.' });
      }

      const nowIso = new Date().toISOString();
      const orderNumber = orderPayload.orderNumber || `NR-${Date.now().toString().slice(-6)}`;
      const newOrder: Order = {
        ...orderPayload,
        id: orderPayload.id || `ord_${crypto.randomBytes(6).toString('hex')}`,
        orderNumber,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        orderStatus: 'Order Placed',
        createdAt: orderPayload.createdAt || nowIso,
        updatedAt: nowIso,
        timeline: [
          {
            status: 'Order Placed',
            timestamp: nowIso,
            note: 'Cash on Delivery order placed and queued for farmer dispatch.',
          },
        ],
      };

      serverOrders = [newOrder, ...serverOrders.filter((o) => o.orderNumber !== newOrder.orderNumber)];
      saveOrdersStore(serverOrders);

      return res.json({ order: newOrder });
    } catch (err) {
      console.error('COD order error:', err);
      return res.status(500).json({ error: 'Could not place COD order.' });
    }
  });

  // Sync order record created via authenticated Firestore checkout so tracking by orderNumber works cleanly
  app.post('/api/orders/sync', (req, res) => {
    const { order } = req.body || {};
    if (!order || !order.orderNumber) {
      return res.status(400).json({ error: 'Invalid order payload.' });
    }
    serverOrders = [order, ...serverOrders.filter((o) => o.orderNumber !== order.orderNumber)];
    saveOrdersStore(serverOrders);
    return res.json({ ok: true });
  });

  // Track order by unique order number (returns real recorded status only)
  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const target = req.params.orderNumber.trim().toUpperCase();
    const found = serverOrders.find((o) => o.orderNumber.toUpperCase() === target);
    if (!found) {
      return res.status(404).json({ error: `No order found with number ${target}.` });
    }
    // Mask street-level PII when accessed via public order lookup
    const safeOrder: Order = {
      ...found,
      customerPhone: found.customerPhone ? `••••••${found.customerPhone.slice(-4)}` : '',
      customerEmail: found.customerEmail
        ? found.customerEmail.replace(/(^.).*(@.*$)/, '$1***$2')
        : '',
      shippingAddress: {
        ...found.shippingAddress,
        phone: found.shippingAddress.phone ? `••••••${found.shippingAddress.phone.slice(-4)}` : '',
        email: found.shippingAddress.email
          ? found.shippingAddress.email.replace(/(^.).*(@.*$)/, '$1***$2')
          : '',
      },
    };
    return res.json({ order: safeOrder });
  });

  // Cancel eligible order in server store
  app.post('/api/orders/:orderNumber/cancel', (req, res) => {
    const target = req.params.orderNumber.trim().toUpperCase();
    const idx = serverOrders.findIndex((o) => o.orderNumber.toUpperCase() === target);
    if (idx === -1) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = serverOrders[idx];
    if (!canCancelOrder(order.orderStatus)) {
      return res.status(400).json({
        error: `Order cannot be cancelled once status is "${order.orderStatus}".`,
      });
    }
    const nowIso = new Date().toISOString();
    const updated: Order = {
      ...order,
      orderStatus: 'Cancelled',
      updatedAt: nowIso,
      timeline: [
        ...(order.timeline || []),
        {
          status: 'Cancelled',
          timestamp: nowIso,
          note: 'Cancelled by customer.',
        },
      ],
    };
    serverOrders[idx] = updated;
    saveOrdersStore(serverOrders);
    return res.json({ order: updated });
  });

  // Admin status update sync for server store
  app.patch('/api/orders/:orderNumber/status', (req, res) => {
    const target = req.params.orderNumber.trim().toUpperCase();
    const { orderStatus, paymentStatus, courierName, trackingNumber, trackingUrl, estimatedDelivery, note } =
      req.body || {};
    const idx = serverOrders.findIndex((o) => o.orderNumber.toUpperCase() === target);
    if (idx === -1) {
      return res.status(404).json({ error: 'Order not found in server store.' });
    }
    const order = serverOrders[idx];
    const nowIso = new Date().toISOString();
    const nextStatus: OrderStatus = orderStatus || order.orderStatus;
    const timeline = [...(order.timeline || [])];
    if (orderStatus && orderStatus !== order.orderStatus) {
      timeline.push({
        status: orderStatus,
        timestamp: nowIso,
        note: note || `Order status updated to ${orderStatus}.`,
      });
    }
    const updated: Order = {
      ...order,
      orderStatus: nextStatus,
      paymentStatus: paymentStatus || order.paymentStatus,
      courierName: courierName ?? order.courierName,
      trackingNumber: trackingNumber ?? order.trackingNumber,
      trackingUrl: trackingUrl ?? order.trackingUrl,
      estimatedDelivery: estimatedDelivery ?? order.estimatedDelivery,
      timeline,
      updatedAt: nowIso,
    };
    serverOrders[idx] = updated;
    saveOrdersStore(serverOrders);
    return res.json({ order: updated });
  });

  // SEO: Dynamic Sitemap & Robots.txt
  app.get('/robots.txt', (req, res) => {
    const base = getAppUrl(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /admin\nDisallow: /farmer\nDisallow: /checkout\nSitemap: ${base}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = getAppUrl(req);
    const staticRoutes = [
      '/',
      '/shop',
      '/farmers',
      '/farming-practices',
      '/about',
      '/contact',
      '/track-order',
    ];
    const urls = staticRoutes
      .map(
        (route) =>
          `  <url>\n    <loc>${base}${route}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${route === '/' ? '1.0' : '0.8'}</priority>\n  </url>`
      )
      .join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NatureRoots server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
