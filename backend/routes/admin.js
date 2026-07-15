import express from 'express';
import prisma from '../utils/db.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get Admin platform analytics
router.get('/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalJobs = await prisma.videoJob.count();
    const completedJobs = await prisma.videoJob.count({ where: { status: 'COMPLETED' } });
    const failedJobs = await prisma.videoJob.count({ where: { status: 'FAILED' } });
    const processingJobs = await prisma.videoJob.count({ where: { status: 'PROCESSING' } });
    const pendingJobs = await prisma.videoJob.count({ where: { status: 'PENDING' } });
    
    const transactions = await prisma.transaction.findMany({
      where: { status: 'COMPLETED' }
    });
    
    const totalRevenue = transactions.reduce((sum, tx) => sum + tx.amount, 0);
    const totalCreditsGranted = transactions.reduce((sum, tx) => sum + tx.credits, 0);
    
    const recentJobs = await prisma.videoJob.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true }
        }
      }
    });

    res.json({
      stats: {
        totalUsers,
        totalJobs,
        completedJobs,
        failedJobs,
        processingJobs,
        pendingJobs,
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        totalCreditsGranted
      },
      recentJobs
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to retrieve admin stats' });
  }
});

// Fetch all users for management
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        credits: true,
        role: true,
        createdAt: true,
        _count: {
          select: { jobs: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ users });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Failed to retrieve user list' });
  }
});

// Adjust user credit balance
router.post('/users/:id/credits', authenticateToken, requireAdmin, async (req, res) => {
  const { credits } = req.body;
  const userId = parseInt(req.params.id);

  if (credits === undefined || isNaN(parseInt(credits))) {
    return res.status(400).json({ error: 'Valid credit value is required' });
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { credits: parseInt(credits) },
      select: { id: true, email: true, name: true, credits: true }
    });

    res.json({
      message: `User credits adjusted successfully`,
      user: updatedUser
    });
  } catch (error) {
    console.error('Credit adjustment error:', error);
    res.status(500).json({ error: 'Failed to adjust user credits' });
  }
});

// Fetch settings
router.get('/settings', authenticateToken, requireAdmin, async (req, res) => {
  res.json({
    settings: {
      apiMode: process.env.API_MODE || 'MOCK',
      replicateConfigured: !!process.env.REPLICATE_API_TOKEN,
      stripeConfigured: !!process.env.STRIPE_SECRET_KEY
    }
  });
});

// Toggle dynamic API mode (MOCK <--> REAL) at runtime
router.post('/settings/toggle-mode', authenticateToken, requireAdmin, async (req, res) => {
  const { mode } = req.body;

  if (mode !== 'MOCK' && mode !== 'REAL') {
    return res.status(400).json({ error: 'Invalid API Mode' });
  }

  process.env.API_MODE = mode;

  res.json({
    message: `API mode updated successfully to ${mode}`,
    settings: {
      apiMode: process.env.API_MODE,
      replicateConfigured: !!process.env.REPLICATE_API_TOKEN,
      stripeConfigured: !!process.env.STRIPE_SECRET_KEY
    }
  });
});

export default router;
