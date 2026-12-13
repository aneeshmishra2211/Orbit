import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';

export const AUTH_COOKIE = 'orbit_token';

export function ensureDb(_req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'Database not connected. Set MONGO_URI in server/.env and ensure MongoDB is running.',
    });
  }
  return next();
}

export async function optionalAuth(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (mongoose.connection.readyState === 1 && payload?.sub) {
      req.user = await User.findById(payload.sub).lean();
    }
  } catch {
    // Invalid or expired cookie is treated as signed out
  }
  return next();
}

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).lean();
    if (!user) {
      return res.status(401).json({ message: 'Session is no longer valid' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}
