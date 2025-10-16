import admin from 'firebase-admin';
import { User } from '../models/User.js';

let inited = false;
function ensureInit() {
  if (inited) return;
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    const creds = JSON.parse(json);
    admin.initializeApp({ credential: admin.credential.cert(creds) });
  } else if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
  } else {
    // fallback to app default credentials if present
    try {
      admin.initializeApp();
    } catch (e) {
      // no-op
    }
  }
  inited = true;
}

export async function sendPushToUsers(userIds, notification, data = {}) {
  ensureInit();
  if (!admin.apps?.length) return; // not configured
  const users = await User.find({ _id: { $in: userIds } }, { deviceTokens: 1 }).lean();
  const tokens = users.flatMap((u) => (u.deviceTokens || []).map((t) => t.token));
  const unique = Array.from(new Set(tokens)).filter(Boolean);
  if (unique.length === 0) return;
  await admin.messaging().sendEachForMulticast({
    tokens: unique,
    notification,
    data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
    android: { priority: 'high' },
    apns: { headers: { 'apns-priority': '10' } },
  });
}
