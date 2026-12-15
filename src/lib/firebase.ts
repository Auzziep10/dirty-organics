import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { initializeFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Shared Firebase project with Ink Theory Studio / Team Dashboard (print-shop-os-f8092)
export const firebaseConfig = {
  apiKey: "AIzaSyAGiJrWnwbdY4PrI-YHMf7DWOS9wFlsY3c",
  authDomain: "print-shop-os-f8092.firebaseapp.com",
  projectId: "print-shop-os-f8092",
  storageBucket: "print-shop-os-f8092.firebasestorage.app",
  messagingSenderId: "637868552650",
  appId: "1:637868552650:web:473f9f71ad41703ec7df33",
  measurementId: "G-SJQD5JWQJG",
};

const app = initializeApp(firebaseConfig);

export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
export const auth = getAuth(app);
export const storage = getStorage(app);

// Dedicated collection prefix so Dirty Organics data stays cleanly isolated inside print-shop-os-f8092
export const COLLECTIONS = {
  products: "dirty_organics_products",
  orders: "dirty_organics_orders",
  archive: "dirty_organics_archive",
  users: "dirty_organics_users",
  settings: "dirty_organics_settings",
  casting: "dirty_organics_casting",
  castingCities: "dirty_organics_casting_cities",
} as const;
