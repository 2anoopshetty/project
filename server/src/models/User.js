import mongoose from 'mongoose';

const DeviceTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true },
    platform: { type: String },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String },
    avatarUrl: { type: String },
    googleId: { type: String },
    otpHash: { type: String },
    otpExpiresAt: { type: Date },
    contacts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    deviceTokens: [DeviceTokenSchema],
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', UserSchema);
