import express from 'express';
import Stripe from 'stripe';
import prisma from '../utils/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const STRIPE_SECRET = process.env.STRIPE_SECRET_KEY;
const stripe = STRIPE_SECRET ? new Stripe(STRIPE_SECRET) : null;

// Plans pricing and credit payout mapping
const PLANS = {
  basic: { name: 'Starter Pack', price: 9.99, credits: 100 },
  pro: { name: 'Creator Pro', price: 19.99, credits: 250 },
  mega: { name: 'Studio Bundle', price: 49.99, credits: 700 }
};

// Initiate Stripe Checkout session
router.post('/checkout-session', authenticateToken, async (req, res) => {
  const { planId } = req.body;
  const userId = req.user.id;
  const plan = PLANS[planId];

  if (!plan) {
    return res.status(400).json({ error: 'Invalid plan selected' });
  }

  try {
    // If Stripe is not configured, send warning
    if (!stripe) {
      return res.status(501).json({ 
        error: 'Stripe is not configured. Please use the Mock Purchase option on the front-end.' 
      });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: plan.name,
              description: `AI Video Generator - Purchase ${plan.credits} Credits`
            },
            unit_amount: Math.round(plan.price * 100) // cents
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      success_url: `${frontendUrl}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/pricing?payment=cancel`,
      client_reference_id: String(userId),
      metadata: {
        planId,
        credits: String(plan.credits)
      }
    });

    // Create a pending transaction
    await prisma.transaction.create({
      data: {
        id: session.id,
        amount: plan.price,
        credits: plan.credits,
        status: 'PENDING',
        stripeSessionId: session.id,
        userId
      }
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe session creation error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Stripe Webhook handler
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const signature = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret || !signature) {
    return res.status(400).json({ error: 'Webhooks unconfigured or signature missing' });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = parseInt(session.client_reference_id);
    const creditsToGrant = parseInt(session.metadata.credits);

    try {
      await prisma.$transaction([
        // Update user credits
        prisma.user.update({
          where: { id: userId },
          data: { credits: { increment: creditsToGrant } }
        }),
        // Update transaction status
        prisma.transaction.update({
          where: { stripeSessionId: session.id },
          data: { status: 'COMPLETED' }
        })
      ]);
      console.log(`Payment webhook successfully granted ${creditsToGrant} credits to user ID ${userId}`);
    } catch (transactionErr) {
      console.error('Database transaction error processing Stripe webhook:', transactionErr);
      return res.status(500).send('Database write failed');
    }
  }

  res.json({ received: true });
});

// Mock credit top-up endpoint for instant evaluation without setting up Stripe keys
router.post('/mock-purchase', authenticateToken, async (req, res) => {
  const { planId } = req.body;
  const userId = req.user.id;
  const plan = PLANS[planId];

  if (!plan) {
    return res.status(400).json({ error: 'Invalid plan selected' });
  }

  try {
    const transactionId = 'mock-txn-' + Math.random().toString(36).substring(2, 15);

    // Apply credits and record transaction directly
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { credits: { increment: plan.credits } }
      }),
      prisma.transaction.create({
        data: {
          id: transactionId,
          amount: plan.price,
          credits: plan.credits,
          status: 'COMPLETED',
          stripeSessionId: transactionId,
          userId
        }
      })
    ]);

    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { credits: true }
    });

    res.json({
      message: `Mock transaction successful! Added ${plan.credits} credits.`,
      credits: updatedUser.credits
    });
  } catch (error) {
    console.error('Mock purchase failed:', error);
    res.status(500).json({ error: 'Mock transaction execution failed' });
  }
});

export default router;
