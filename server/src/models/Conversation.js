import mongoose from 'mongoose';

const ConversationSchema = new mongoose.Schema(
  {
    isGroup: { type: Boolean, default: false },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
    title: { type: String },
    lastMessageAt: { type: Date },
  },
  { timestamps: true }
);

export const Conversation = mongoose.model('Conversation', ConversationSchema);
