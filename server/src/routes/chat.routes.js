import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';

const router = express.Router();

router.use(requireAuth);

router.get('/conversations', async (req, res) => {
  const conversations = await Conversation.find({ members: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();
  res.json(conversations);
});

router.post('/conversations', async (req, res) => {
  const { memberIds, isGroup, title } = req.body;
  if (!Array.isArray(memberIds) || memberIds.length === 0)
    return res.status(400).json({ error: 'members_required' });
  const members = [...new Set([req.user._id.toString(), ...memberIds])];
  const conversation = await Conversation.create({ isGroup: !!isGroup, members, title });
  res.json(conversation);
});

router.get('/messages/:conversationId', async (req, res) => {
  const { conversationId } = req.params;
  const messages = await Message.find({ conversation: conversationId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json(messages.reverse());
});

router.post('/messages', async (req, res) => {
  const { conversationId, text, attachments } = req.body;
  if (!conversationId) return res.status(400).json({ error: 'conversation_required' });
  const message = await Message.create({
    conversation: conversationId,
    sender: req.user._id,
    text,
    attachments: attachments || [],
    readBy: [req.user._id],
  });
  await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: new Date() });
  req.app.get('io')?.to(conversationId).emit('message:new', message);
  // Optionally send push notifications to other members
  try {
    const conv = await Conversation.findById(conversationId).lean();
    const recipients = (conv?.members || []).filter((id) => id.toString() !== req.user._id.toString());
    const { sendPushToUsers } = await import('../services/fcm.js');
    await sendPushToUsers(recipients, { title: 'New message', body: text || 'Attachment' }, { conversationId });
  } catch (e) {}
  res.json(message);
});

export default router;
