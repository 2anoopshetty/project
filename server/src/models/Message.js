import mongoose from 'mongoose';

const AttachmentSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['image', 'audio', 'file'], required: true },
    url: { type: String, required: true },
    publicId: { type: String },
    bytes: { type: Number },
    mimeType: { type: String },
    width: { type: Number },
    height: { type: Number },
    duration: { type: Number },
  },
  { _id: false }
);

const MessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      index: true,
      required: true,
    },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String },
    attachments: [AttachmentSchema],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const Message = mongoose.model('Message', MessageSchema);
