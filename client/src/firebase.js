// Optional FCM init for token capture in app
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let messaging;

export async function initFirebaseAndGetFcmToken() {
  const supported = await isSupported();
  if (!supported) return null;
  const app = initializeApp(firebaseConfig);
  messaging = getMessaging(app);
  try {
    const token = await getToken(messaging, { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY, serviceWorkerRegistration: await navigator.serviceWorker.register('/firebase-messaging-sw.js') });
    if (token) localStorage.setItem('fcmToken', token);
    onMessage(messaging, (payload) => {
      // could show in-app toast
      console.log('FCM foreground message', payload);
    });
    return token;
  } catch (e) {
    console.warn('FCM token error', e);
    return null;
  }
}
