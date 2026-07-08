import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import prisma from '../utils/db.js';

const router = express.Router();

// All video routes require auth
router.use(authenticateToken);

// ── Helpers ────────────────────────────────────────────────────────────────
const CREDIT_COST = { TEXT_TO_VIDEO: 10, IMAGE_TO_VIDEO: 15 };

const mockGenerate = async (jobId) => {
  // Simulate async generation (replace with real Replicate call in prod)
  await new Promise((r) => setTimeout(r, 1500));
  return `https://example.com/mock-video/${jobId}.mp4`;
};

// ── POST /api/videos/generate ─────────────────────────────────────────────
router.post('/generate', async (req, res) => {
  const { prompt, type = 'TEXT_TO_VIDEO', imageInput, ratio = '16:9', duration = 5 } = req.body;

  if (!prompt) return res.status(400).json({ error: 'prompt is required' });

  const validTypes = ['TEXT_TO_VIDEO', 'IMAGE_TO_VIDEO'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: `type must be one of: ${validTypes.join(', ')}` });
  }
  if (type === 'IMAGE_TO_VIDEO' && !imageInput) {
    return res.status(400).json({ error: 'imageInput is required for IMAGE_TO_VIDEO' });
  }

  const cost = CREDIT_COST[type] ?? 10;
  if (req.user.credits < cost) {
    return res.status(402).json({ error: 'Insufficient credits', required: cost, available: req.user.credits });
  }

  try {
    // Deduct credits and create job atomically
    const [_, job] = await prisma.$transaction([
      prisma.user.update({
        where: { id: req.user.id },
        data: { credits: { decrement: cost } },
      }),
      prisma.videoJob.create({
        data: { prompt, type, imageInput, ratio, duration, status: 'PROCESSING', userId: req.user.id },
      }),
    ]);

    // Fire-and-forget generation (in mock mode or real)
    const mode = process.env.API_MODE;
    if (mode === 'MOCK') {
      mockGenerate(job.id).then(async (videoUrl) => {
        await prisma.videoJob.update({ where: { id: job.id }, data: { status: 'COMPLETED', videoUrl } });
      }).catch(async () => {
        await prisma.videoJob.update({ where: { id: job.id }, data: { status: 'FAILED', error: 'Mock generation failed' } });
      });
    } else {
      // Production: call Replicate (stubbed — add your real logic here)
      res.locals.job = job;
    }

    res.status(201).json({ job, creditsUsed: cost });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to start video generation' });
  }
});

// ── GET /api/videos ────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  const page  = Math.max(1, parseInt(req.query.page)  || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip  = (page - 1) * limit;

  try {
    const [jobs, total] = await Promise.all([
      prisma.videoJob.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.videoJob.count({ where: { userId: req.user.id } }),
    ]);

    res.json({ jobs, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// ── GET /api/videos/:id ────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const job = await prisma.videoJob.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// ── DELETE /api/videos/:id ─────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const job = await prisma.videoJob.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    await prisma.videoJob.delete({ where: { id: job.id } });
    res.json({ message: 'Job deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

export default router;
