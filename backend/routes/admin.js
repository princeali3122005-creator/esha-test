import express from 'express';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import prisma from '../utils/db.js';

const router = express.Router();

router.use(authenticateToken, requireAdmin);

// ── GET /api/admin/users ───────────────────────────────────────────────────
router.get('/users', async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page)  || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 20);
  const skip  = (page - 1) * limit;

  try {
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: { id: true, email: true, name: true, credits: true, role: true, createdAt: true },
      }),
      prisma.user.count(),
    ]);
    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// ── PATCH /api/admin/users/:id/credits ────────────────────────────────────
router.patch('/users/:id/credits', async (req, res) => {
  const { credits } = req.body;
  if (credits === undefined || isNaN(Number(credits))) {
    return res.status(400).json({ error: 'credits (number) is required' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { credits: parseInt(credits) },
      select: { id: true, email: true, credits: true },
    });
    res.json({ user });
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

// ── PATCH /api/admin/users/:id/role ───────────────────────────────────────
router.patch('/users/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['USER', 'ADMIN'].includes(role)) {
    return res.status(400).json({ error: 'role must be USER or ADMIN' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { role },
      select: { id: true, email: true, role: true },
    });
    res.json({ user });
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

// ── DELETE /api/admin/users/:id ────────────────────────────────────────────
router.delete('/users/:id', async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ message: 'User deleted' });
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

// ── GET /api/admin/stats ───────────────────────────────────────────────────
router.get('/stats', async (_req, res) => {
  try {
    const [users, jobs, revenue] = await Promise.all([
      prisma.user.count(),
      prisma.videoJob.groupBy({ by: ['status'], _count: { id: true } }),
      prisma.transaction.aggregate({ where: { status: 'COMPLETED' }, _sum: { amount: true } }),
    ]);

    const jobStats = Object.fromEntries(jobs.map((j) => [j.status, j._count.id]));
    res.json({ users, jobs: jobStats, revenue: revenue._sum.amount ?? 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export default router;
