import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Replicate from 'replicate';
import prisma from '../utils/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Multer storage config for image uploads (Image-to-Video)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (.jpg, .jpeg, .png, .webp) are allowed'));
  }
});

// A pool of high-quality stock AI-looking loops to return in Mock Mode
const MOCK_VIDEOS = [
  {
    keywords: ['cyberpunk', 'neon', 'city', 'future', 'sci-fi', 'train', 'subway'],
    url: 'https://assets.mixkit.co/videos/preview/mixkit-futuristic-subway-station-with-neon-lights-43950-large.mp4'
  },
  {
    keywords: ['space', 'galaxy', 'planet', 'star', 'astronaut', 'flying', 'ufo'],
    url: 'https://assets.mixkit.co/videos/preview/mixkit-animation-of-a-futuristic-city-with-flying-vehicles-44024-large.mp4'
  },
  {
    keywords: ['forest', 'nature', 'tree', 'fog', 'mountain', 'water', 'river'],
    url: 'https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-a-foggy-forest-with-geometric-shapes-44031-large.mp4'
  },
  {
    keywords: ['abstract', 'gold', 'fluid', 'liquid', 'colors', 'art', 'particles'],
    url: 'https://assets.mixkit.co/videos/preview/mixkit-abstract-render-of-liquid-gold-flowing-44018-large.mp4'
  },
  {
    keywords: ['character', 'cartoon', 'anime', 'walk', 'person', '3d', 'render'],
    url: 'https://assets.mixkit.co/videos/preview/mixkit-cartoon-character-walking-in-a-futuristic-city-44026-large.mp4'
  }
];

const DEFAULT_MOCK_VIDEO = 'https://assets.mixkit.co/videos/preview/mixkit-abstract-render-of-liquid-gold-flowing-44018-large.mp4';

const MOCK_IMAGES = [
  {
    keywords: ['cyberpunk', 'neon', 'city', 'future', 'sci-fi'],
    url: 'https://images.unsplash.com/photo-1515630278258-407f66498911?w=800&q=80'
  },
  {
    keywords: ['space', 'galaxy', 'planet', 'star', 'astronaut'],
    url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=800&q=80'
  },
  {
    keywords: ['nature', 'forest', 'tree', 'mountain', 'water'],
    url: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=800&q=80'
  }
];

const DEFAULT_MOCK_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80';

function getMockImageByPrompt(prompt) {
  const cleanPrompt = prompt.toLowerCase();
  for (const item of MOCK_IMAGES) {
    if (item.keywords.some(keyword => cleanPrompt.includes(keyword))) {
      return item.url;
    }
  }
  return DEFAULT_MOCK_IMAGE;
}

function getMockVideoByPrompt(prompt) {
  const cleanPrompt = prompt.toLowerCase();
  for (const item of MOCK_VIDEOS) {
    if (item.keywords.some(keyword => cleanPrompt.includes(keyword))) {
      return item.url;
    }
  }
  return DEFAULT_MOCK_VIDEO;
}

// Generate Video (Prompt-to-Video and Image-to-Video)
router.post('/generate', authenticateToken, upload.single('image'), async (req, res) => {
  const { prompt, ratio, duration, type } = req.body;
  const userId = req.user.id;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Cost: 10 credits per generation
  const creditCost = 10;
  
  try {
    // Check credits
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user.credits < creditCost) {
      return res.status(400).json({ error: 'Insufficient credits. Please top up.' });
    }

    // Deduct credits
    await prisma.user.update({
      where: { id: userId },
      data: { credits: user.credits - creditCost }
    });

    const imageInputPath = req.file ? `/uploads/${req.file.filename}` : null;

    // Create a new pending job
    const job = await prisma.videoJob.create({
      data: {
        prompt,
        type: type || (imageInputPath ? 'IMAGE_TO_VIDEO' : 'TEXT_TO_VIDEO'),
        imageInput: imageInputPath,
        status: 'PENDING',
        ratio: ratio || '16:9',
        duration: type === 'TEXT_TO_IMAGE' ? 0 : (parseInt(duration) || 5),
        userId
      }
    });

    // Run the video generation process asynchronously
    triggerVideoGeneration(job.id);

    res.status(202).json({
      message: 'Video generation task scheduled',
      jobId: job.id,
      creditsRemaining: user.credits - creditCost
    });
  } catch (error) {
    console.error('Generation initiation error:', error);
    res.status(500).json({ error: 'Internal server error starting generation' });
  }
});

// Fetch user video generation history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const jobs = await prisma.videoJob.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ jobs });
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Fetch single job status/details (Authenticated)
router.get('/job/:id', authenticateToken, async (req, res) => {
  try {
    const job = await prisma.videoJob.findUnique({
      where: { id: req.params.id }
    });

    if (!job) {
      return res.status(404).json({ error: 'Video task not found' });
    }

    if (job.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ job });
  } catch (error) {
    console.error('Job details fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch video details' });
  }
});

// Fetch public share details
router.get('/share/:id', async (req, res) => {
  try {
    const job = await prisma.videoJob.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        prompt: true,
        type: true,
        videoUrl: true,
        status: true,
        ratio: true,
        duration: true,
        createdAt: true,
        user: {
          select: {
            name: true
          }
        }
      }
    });

    if (!job || job.status !== 'COMPLETED') {
      return res.status(404).json({ error: 'Video not found or not finished generating' });
    }

    res.json({ job });
  } catch (error) {
    console.error('Share fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch shared video' });
  }
});

// Video generation engine runner
async function triggerVideoGeneration(jobId) {
  try {
    // Set status to processing
    await prisma.videoJob.update({
      where: { id: jobId },
      data: { status: 'PROCESSING' }
    });

    // Check system API Mode (Dynamic configuration from global state / Env)
    const modeEnv = process.env.API_MODE || 'MOCK';
    
    // In Express, we can have custom settings saved to variables, let's fall back to DB or env variables.
    // We'll read the latest env settings. 
    if (modeEnv === 'MOCK') {
      // Simulate rendering delay
      setTimeout(async () => {
        try {
          const currentJob = await prisma.videoJob.findUnique({ where: { id: jobId } });
          if (!currentJob) return;

          const matchedUrl = currentJob.type === 'TEXT_TO_IMAGE' 
            ? getMockImageByPrompt(currentJob.prompt)
            : getMockVideoByPrompt(currentJob.prompt);

          await prisma.videoJob.update({
            where: { id: jobId },
            data: {
              status: 'COMPLETED',
              videoUrl: matchedUrl
            }
          });
        } catch (err) {
          console.error('Async mock update failed:', err);
        }
      }, 6000); // 6 seconds simulation
      
    } else {
      // REAL API MODE using Replicate
      const replicateToken = process.env.REPLICATE_API_TOKEN;
      if (!replicateToken) {
        throw new Error('Replicate API Token is not configured on the backend.');
      }

      const replicate = new Replicate({
        auth: replicateToken,
      });

      const currentJob = await prisma.videoJob.findUnique({ where: { id: jobId } });
      
      let prediction;
      if (currentJob.type === 'TEXT_TO_IMAGE') {
        // Text-to-Image: Pollinations.ai (Free, immediate generation via URL)
        const width = currentJob.ratio === '9:16' ? 576 : (currentJob.ratio === '1:1' ? 1024 : 1024);
        const height = currentJob.ratio === '9:16' ? 1024 : (currentJob.ratio === '1:1' ? 1024 : 576);
        const seed = Math.floor(Math.random() * 1000000);
        
        // nologo=true removes the watermark if possible, or keeps it clean
        const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(currentJob.prompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true`;
        
        await prisma.videoJob.update({
          where: { id: jobId },
          data: {
            status: 'COMPLETED',
            videoUrl: pollinationsUrl
          }
        });
        
        return; // Job is completed instantly, no need to poll
      } else if (currentJob.type === 'IMAGE_TO_VIDEO' && currentJob.imageInput) {
        // Image-to-Video: Stable Video Diffusion or similar SVD model on Replicate
        // Model: stability-ai/stable-video-diffusion:3f0457648318a50981b43e5c3c17fd4aa419f209679a0ec3db0826e9166f49f2
        const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
        const inputImageUrl = currentJob.imageInput.startsWith('http') 
          ? currentJob.imageInput 
          : `${backendUrl}${currentJob.imageInput}`;

        prediction = await replicate.deployments.predictions.create({
          // Run stability-ai/stable-video-diffusion model
          version: "3f0457648318a50981b43e5c3c17fd4aa419f209679a0ec3db0826e9166f49f2",
          input: {
            input_image: inputImageUrl,
            video_length: currentJob.duration === 14 ? "14_frames_with_svd_xt" : "25_frames_with_svd_xt",
            frames_per_second: 6
          }
        });
      } else {
        // Text-to-Video: hunyuan-video or cogvideox on Replicate
        // Model: lucataco/hunyuan-video:85526aa4a057073eecb5e3d74f200c9e657c7a1068019b8893d56aebaa2221b6
        prediction = await replicate.predictions.create({
          version: "85526aa4a057073eecb5e3d74f200c9e657c7a1068019b8893d56aebaa2221b6",
          input: {
            prompt: currentJob.prompt,
            aspect_ratio: currentJob.ratio || "16:9",
            num_frames: currentJob.duration === 5 ? 85 : 120, // matches ~5s to ~7s
            infer_steps: 30
          }
        });
      }

      // Start polling for prediction result
      let polledPrediction = prediction;
      let attempts = 0;
      const maxAttempts = 60; // Poll for max 5 minutes (5s intervals)
      
      const interval = setInterval(async () => {
        try {
          attempts++;
          polledPrediction = await replicate.predictions.get(polledPrediction.id);

          if (polledPrediction.status === 'succeeded') {
            clearInterval(interval);
            
            // Replicate output could be an array of strings or a single string
            let outputUrl = Array.isArray(polledPrediction.output) 
              ? polledPrediction.output[0] 
              : polledPrediction.output;

            await prisma.videoJob.update({
              where: { id: jobId },
              data: {
                status: 'COMPLETED',
                videoUrl: outputUrl
              }
            });
          } else if (polledPrediction.status === 'failed' || polledPrediction.status === 'canceled') {
            clearInterval(interval);
            throw new Error(polledPrediction.error || 'Video model generation failed or was cancelled');
          } else if (attempts >= maxAttempts) {
            clearInterval(interval);
            throw new Error('Video generation timed out.');
          }
        } catch (pollErr) {
          clearInterval(interval);
          console.error('Polling Replicate failed:', pollErr);
          await prisma.videoJob.update({
            where: { id: jobId },
            data: {
              status: 'FAILED',
              error: pollErr.message || 'Generation timeout'
            }
          });
        }
      }, 5000);
    }
  } catch (error) {
    console.error('Async generation worker failed:', error);
    await prisma.videoJob.update({
      where: { id: jobId },
      data: {
        status: 'FAILED',
        error: error.message || 'Underlying model runner failure'
      }
    });
  }
}

export default router;
