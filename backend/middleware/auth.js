import jwt from 'jsonwebtoken';
import prisma from '../utils/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_12345';

// ── authenticateToken ──────────────────────────────────────────────────────
// Verifies the JWT issued by /api/auth/login and /api/auth/signup.
// Attaches { id, email, name, role, credits } to req.user
export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    // Always fetch the latest user record so credits / role are up-to-date
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, email: true, name: true, role: true, credits: true }
    });

    if (!user) return res.status(403).json({ error: 'User no longer exists' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// ── requireAdmin ───────────────────────────────────────────────────────────
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Access denied: Admin only' });
  }
  next();
};
