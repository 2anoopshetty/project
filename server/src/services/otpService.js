import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

function generateOtp() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return String(num);
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export async function createTransport() {
  return nodemailer.createTransport({
    host: config.email.smtpHost,
    port: config.email.smtpPort,
    secure: config.email.smtpPort === 465,
    auth: { user: config.email.smtpUser, pass: config.email.smtpPass },
  });
}

export async function sendLoginOtp(email) {
  const otp = generateOtp();
  const transporter = await createTransport();
  await transporter.sendMail({
    from: config.email.from,
    to: email,
    subject: 'Your Login Code',
    text: `Your login code is ${otp}. It expires in 10 minutes.`,
  });
  return { otp, otpHash: hashOtp(otp), expiresAt: new Date(Date.now() + 10 * 60 * 1000) };
}

export function verifyOtp(otp, storedHash, expiresAt) {
  if (!otp || !storedHash || !expiresAt) return false;
  if (Date.now() > new Date(expiresAt).getTime()) return false;
  return hashOtp(otp) === storedHash;
}
