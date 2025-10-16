import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const onlineUserIdToSockets = new Map(); // userId -> Set<socketId>

export function registerSocketHandlers(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers['x-auth-token'];
      if (!token) return next(new Error('auth_required'));
      const payload = jwt.verify(token.replace('Bearer ', ''), config.jwtSecret);
      socket.userId = payload.uid;
      next();
    } catch (e) {
      next(new Error('invalid_token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    // Track presence
    if (!onlineUserIdToSockets.has(userId)) onlineUserIdToSockets.set(userId, new Set());
    onlineUserIdToSockets.get(userId).add(socket.id);
    io.emit('presence:update', { userId, online: true });

    // Rooms for direct user targeting
    socket.join(`user:${userId}`);

    // Allow clients to join conversation rooms by id for targeted events
    socket.on('conversation:join', (conversationId) => {
      if (conversationId) socket.join(conversationId);
    });

    socket.on('conversation:leave', (conversationId) => {
      if (conversationId) socket.leave(conversationId);
    });

    socket.on('typing:start', ({ conversationId }) => {
      if (conversationId) socket.to(conversationId).emit('typing:update', { conversationId, userId, typing: true });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      if (conversationId) socket.to(conversationId).emit('typing:update', { conversationId, userId, typing: false });
    });

    socket.on('disconnect', () => {
      const set = onlineUserIdToSockets.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUserIdToSockets.delete(userId);
          io.emit('presence:update', { userId, online: false });
        }
      }
    });
  });
}
