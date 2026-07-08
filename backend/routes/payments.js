import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import prisma from '../utils/db.js';

const router = express.Router();

// Credit packages available for purchase
const PACKAGES = [
  { id: 'starter',  credits: 100,  price: 4.99,  label: 'Starter' },
  { id: 'pro',      credits: 300,  price: 12.99, label: 'Pro' },
  { id: 'premium',  credits: 1000, price: 39.99, label: 'Premium' },
];

// ── GET /api/payments/packages ─────────────────────────────────────────────
router.get('/packages', (_req, res) => res.json({ packages: PACKAGES }));

// ── POST /api/payments/checkout ───────────────────────────────────────────
// In mock mode: immediately grants credits without Stripe.
// In production: create a Stripe Checkout session and return the URL.
router.post('/checkout', authenticateToken, async (req, res) => {
  const { packageId } = req.body;
  const pkg = PACKAGES.find((p) => p.id === packageId);
  if (!pkg) return res.status(400).json({ error: 'Invalid package' });

  const isMock = process.env.API_MODE === 'MOCK';

  try {
    if (isMock) {
      // Mock: award credits right away
      const [tx, user] = await prisma.$transaction([
        prisma.transaction.create({
          data: {
            amount: pkg.price,
            credits: pkg.credits,
            status: 'COMPLETED',
            userId: req.user.id,
          },
        }),
        prisma.user.update({
          where: { id: req.user.id },
          data: { credits: { increment: pkg.credits } },
          select: { id: true, credits: true },
        }),
      ]);
      return res.json({ success: true, transaction: tx, newCredits: user.credits });
    }

    // Production Stripe path (stubbed)
    const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(pkg.price * 100),
          product_data: { name: `${pkg.label} – ${pkg.credits} Credits` },
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/dashboard?payment=success`,
      cancel_url:  `${process.env.FRONTEND_URL}/pricing?payment=cancelled`,
      metadata: { userId: String(req.user.id), packageId: pkg.id, credits: String(pkg.credits) },
    });

    await prisma.transaction.create({
      data: {
        amount: pkg.price,
        credits: pkg.credits,
        status: 'PENDING',
        stripeSessionId: session.id,
        userId: req.user.id,
      },
    });

    res.json({ checkoutUrl: session.url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Checkout failed' });
  }
});

// ── POST /api/payments/webhook ─────────────────────────────────────────────
// Stripe webhook — fulfils credits after payment confirmation
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) return res.status(500).json({ error: 'Webhook secret not configured' });

  let event;
  try {
    const stripe = (await import('stripe')).default(process.env.STRIPE_SECRET_KEY);
    event = stripe.webhooks.constructEvent(req.body, sig, secret);
  } catch {
    return res.status(400).json({ error: 'Invalid webhook signature' });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const { userId, credits } = session.metadata;

    try {
      await prisma.$transaction([
        prisma.transaction.updateMany({
          where: { stripeSessionId: session.id },
          data: { status: 'COMPLETED' },
        }),
        prisma.user.update({
          where: { id: parseInt(userId) },
          data: { credits: { increment: parseInt(credits) } },
        }),
      ]);
    } catch (err) {
      console.error('Webhook fulfilment error:', err);
    }
  }

  res.json({ received: true });
});

// ── GET /api/payments/history ──────────────────────────────────────────────
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ transactions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

export default router;
