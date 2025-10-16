import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';

export function createJwt(userId) {
  return jwt.sign({ uid: userId }, config.jwtSecret, { expiresIn: '30d' });
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : req.cookies?.token;
    if (!token) return res.status(401).json({ error: 'auth_required' });
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.uid);
    if (!user) return res.status(401).json({ error: 'invalid_user' });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'invalid_token' });
  }
}
