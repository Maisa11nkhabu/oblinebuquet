require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, param, validationResult } = require('express-validator');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/onlinebuquet';
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';
const PAYMENT_PROVIDER = process.env.PAYMENT_PROVIDER || 'DemoGateway';
const PAYMENT_REDIRECT_URL =
  process.env.PAYMENT_REDIRECT_URL || 'https://example.com/secure-checkout';
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || 'owner@onlinebouquet.local';
const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 120);

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: CORS_ORIGIN.split(',').map((item) => item.trim()),
    methods: ['GET', 'POST', 'PATCH'],
    credentials: false,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(
  rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
  })
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    savedAddresses: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

const reviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, maxlength: 30 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    deliveryDate: { type: String, trim: true, maxlength: 20 },
    deliverySlot: { type: String, trim: true, maxlength: 30 },
    paymentMethod: { type: String, enum: ['card', 'eft', 'cod', 'gateway'], default: 'card' },
    promoCode: { type: String, trim: true, maxlength: 20 },
    giftCardCode: { type: String, trim: true, maxlength: 20 },
    subtotal: { type: Number, default: 0, min: 0 },
    deliveryFee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Placed', 'Preparing', 'Out for delivery', 'Delivered'],
      default: 'Placed',
    },
    items: [
      {
        id: String,
        name: String,
        image: String,
        qty: { type: Number, default: 1, min: 1 },
        price: { type: Number, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Email', 'WhatsApp'], required: true },
    recipient: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ['Queued', 'Sent'], default: 'Queued' },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
const Review = mongoose.model('Review', reviewSchema);
const Order = mongoose.model('Order', orderSchema);
const Notification = mongoose.model('Notification', notificationSchema);

function normalizePrice(price) {
  if (typeof price === 'number') return price;
  if (!price) return 0;
  const match = String(price).match(/(\d+(\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

function sanitize(value) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .trim();
}

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Unauthorized.' });
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (_error) {
    return res.status(401).json({ error: 'Invalid token.' });
  }
}

function adminOnly(req, res, next) {
  if (req.auth?.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  return next();
}

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({ error: result.array()[0].msg });
  }
  return next();
}

async function queueNotifications({ email, phone, message }) {
  const list = [];
  if (email) list.push({ type: 'Email', recipient: email, message, status: 'Queued' });
  if (phone) list.push({ type: 'WhatsApp', recipient: phone, message, status: 'Queued' });
  if (list.length > 0) await Notification.insertMany(list);
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post(
  '/api/auth/register',
  [
    body('name').isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  async (req, res) => {
    const name = sanitize(req.body.name);
    const email = sanitize(req.body.email).toLowerCase();
    const password = String(req.body.password || '');
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already in use.' });

    const passwordHash = await bcrypt.hash(password, 12);
    const role = email === 'admin@onlinebouquet.com' ? 'admin' : 'customer';
    const user = await User.create({ name, email, passwordHash, role });
    const token = signToken(user);
    return res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, savedAddresses: [] },
    });
  }
);

app.post(
  '/api/auth/login',
  [
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 1 }).withMessage('Password is required.'),
  ],
  validate,
  async (req, res) => {
    const email = sanitize(req.body.email).toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });
    const token = signToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        savedAddresses: user.savedAddresses || [],
      },
    });
  }
);

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const user = await User.findById(req.auth.sub).lean();
  if (!user) return res.status(404).json({ error: 'User not found.' });
  return res.json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    savedAddresses: user.savedAddresses || [],
  });
});

app.get('/api/reviews', async (_req, res) => {
  const reviews = await Review.find().sort({ createdAt: -1 }).limit(100);
  res.json(reviews);
});

app.post(
  '/api/reviews',
  [
    body('name').isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment')
      .isLength({ min: 3, max: 1000 })
      .withMessage('Comment must be between 3 and 1000 characters.'),
  ],
  validate,
  async (req, res) => {
    const review = await Review.create({
      name: sanitize(req.body.name),
      rating: Number(req.body.rating),
      comment: sanitize(req.body.comment),
    });
    await queueNotifications({
      email: NOTIFY_EMAIL,
      message: `New review from ${review.name}`,
    });
    res.status(201).json(review);
  }
);

app.post(
  '/api/orders',
  [
    body('customerName')
      .isLength({ min: 2, max: 80 })
      .withMessage('Customer name must be 2-80 characters.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('address').isLength({ min: 5, max: 300 }).withMessage('Address is required.'),
    body('paymentMethod')
      .optional()
      .isIn(['card', 'eft', 'cod', 'gateway'])
      .withMessage('Invalid payment method.'),
    body('items').isArray({ min: 1 }).withMessage('At least one item is required.'),
  ],
  validate,
  async (req, res) => {
    const {
      customerName,
      email,
      phone,
      address,
      deliveryDate,
      deliverySlot,
      paymentMethod,
      promoCode,
      giftCardCode,
      subtotal,
      deliveryFee,
      total,
      items,
    } = req.body || {};

    const normalizedItems = items.map((item) => ({
      id: sanitize(item.id),
      name: sanitize(item.name),
      image: sanitize(item.image),
      qty: Math.max(1, Number(item.qty || 1)),
      price: Math.max(0, normalizePrice(item.price)),
    }));

    const computedTotal = normalizedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orderTotal = typeof total === 'number' ? Math.max(0, total) : computedTotal;

    const order = await Order.create({
      customerName: sanitize(customerName),
      email: sanitize(email).toLowerCase(),
      phone: sanitize(phone),
      address: sanitize(address),
      deliveryDate: sanitize(deliveryDate),
      deliverySlot: sanitize(deliverySlot),
      paymentMethod: sanitize(paymentMethod) || 'card',
      promoCode: sanitize(promoCode),
      giftCardCode: sanitize(giftCardCode),
      subtotal: Number(subtotal || 0),
      deliveryFee: Number(deliveryFee || 0),
      total: Number(orderTotal || 0),
      items: normalizedItems,
    });

    const user = await User.findOne({ email: order.email });
    if (user && order.address) {
      const addresses = [order.address, ...(user.savedAddresses || []).filter((a) => a !== order.address)];
      user.savedAddresses = addresses.slice(0, 5);
      await user.save();
    }

    await queueNotifications({
      email: order.email,
      phone: order.phone,
      message: `Order ${order._id} placed successfully.`,
    });

    return res.status(201).json({
      id: order._id,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
    });
  }
);

app.get('/api/orders/:id', [param('id').isLength({ min: 3 }).withMessage('Invalid order ID.')], validate, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json(order);
  } catch (_error) {
    return res.status(400).json({ error: 'Invalid order ID.' });
  }
});

app.post(
  '/api/payments/initiate',
  [body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0.'), body('email').isEmail().withMessage('Valid email is required.')],
  validate,
  async (req, res) => {
    const { amount, email, customerName } = req.body || {};
    return res.json({
      provider: PAYMENT_PROVIDER,
      amount: Number(amount),
      customerName: sanitize(customerName),
      email: sanitize(email),
      redirectUrl: PAYMENT_REDIRECT_URL,
      status: 'ready',
    });
  }
);

app.get('/api/notifications', authMiddleware, adminOnly, async (_req, res) => {
  const notifications = await Notification.find().sort({ createdAt: -1 }).limit(100);
  res.json(notifications);
});

app.get('/api/admin/orders', authMiddleware, adminOnly, async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(200);
  res.json(orders);
});

app.patch(
  '/api/admin/orders/:id/status',
  authMiddleware,
  adminOnly,
  [
    param('id').isLength({ min: 3 }).withMessage('Invalid order ID.'),
    body('status')
      .isIn(['Placed', 'Preparing', 'Out for delivery', 'Delivered'])
      .withMessage('Invalid status.'),
  ],
  validate,
  async (req, res) => {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json(order);
  }
);

app.get('/api/analytics/summary', authMiddleware, adminOnly, async (_req, res) => {
  const [ordersCount, reviewsCount, notificationsCount] = await Promise.all([
    Order.countDocuments(),
    Review.countDocuments(),
    Notification.countDocuments(),
  ]);
  res.json({ ordersCount, reviewsCount, notificationsCount });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error.' });
});

async function start() {
  await mongoose.connect(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
    console.log(`Mongo connected to ${MONGODB_URI}`);
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
