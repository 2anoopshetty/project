import { OAuth2Client } from 'google-auth-library';
import { config } from '../config/env.js';

const client = new OAuth2Client(config.google.clientId);

export async function verifyGoogleIdToken(idToken) {
  const ticket = await client.verifyIdToken({ idToken, audience: config.google.clientId });
  const payload = ticket.getPayload();
  return {
    email: payload.email,
    name: payload.name,
    avatarUrl: payload.picture,
    googleId: payload.sub,
    emailVerified: payload.email_verified,
  };
}
