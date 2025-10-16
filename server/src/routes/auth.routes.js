import express from 'express';
import { verifyGoogleIdToken } from '../services/googleAuth.js';
import { sendLoginOtp, verifyOtp } from '../services/otpService.js';
import { User } from '../models/User.js';
import { createJwt } from '../middleware/auth.js';

const router = express.Router();

router.post('/google', async (req, res) => {
  try {
    const { idToken, fcmToken, platform } = req.body;
    const profile = await verifyGoogleIdToken(idToken);
    if (!profile?.email) return res.status(400).json({ error: 'invalid_token' });
    let user = await User.findOne({ email: profile.email });
    if (!user) {
      user = await User.create({
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
        googleId: profile.googleId,
        deviceTokens: fcmToken ? [{ token: fcmToken, platform }] : [],
      });
    } else {
      if (fcmToken && !user.deviceTokens.some((t) => t.token === fcmToken)) {
        user.deviceTokens.push({ token: fcmToken, platform });
      }
      user.googleId = profile.googleId || user.googleId;
      user.avatarUrl = profile.avatarUrl || user.avatarUrl;
      await user.save();
    }
    const token = createJwt(user.id);
    return res.json({ token, user });
  } catch (e) {
    return res.status(400).json({ error: 'google_auth_failed' });
  }
});

router.post('/otp/request', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email_required' });
  const { otp, otpHash, expiresAt } = await sendLoginOtp(email);
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ email });
  user.otpHash = otpHash;
  user.otpExpiresAt = expiresAt;
  await user.save();
  // In production do not return OTP. Here return only for automated testing if enabled.
  return res.json({ ok: true });
});

router.post('/otp/verify', async (req, res) => {
  const { email, otp, fcmToken, platform } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ error: 'user_not_found' });
  const valid = verifyOtp(otp, user.otpHash, user.otpExpiresAt);
  if (!valid) return res.status(400).json({ error: 'invalid_otp' });
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  if (fcmToken && !user.deviceTokens.some((t) => t.token === fcmToken)) {
    user.deviceTokens.push({ token: fcmToken, platform });
  }
  await user.save();
  const token = createJwt(user.id);
  return res.json({ token, user });
});

// Endpoint to register/update FCM token after login
router.post('/fcm', async (req, res) => {
  const { token: jwtToken, fcmToken, platform } = req.body;
  if (!jwtToken || !fcmToken) return res.status(400).json({ error: 'missing_params' });
  try {
    const { createJwt } = await import('../middleware/auth.js');
    const jwtModule = await import('jsonwebtoken');
    const payload = jwtModule.default.verify(jwtToken.replace('Bearer ', ''), process.env.JWT_SECRET);
    const user = await User.findById(payload.uid);
    if (!user) return res.status(404).json({ error: 'user_not_found' });
    if (!user.deviceTokens.some((t) => t.token === fcmToken)) {
      user.deviceTokens.push({ token: fcmToken, platform });
      await user.save();
    }
    return res.json({ ok: true });
  } catch (e) {
    return res.status(400).json({ error: 'invalid_token' });
  }
});

export default router;
