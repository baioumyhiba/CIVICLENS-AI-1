import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Firebase configuration
// Replace with your Firebase project config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY!,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN!,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID!,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID!,
  appId: import.meta.env.VITE_FIREBASE_APP_ID!,
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);
if (import.meta.env.DEV) {
  console.info("[CivicLens] Firebase initialized.");
}

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;

// Indicate whether firebase appears to be configured with non-placeholder values
export const isFirebaseConfigured = () => {
  const placeholders = [
    "demo-api-key",
    "demo.firebaseapp.com",
    "demo-project",
    "demo.appspot.com",
    "000000000000",
    "1:000000000000:web:0000000000000000000000",
  ];

  return ![
    firebaseConfig.apiKey,
    firebaseConfig.authDomain,
    firebaseConfig.projectId,
    firebaseConfig.storageBucket,
    firebaseConfig.messagingSenderId,
    firebaseConfig.appId,
  ].some((v) => placeholders.includes(String(v)));
};
