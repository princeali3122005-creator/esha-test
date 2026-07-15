# AuraVideo AI — AI Video Generator

A full-stack AI-powered video generation application.

## Tech Stack
- **Frontend**: Next.js 16, React 19, Vanilla CSS (glassmorphism dark theme)
- **Backend**: Node.js, Express, Prisma ORM, SQLite
- **Auth**: JWT (bcryptjs password hashing)
- **Video AI**: Replicate API (HunyuanVideo for text-to-video, Stable Video Diffusion for image-to-video)
- **Payments**: Stripe (with mock mode for development)

## Getting Started

### Backend
```bash
cd backend
npm install
npm run db:migrate   # Run Prisma migrations
npm run dev          # Start on http://localhost:5000
```

### Frontend
```bash
cd frontend
npm install
npm run dev          # Start on http://localhost:3000
```

## Environment Variables

Copy `backend/.env` and fill in your keys:

| Variable | Description |
|---|---|
| `JWT_SECRET` | Secret for signing JWTs |
| `API_MODE` | `MOCK` (default) or `REAL` |
| `REPLICATE_API_TOKEN` | Replicate API key (required for REAL mode) |
| `STRIPE_SECRET_KEY` | Stripe secret key (optional) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret (optional) |

## Features
- Prompt-to-video and image-to-video generation
- Credit-based system (50 free credits on signup)
- Video history with share links
- Stripe payment integration for credit top-ups
- Admin panel for user management and analytics